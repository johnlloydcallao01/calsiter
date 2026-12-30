const MODEL = 'gemini-3.5-flash-lite';
const MAX_ATTEMPTS = 3;
const ATTEMPT_TIMEOUT_MS = 9_000;
const MAX_RETRY_DELAY_MS = 1_000;

export type GeminiResult =
  | { value: unknown }
  | { failure: { status: number; message: string } };

type GeminiSchema = Record<string, unknown>;

function retryAfterDelayMs(response: Response): number | null {
  const retryAfter = response.headers.get('retry-after');
  if (!retryAfter) return null;

  const seconds = Number(retryAfter);
  const delayMs = Number.isFinite(seconds)
    ? seconds * 1_000
    : Date.parse(retryAfter) - Date.now();
  return Number.isFinite(delayMs) ? Math.max(0, delayMs) : null;
}

function retryDelayMs(attempt: number, response?: Response): number | null {
  const providerDelay = response ? retryAfterDelayMs(response) : null;
  if (providerDelay !== null) {
    return providerDelay <= MAX_RETRY_DELAY_MS ? providerDelay : null;
  }

  const exponentialLimit = Math.min(250 * 2 ** (attempt - 1), MAX_RETRY_DELAY_MS);
  return Math.floor(Math.random() * (exponentialLimit + 1));
}

function textFromResponse(value: unknown): string | null {
  if (!value || typeof value !== 'object' || !('candidates' in value)) return null;
  const candidates = (value as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || !candidates.length) return null;
  const first = candidates[0];
  if (!first || typeof first !== 'object' || !('content' in first)) return null;
  const content = (first as { content?: unknown }).content;
  if (!content || typeof content !== 'object' || !('parts' in content)) return null;
  const parts = (content as { parts?: unknown }).parts;
  if (!Array.isArray(parts)) return null;
  const textPart = parts.find(
    (part): part is { text: string } =>
      Boolean(part) && typeof part === 'object' && 'text' in part && typeof part.text === 'string',
  );
  return textPart?.text ?? null;
}

export async function generateGeminiStructuredOutput(
  apiKey: string,
  instruction: string,
  input: string,
  outputSchema: GeminiSchema,
  maxOutputTokens: number,
  temperature = 0.1,
  logContext = 'AI',
): Promise<GeminiResult> {
  const logPrefix = `[${logContext}] Gemini`;
  const requestUrl = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  const requestBody = JSON.stringify({
    systemInstruction: { parts: [{ text: instruction }] },
    contents: [{ role: 'user', parts: [{ text: input }] }],
    generationConfig: {
      temperature,
      maxOutputTokens,
      responseMimeType: 'application/json',
      responseSchema: outputSchema,
    },
  });
  let response: Response | undefined;
  let finalNetworkError: 'timeout' | 'network' | undefined;
  let attemptsMade = 0;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    response = undefined;
    attemptsMade = attempt;
    try {
      response = await fetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: requestBody,
        cache: 'no-store',
        signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
      });
      finalNetworkError = undefined;
    } catch (error) {
      finalNetworkError = error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'network';
      if (attempt === MAX_ATTEMPTS) break;

      const delay = retryDelayMs(attempt) ?? 0;
      console.warn(
        `${logPrefix} ${finalNetworkError} error on attempt ${attempt}/${MAX_ATTEMPTS}; retrying`,
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }

    if (response.ok) break;

    const retryable =
      response.status === 408 ||
      response.status === 429 ||
      (response.status >= 500 && response.status < 600);
    if (!retryable || attempt === MAX_ATTEMPTS) break;

    const delay = retryDelayMs(attempt, response);
    if (delay === null) {
      console.warn(
        `${logPrefix} returned HTTP ${response.status} with a Retry-After beyond the retry budget`,
      );
      break;
    }

    console.warn(
      `${logPrefix} returned HTTP ${response.status} on attempt ${attempt}/${MAX_ATTEMPTS}; retrying`,
    );
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  if (!response && finalNetworkError) {
    console.error(`${logPrefix} ${finalNetworkError} error after ${MAX_ATTEMPTS} attempts`);
    return {
      failure: {
        status: finalNetworkError === 'timeout' ? 504 : 502,
        message: finalNetworkError === 'timeout'
          ? 'Gemini took too long to respond. Please try again.'
          : 'Could not reach Gemini. Please try again.',
      },
    };
  }

  if (!response?.ok) {
    if (!response) {
      console.error(`${logPrefix} request ended without a response`);
      return { failure: { status: 502, message: 'Could not reach Gemini. Please try again.' } };
    }

    console.error(`${logPrefix} returned HTTP ${response.status} after ${attemptsMade} attempt(s)`);
    const message = response.status === 429
      ? 'Gemini is rate-limiting this API key or its quota is exhausted. Wait briefly or check usage and quota in Google AI Studio.'
      : response.status === 401 || response.status === 403
        ? 'Google rejected the Gemini API key or its permissions. Check the key and API access in Google AI Studio.'
        : response.status === 404
          ? 'Google could not find the configured Gemini model. Check the model name and API version.'
          : response.status === 408
            ? 'Gemini took too long to respond. Please try again.'
            : response.status >= 500
              ? 'Google Gemini is temporarily unavailable. Please try again shortly.'
              : 'Google Gemini rejected this request. Check the model configuration and try again.';
    return {
      failure: {
        status: response.status === 429 ? 429 : response.status === 408 ? 504 : response.status >= 500 ? 503 : 502,
        message,
      },
    };
  }

  let responseBody: unknown;
  try {
    responseBody = await response.json() as unknown;
  } catch {
    console.error(`${logPrefix} returned invalid JSON`);
    return { failure: { status: 502, message: 'Gemini returned an unreadable response.' } };
  }

  const generatedText = textFromResponse(responseBody);
  if (!generatedText) {
    console.error(`${logPrefix} returned no structured output`);
    return { failure: { status: 502, message: 'Gemini returned an empty response. Please try again.' } };
  }

  try {
    return { value: JSON.parse(generatedText) as unknown };
  } catch {
    console.error(`${logPrefix} returned malformed structured output`);
    return { failure: { status: 502, message: 'Gemini returned invalid structured output. Please try again.' } };
  }
}
