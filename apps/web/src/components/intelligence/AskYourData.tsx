'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  askDataAdviceSchema,
  askDataAnswerSchema,
  askDataPlanSchema,
  ASK_DATA_CONTEXT_TURN_LIMIT,
  buildAskDataEvidence,
  executeAskDataPlan,
  isTotalRecordCountQuestion,
  validateAskDataAdvice,
  validateAskDataAnswer,
  validateAskDataPlan,
  type AskDataAdvice,
  type AskDataAnswer,
  type AskDataConversationTurn,
  type AskDataEvidenceItem,
  type AskDataPlan,
  type AskDataResult,
} from '@/lib/intelligence/askData';
import { formatNumber, type DatasetAnalysisContext } from '@/lib/intelligence/analytics';
import type { Dataset } from '@/lib/intelligence/types';

const aggregationLabels: Record<AskDataPlan['metrics'][number]['aggregation'], string> = {
  sum: 'Sum',
  average: 'Average',
  count: 'Count values',
  distinct_count: 'Distinct values',
  minimum: 'Minimum',
  maximum: 'Maximum',
  count_rows: 'Record count',
};

const exampleQuestions = [
  'Review this dataset and give me your top recommendations.',
  'What are the most important patterns in this data?',
  'Which product generated the most revenue?',
];

const datasetAnalysisIntent =
  /\b(dataset|data|records?|rows?|columns?|fields?|metric|measure|analytics?|analysis|insights?|patterns?|recommendations?|performance|sales|revenue|profit|cost|trends?|breakdown|distribution|correlation|comparisons?|total|sum|average|mean|median|count|how many|most|least|highest|lowest|top|bottom|ranking|increase|decrease|forecast)\b/i;

function needsLocalCalculation(question: string, columns: Dataset['columns']): boolean {
  const normalizedQuestion = question.toLowerCase();
  return datasetAnalysisIntent.test(question) || columns.some(({ name }) => {
    const normalizedName = name.trim().toLowerCase();
    return normalizedName.length >= 4 && normalizedQuestion.includes(normalizedName);
  });
}

type AskOutcome =
  | {
      mode: 'answer';
      answer: AskDataAnswer;
      evidence: AskDataEvidenceItem[];
    }
  | {
      mode: 'calculation';
      plan: AskDataPlan;
      result: AskDataResult;
    }
  | {
      mode: 'advice';
      advice: AskDataAdvice;
      evidence: AskDataEvidenceItem[];
    };

type ChatMessage = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  outcome?: AskOutcome;
  isError?: boolean;
};

async function requestConversationalAnswer(
  question: string,
  history: AskDataConversationTurn[],
  evidence: AskDataEvidenceItem[],
): Promise<AskOutcome> {
  const responsePayload = await postAskRequest({
    mode: 'answer',
    question,
    history,
    evidence,
  });
  if (responsePayload.mode !== 'answer') {
    throw new Error('Gemini returned an unexpected response. Please try again.');
  }
  const parsedAnswer = askDataAnswerSchema.safeParse(responsePayload.answer);
  if (!parsedAnswer.success || validateAskDataAnswer(parsedAnswer.data, evidence, question)) {
    throw new Error('Gemini returned a response OpenMetric could not verify. Please try again.');
  }
  return { mode: 'answer', answer: parsedAnswer.data, evidence };
}

async function postAskRequest(body: unknown): Promise<Record<string, unknown>> {
  const response = await fetch('/api/intelligence/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let payload: unknown;
  try {
    payload = await response.json() as unknown;
  } catch {
    throw new Error('The AI service returned an unreadable response. Please try again.');
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('The AI service returned an invalid response. Please try again.');
  }
  const responsePayload = payload as Record<string, unknown>;
  if (!response.ok) {
    throw new Error(
      typeof responsePayload.error === 'string'
        ? responsePayload.error
        : 'Gemini could not process this question.',
    );
  }
  return responsePayload;
}

function EvidenceReferences({
  ids,
  evidence,
}: {
  ids: string[];
  evidence: AskDataEvidenceItem[];
}) {
  if (!ids.length) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {ids.map((id) => {
        const item = evidence.find((candidate) => candidate.id === id);
        return item ? (
          <span key={id} className="rounded-full border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-800">
            Evidence: {item.title}
          </span>
        ) : null;
      })}
    </div>
  );
}

function AdviceEvidence({ items }: { items: AskDataEvidenceItem[] }) {
  return (
    <details className="rounded-lg border border-gray-200 bg-white">
      <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-800">
        Review the aggregated evidence sent to Gemini
      </summary>
      <div className="space-y-3 border-t border-gray-100 p-4">
        {items.map((item) => (
          <section key={item.id} id={`ask-evidence-${item.id}`} className="scroll-mt-24 rounded-lg border border-gray-100 p-3">
            <h4 className="text-sm font-semibold text-gray-900">{item.title}</h4>
            <p className="mt-1 text-xs text-gray-500">{item.description}</p>
            {!!item.rows.length && (
              <div className="mt-2 overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100 text-left text-xs">
                  <thead className="text-gray-500">
                    <tr>
                      {item.headers.map((header, index) => (
                        <th key={`${item.id}-header-${index}`} scope="col" className="px-2 py-1.5 font-semibold">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-gray-700">
                    {item.rows.map((row) => (
                      <tr key={`${item.id}-${String(row[0] ?? '')}`}>
                        {item.headers.map((header, index) => {
                          const value = row[index];
                          const displayValue = typeof value === 'number'
                            ? formatNumber(value)
                            : value === null || value === undefined
                              ? '—'
                              : value;
                          return <td key={`${item.id}-cell-${index}`} className="px-2 py-1.5">{displayValue}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>
    </details>
  );
}

function AdviceResult({
  advice,
  evidence,
}: {
  advice: AskDataAdvice;
  evidence: AskDataEvidenceItem[];
}) {
  return (
    <section className="space-y-4 rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-900">AI advice based on this dataset</h3>
        <p className="mt-1 text-sm leading-6 text-gray-700">{advice.overview}</p>
      </div>
      <div className="space-y-3">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h4 className="text-sm font-semibold text-gray-900">What the data suggests</h4>
          <div className="mt-3 space-y-4">
            {advice.findings.map((finding) => (
              <article key={finding.title}>
                <h5 className="text-sm font-medium text-gray-900">{finding.title}</h5>
                <p className="mt-1 text-sm leading-5 text-gray-600">{finding.explanation}</p>
                <EvidenceReferences ids={finding.evidenceIds} evidence={evidence} />
              </article>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h4 className="text-sm font-semibold text-gray-900">Recommended next steps</h4>
          <ol className="mt-3 space-y-4">
            {advice.recommendations.map((recommendation) => (
              <li key={recommendation.action}>
                <p className="text-sm font-medium text-gray-900">{recommendation.action}</p>
                <p className="mt-1 text-sm leading-5 text-gray-600">{recommendation.rationale}</p>
                <EvidenceReferences ids={recommendation.evidenceIds} evidence={evidence} />
              </li>
            ))}
          </ol>
        </div>
      </div>
      {!!advice.caveats.length && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-900">Keep in mind</h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
            {advice.caveats.map((caveat) => <li key={caveat}>{caveat}</li>)}
          </ul>
        </div>
      )}
      <AdviceEvidence items={evidence} />
      <p className="text-xs text-gray-500">AI advice is a starting point, not a guarantee. Review the local evidence above before acting.</p>
    </section>
  );
}

function AssistantAvatar() {
  return (
    <span aria-hidden="true" className="mb-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-700">
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M12 2.5 14.3 9.7 21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3L12 2.5Z" />
      </svg>
    </span>
  );
}

export function AskYourData({
  dataset,
  analysisContext,
}: {
  dataset: Dataset;
  analysisContext: DatasetAnalysisContext;
}) {
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messageSequence = useRef(0);
  const conversationRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooManyColumns = dataset.columns.length > 100;

  useEffect(() => {
    setMessages([]);
    setQuestion('');
  }, [dataset.id, dataset.updatedAt]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (conversationRef.current) {
      conversationRef.current.scrollTop = conversationRef.current.scrollHeight;
    }
  }, [busy, messages]);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  function appendMessage(message: Omit<ChatMessage, 'id'>) {
    const id = messageSequence.current;
    messageSequence.current += 1;
    setMessages((current) => [...current, { ...message, id }]);
  }

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedQuestion = question.trim();
    const isLocalRecordCount = isTotalRecordCountQuestion(submittedQuestion);
    if (
      busy ||
      !submittedQuestion.length
    ) return;
    setBusy(true);
    appendMessage({ role: 'user', text: submittedQuestion });
    setQuestion('');
    try {
      const history = conversationHistory();
      if (isLocalRecordCount) {
        const overviewEvidence = buildAskDataEvidence(dataset, analysisContext)
          .find((item) => item.title === 'Dataset overview');
        if (!overviewEvidence) {
          throw new Error('The local dataset overview is unavailable. Please refresh the analysis and try again.');
        }
        const outcome = await requestConversationalAnswer(submittedQuestion, history, [overviewEvidence]);
        appendMessage({ role: 'assistant', text: '', outcome });
        return;
      }

      const evidence = buildAskDataEvidence(dataset, analysisContext);
      if (
        tooManyColumns ||
        !dataset.rows.length ||
        !dataset.columns.length ||
        !needsLocalCalculation(submittedQuestion, dataset.columns)
      ) {
        const outcome = await requestConversationalAnswer(submittedQuestion, history, evidence);
        appendMessage({ role: 'assistant', text: '', outcome });
        return;
      }

      const responsePayload = await postAskRequest({
        mode: 'plan',
        question: submittedQuestion,
        history,
        rowCount: dataset.rows.length,
        columns: dataset.columns.map(({ id, name, type }) => ({ id, name, type })),
      });
      if (responsePayload.mode !== 'plan') {
        throw new Error('Gemini returned an unexpected response. Please try again.');
      }
      const parsedPlan = askDataPlanSchema.safeParse(responsePayload.plan);
      if (!parsedPlan.success) {
        const outcome = await requestConversationalAnswer(submittedQuestion, history, evidence);
        appendMessage({ role: 'assistant', text: '', outcome });
        return;
      }
      if (parsedPlan.data.status === 'advice') {
        const outcome = await requestConversationalAnswer(submittedQuestion, history, evidence);
        appendMessage({ role: 'assistant', text: '', outcome });
        return;
      }
      if (parsedPlan.data.status !== 'ready') {
        const outcome = await requestConversationalAnswer(submittedQuestion, history, evidence);
        appendMessage({ role: 'assistant', text: '', outcome });
        return;
      }

      const validationError = validateAskDataPlan(parsedPlan.data, dataset.columns);
      if (validationError) {
        const outcome = await requestConversationalAnswer(submittedQuestion, history, evidence);
        appendMessage({ role: 'assistant', text: '', outcome });
        return;
      }
      appendMessage({
        role: 'assistant',
        text: '',
        outcome: {
          mode: 'calculation',
          plan: parsedPlan.data,
          result: executeAskDataPlan(dataset, parsedPlan.data),
        },
      });
    } catch (cause) {
      appendMessage({
        role: 'assistant',
        text: cause instanceof Error ? cause.message : 'The question could not be analyzed.',
        isError: true,
      });
    } finally {
      setBusy(false);
    }
  }

  function planDescription(plan: AskDataPlan, result: AskDataResult): string {
    const measures = result.metrics.map((metric) =>
      `${aggregationLabels[metric.aggregation]} ${metric.field?.name ?? 'records'}`,
    );
    const grouping = result.groupBy ? ` by ${result.groupBy.name}` : '';
    const grainLabels = { day: 'daily', week: 'weekly', month: 'monthly', year: 'yearly', none: '' };
    const grain = plan.timeGrain !== 'none' ? ` (${grainLabels[plan.timeGrain]})` : '';
    const filters = plan.filters.map((filter) => {
      const field = dataset.columns.find((column) => column.id === filter.fieldId);
      return field ? `${field.name} ${filter.operator.replace(/_/g, ' ')} ${filter.value}` : '';
    }).filter(Boolean);
    const filterText = filters.length ? `; filtered by ${filters.join(', ')}` : '';
    const sortText = plan.sort === 'none'
      ? ''
      : plan.sortBy === 'group'
        ? `; periods sorted ${plan.sort}`
        : `; values sorted ${plan.sort}`;
    return `${measures.join(' and ')}${grouping}${grain}${filterText}${sortText}`;
  }

  function conversationHistory(): AskDataConversationTurn[] {
    return messages
      .map((entry): AskDataConversationTurn => {
        if (entry.isError) {
          return { role: entry.role, content: 'The previous request could not be completed.' };
        }
        if (entry.outcome?.mode === 'answer') {
          return {
            role: entry.role,
            content: `${entry.outcome.answer.answer} [Evidence: ${entry.outcome.answer.evidenceIds.join(', ')}]`,
          };
        }
        if (entry.outcome?.mode === 'advice') {
          const { advice } = entry.outcome;
          const content = [
            `Previous advice overview: ${advice.overview}`,
            `Findings: ${advice.findings.map((finding) => `${finding.title}: ${finding.explanation}`).join('; ')}`,
            `Recommendations: ${advice.recommendations.map((recommendation) => `${recommendation.action}: ${recommendation.rationale}`).join('; ')}`,
            advice.caveats.length ? `Caveats: ${advice.caveats.join('; ')}` : '',
          ].filter(Boolean).join(' ');
          return { role: entry.role, content: content.slice(0, 1600) };
        }
        if (entry.outcome?.mode === 'calculation') {
          const { plan, result } = entry.outcome;
          const results = result.rows.slice(0, 12).map((row) => {
            const values = row.values.map((value, index) => {
              const metric = result.metrics[index];
              const label = `${aggregationLabels[metric.aggregation]} ${metric.field?.name ?? 'records'}`;
              return `${label}: ${value === null ? 'not available' : formatNumber(value)}`;
            });
            return `${row.groupValue ?? 'All matching records'}: ${values.join(', ')}`;
          });
          const content = [
            `Previous local calculation: ${planDescription(plan, result)}.`,
            `${result.matchedRecordCount} records matched.`,
            results.length ? `Displayed aggregate results: ${results.join('; ')}` : 'No records matched.',
          ].join(' ');
          return { role: entry.role, content: content.slice(0, 1600) };
        }
        return { role: entry.role, content: entry.text.slice(0, 1600) };
      })
      .filter((turn) => turn.content.length > 0)
      .slice(-ASK_DATA_CONTEXT_TURN_LIMIT);
  }

  const chatId = `ask-data-chat-${dataset.id}`;
  const sendDisabled = busy ||
    !question.trim().length;

  return (
    <div className="fixed bottom-[calc(55px+1rem)] right-4 z-[70] flex flex-col items-end gap-3 md:bottom-6">
      <section
        id={chatId}
        data-ask-data-chat
        role="dialog"
        aria-hidden={!open}
        aria-labelledby={`${chatId}-title`}
        className={`${open ? 'flex' : 'hidden'} h-[min(42rem,calc(100dvh-7rem))] max-h-[calc(100dvh-7rem)] w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-rose-200 bg-white shadow-2xl`}
      >
          <header className="flex shrink-0 items-center justify-between gap-3 bg-rose-700 px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                  <path d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v9a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3v-3H5A1.5 1.5 0 0 1 3.5 16V7A1.5 1.5 0 0 1 5 5.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                  <path d="M7 10h10M7 13.5h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </span>
              <div className="min-w-0">
                <h2 id={`${chatId}-title`} className="text-sm font-semibold">Ask your data</h2>
                <p className="truncate text-xs text-rose-100">{dataset.name}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close Ask your data chat"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div
            ref={conversationRef}
            role="log"
            aria-label="Ask your data conversation"
            aria-live="polite"
            className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-gray-50 p-3"
          >
            <div className="flex items-end gap-2">
              <AssistantAvatar />
              <div className="max-w-[92%] rounded-2xl rounded-tl-md border border-gray-200 bg-white px-3 py-2.5 text-sm leading-5 text-gray-800 shadow-sm">
                  {dataset.rows.length
                    ? `OpenMetric has profiled ${analysisContext.profile.rowCount.toLocaleString()} records across ${analysisContext.profile.columnCount} fields. Ask naturally about counts, patterns, or what to focus on; you do not need to choose a metric.`
                    : 'Ask for the total record count or add records to ask broader questions about patterns and recommendations.'}
              </div>
            </div>

            {!messages.length && (
              <div className="flex items-end gap-2">
                <AssistantAvatar />
                <div className="max-w-[96%] rounded-2xl rounded-tl-md border border-gray-200 bg-white p-3 shadow-sm">
                  <p className="mb-2 text-xs font-semibold text-gray-600">Try asking</p>
                  <div className="flex flex-wrap gap-2" aria-label="Example questions">
                    {exampleQuestions.map((example) => (
                      <button
                        key={example}
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setQuestion(example);
                          inputRef.current?.focus();
                        }}
                        className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-left text-xs font-medium text-rose-800 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {!dataset.rows.length && (
              <p role="status" className="rounded-xl bg-white px-3 py-2 text-xs text-gray-600">
                Add records before asking AI-backed or analytical questions. The AI can still answer the total record count from the local overview.
              </p>
            )}
            {tooManyColumns && (
              <p role="status" className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                AI-backed analytical questions support datasets with up to 100 fields. The AI can still answer the total record count from the local overview.
              </p>
            )}

            {messages.map((entry) => (
              <div key={entry.id} className={`flex items-end gap-2 ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {entry.role === 'assistant' && <AssistantAvatar />}
                <div
                  className={`min-w-0 rounded-2xl px-3 py-2.5 shadow-sm ${
                    entry.role === 'user'
                      ? 'max-w-[88%] rounded-tr-md bg-rose-700 text-white'
                      : entry.outcome
                        ? 'w-full max-w-full rounded-tl-md border border-gray-200 bg-white text-gray-800'
                        : entry.isError
                          ? 'max-w-[92%] rounded-tl-md border border-rose-200 bg-rose-50 text-sm leading-5 text-rose-800'
                          : 'max-w-[92%] rounded-tl-md border border-gray-200 bg-white text-sm leading-5 text-gray-800'
                  }`}
                >
                  {entry.text && <p className="whitespace-pre-wrap break-words">{entry.text}</p>}
                  {entry.outcome?.mode === 'answer' && (
                    <div className="space-y-2">
                      <p className="whitespace-pre-wrap break-words text-sm leading-5">{entry.outcome.answer.answer}</p>
                      <EvidenceReferences ids={entry.outcome.answer.evidenceIds} evidence={entry.outcome.evidence} />
                    </div>
                  )}
                  {entry.outcome?.mode === 'advice' && (
                    <AdviceResult advice={entry.outcome.advice} evidence={entry.outcome.evidence} />
                  )}
                  {entry.outcome?.mode === 'calculation' && (
                    <section className="space-y-3">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">Answer calculated on this device</h3>
                        <p className="mt-1 text-sm leading-5 text-gray-600">
                          {planDescription(entry.outcome.plan, entry.outcome.result)} · {entry.outcome.result.matchedRecordCount.toLocaleString()} matching records
                          {entry.outcome.result.groupBy && entry.outcome.result.totalGroupCount > entry.outcome.result.rows.length
                            ? ` · showing ${entry.outcome.result.rows.length} of ${entry.outcome.result.totalGroupCount} groups`
                            : ''}
                        </p>
                      </div>

                      {entry.outcome.result.rows.length ? (
                        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
                          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                              <tr>
                                <th scope="col" className="px-3 py-2.5 font-semibold">
                                  {entry.outcome.result.groupBy?.name ?? 'Result'}
                                </th>
                                {entry.outcome.result.metrics.map((metric) => (
                                  <th key={`${metric.field?.id ?? 'rows'}-${metric.aggregation}`} scope="col" className="px-3 py-2.5 font-semibold">
                                    {aggregationLabels[metric.aggregation]} {metric.field?.name ?? 'records'}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 text-gray-800">
                              {entry.outcome.result.rows.map((row) => (
                                <tr key={row.groupValue ?? 'all'}>
                                  <th scope="row" className="whitespace-nowrap px-3 py-2.5 font-medium text-gray-900">
                                    {row.groupValue ?? 'All matching records'}
                                  </th>
                                  {row.values.map((value, index) => (
                                    <td key={`${entry.outcome?.mode === 'calculation' ? entry.outcome.result.metrics[index].field?.id ?? 'rows' : 'value'}-${index}`} className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                                      {formatNumber(value)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-600">No records matched the requested filters.</p>
                      )}
                      <p className="text-xs text-gray-500">Only your question, record count, and field metadata were sent to Gemini; this answer was calculated locally.</p>
                    </section>
                  )}
                </div>
              </div>
            ))}

            {busy && (
              <div role="status" className="flex items-end gap-2">
                <AssistantAvatar />
                <p className="rounded-2xl rounded-tl-md border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-600 shadow-sm">
                  Analyzing your data…
                </p>
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-gray-200 bg-white p-3">
            <form onSubmit={(event) => void ask(event)} className="flex items-end gap-2">
              <label htmlFor={`ask-data-${dataset.id}`} className="sr-only">Ask a question about this dataset</label>
              <textarea
                ref={inputRef}
                id={`ask-data-${dataset.id}`}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                minLength={1}
                maxLength={500}
                rows={2}
                placeholder="Message about your data…"
                disabled={busy}
                className="min-h-10 min-w-0 flex-1 resize-none rounded-2xl border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200 disabled:bg-gray-50"
              />
              <button
                type="submit"
                disabled={sendDisabled}
                aria-label="Send question"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rose-700 text-white transition-colors hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                  <path d="M4 12 20 4l-5 16-3-7-8-1Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="m12 13 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </form>
            <p className="mt-1.5 text-right text-[11px] text-gray-500">
              Shift+Enter for a new line · {question.length}/500
            </p>
          </div>
      </section>

      <button
        ref={triggerRef}
        type="button"
        aria-label={open ? 'Close Ask your data chat' : 'Open Ask your data chat'}
        aria-expanded={open}
        aria-controls={chatId}
        onClick={() => setOpen((current) => !current)}
        className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-rose-700 text-white shadow-xl transition hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
          <path d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v9a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3v-3H5A1.5 1.5 0 0 1 3.5 16V7A1.5 1.5 0 0 1 5 5.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M7 10h10M7 13.5h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
