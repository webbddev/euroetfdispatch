'use client';

import { useState } from 'react';
import Markdown from 'react-markdown';
import { ArrowUpRight, ChevronDown, ChevronUp, Sparkles, Trash2 } from 'lucide-react';
import type { VideoItem } from '@/lib/types';

interface ArticleDetailProps {
  video: VideoItem;
  indexLabel?: string;
  isLead?: boolean;
  onReanalyze?: (video: VideoItem) => void;
  onDelete?: (videoId: string) => void;
  analyzingId?: string | null;
}

export function ArticleDetail({
  video,
  indexLabel,
  isLead = false,
  onReanalyze,
  onDelete,
  analyzingId,
}: ArticleDetailProps) {
  const [showTranscript, setShowTranscript] = useState(false);
  const analysis = video.analysis;

  const formattedDate = new Date(video.publishedAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  if (!analysis) {
    return (
      <article className="py-8 border-t border-[#E7E2D8] dark:border-[#2E2A25]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
              {video.channelName} · {formattedDate} · {video.status}
            </p>
            <h3 className="font-serif text-xl font-medium text-[#1C1917] dark:text-[#F5F1EA]">
              {video.title}
            </h3>
            {video.errorMessage && (
              <p className="text-sm text-[#9A3412] dark:text-[#FCA5A5]">{video.errorMessage}</p>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {onReanalyze && (
              <button
                type="button"
                onClick={() => onReanalyze(video)}
                disabled={analyzingId === video.id}
                className="px-4 py-2 text-xs font-medium bg-[#14532D] text-white rounded-md hover:bg-[#14532D]/90 dark:bg-[#166534] dark:hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {analyzingId === video.id ? 'Analyzing...' : 'Extract & Analyze'}
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(video.id)}
                aria-label="Remove video"
                className="p-2 text-[#78716C] hover:text-[#9A3412] dark:text-[#A8A29E] dark:hover:text-[#FCA5A5] transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="py-8 sm:py-10 border-t border-[#E7E2D8] dark:border-[#2E2A25]">
      <div className="max-w-3xl min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <p className="text-xs tracking-wide text-[#78716C] dark:text-[#A8A29E] tabular-nums">
            {indexLabel ? `${indexLabel} · ` : ''}
            {video.channelName} · {formattedDate} · Signal {analysis.signalScore}/10 ·{' '}
            {analysis.shouldWatch ? 'Worth Watching' : 'Summary Sufficient'}
            {video.isSample ? ' · Starter Briefing' : ''}
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={video.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:underline whitespace-nowrap shrink-0"
            >
              {video.isSample ? 'Open Channel on YouTube' : 'Watch on YouTube'}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(video.id)}
                aria-label="Remove article"
                className="p-1.5 text-[#78716C] hover:text-[#9A3412] dark:text-[#A8A29E] dark:hover:text-[#FCA5A5] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <h3
          className={`font-serif font-medium text-[#1C1917] dark:text-[#F5F1EA] text-balance leading-tight ${
            isLead ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
          }`}
        >
          {video.title}
        </h3>

        <p className="mt-3 text-base italic text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
          {analysis.headlineSummary}
        </p>

        <div
          className={`mt-6 max-w-2xl text-[15.5px] leading-[1.75] text-[#292524] dark:text-[#E7E2D8] space-y-4 break-words ${
            isLead
              ? '[&>p:first-of-type]:first-letter:text-5xl [&>p:first-of-type]:first-letter:font-serif [&>p:first-of-type]:first-letter:font-semibold [&>p:first-of-type]:first-letter:float-left [&>p:first-of-type]:first-letter:mr-3 [&>p:first-of-type]:first-letter:mt-1 [&>p:first-of-type]:first-letter:leading-none [&>p:first-of-type]:first-letter:text-[#14532D] dark:[&>p:first-of-type]:first-letter:text-[#4ADE80]'
              : ''
          }`}
        >
          <Markdown>{analysis.articleBody}</Markdown>
        </div>

        {analysis.keyTakeaways.length > 0 && (
          <div className="mt-7 pt-5 border-t border-[#ECE7DD] dark:border-[#2E2A25]">
            <p className="text-xs font-medium tracking-wider uppercase text-[#57534E] dark:text-[#A8A29E] mb-3">
              Key Beginner Takeaways
            </p>
            <ul className="space-y-2 text-sm text-[#292524] dark:text-[#E7E2D8] leading-relaxed">
              {analysis.keyTakeaways.map((point, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="font-mono text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums pt-0.5">
                    0{idx + 1}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#D1E2D7] bg-[#F2F7F4] dark:border-[#1E3A2A] dark:bg-[#132219] p-5">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#14532D] dark:text-[#4ADE80] mb-2">
              Moldova Investor Check
            </p>
            <p className="text-sm leading-relaxed text-[#1C1917] dark:text-[#F5F1EA]">
              {analysis.moldovaRelevance}
            </p>
            <p className="mt-3 pt-3 border-t border-[#D1E2D7] dark:border-[#1E3A2A] text-xs leading-relaxed text-[#44403C] dark:text-[#D6D0C4]">
              <span className="font-semibold text-[#1C1917] dark:text-[#F5F1EA]">
                EU-Only Noise Filtered:{' '}
              </span>
              {analysis.euNoiseFiltered}
            </p>
          </div>

          <div className="rounded-lg border border-[#E7DEC8] bg-[#FAF6EC] dark:border-[#3D311E] dark:bg-[#221B12] p-5">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#78350F] dark:text-[#FBBF24] mb-2">
              Bias &amp; Sponsor Audit
            </p>
            <p className="text-sm leading-relaxed text-[#292524] dark:text-[#E7E2D8]">
              {analysis.biasAndSponsorCheck}
            </p>
            {onReanalyze && video.transcript && (
              <button
                type="button"
                onClick={() => onReanalyze(video)}
                disabled={analyzingId === video.id}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#78350F] dark:text-[#FBBF24] hover:underline whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {analyzingId === video.id ? 'Re-analyzing...' : 'Re-run with current criteria'}
              </button>
            )}
          </div>
        </div>

        {analysis.etfsMentioned.length > 0 && (
          <div className="mt-7">
            <p className="text-xs font-medium tracking-wider uppercase text-[#57534E] dark:text-[#A8A29E] mb-3">
              ETFs &amp; Tickers Extracted
            </p>
            <div className="overflow-x-auto border border-[#E7E2D8] dark:border-[#2E2A25] rounded-lg bg-white dark:bg-[#1C1917]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E7E2D8] dark:border-[#2E2A25] bg-[#F7F4EE] dark:bg-[#221F1C] text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <th className="py-2.5 px-3 font-medium">Ticker / ISIN</th>
                    <th className="py-2.5 px-3 font-medium">Fund Name</th>
                    <th className="py-2.5 px-3 font-medium">Domicile</th>
                    <th className="py-2.5 px-3 font-medium">Type · TER</th>
                    <th className="py-2.5 px-3 font-medium">Beginner Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EDE4] dark:divide-[#2E2A25]">
                  {analysis.etfsMentioned.map((etf, idx) => (
                    <tr
                      key={`${etf.ticker}-${idx}`}
                      className="hover:bg-[#FBF9F5] dark:hover:bg-[#221F1C]/60"
                    >
                      <td className="py-2.5 px-3 font-mono text-xs tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#1C1917] dark:text-[#F5F1EA]">
                          {etf.ticker}
                        </div>
                        <div className="text-[#78716C] dark:text-[#A8A29E]">{etf.isin}</div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#292524] dark:text-[#E7E2D8]">
                        {etf.name}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#44403C] dark:text-[#D6D0C4] whitespace-nowrap">
                        {etf.domicile}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#44403C] dark:text-[#D6D0C4] font-mono tabular-nums whitespace-nowrap">
                        {etf.type} · {etf.ter}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#57534E] dark:text-[#A8A29E]">
                        {etf.beginnerNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {analysis.glossary.length > 0 && (
          <div className="mt-7 pt-5 border-t border-[#ECE7DD] dark:border-[#2E2A25]">
            <p className="text-xs font-medium tracking-wider uppercase text-[#57534E] dark:text-[#A8A29E] mb-3">
              Plain-English Glossary
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {analysis.glossary.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <dt className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F1EA]">
                    {item.term}
                  </dt>
                  <dd className="text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                    {item.simpleExplanation}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {video.transcript && (
          <div className="mt-6 pt-4 border-t border-[#ECE7DD] dark:border-[#2E2A25]">
            <button
              type="button"
              onClick={() => setShowTranscript((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5F1EA] transition-colors"
            >
              {showTranscript ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  Hide source transcript
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  Inspect source transcript ({video.transcript.split(/\s+/).length.toLocaleString()} words)
                </>
              )}
            </button>
            {showTranscript && (
              <div className="mt-3 p-4 rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-[#F7F4EE] dark:bg-[#1C1917] text-xs leading-relaxed text-[#44403C] dark:text-[#D6D0C4] max-h-64 overflow-y-auto">
                {video.transcript}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
