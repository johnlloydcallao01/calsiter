export function getCmsApiUrl(): string {
  const apiUrl = process.env.PAYLOAD_API_URL || process.env.NEXT_PUBLIC_CALSITER_API_URL;
  if (!apiUrl) {
    throw new Error('PAYLOAD_API_URL is required to load CMS content.');
  }
  return apiUrl.replace(/\/+$/, '');
}

export function getCmsHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const apiKey = process.env.PAYLOAD_API_KEY;
  if (apiKey) {
    headers.Authorization = `users API-Key ${apiKey}`;
  }
  return headers;
}
