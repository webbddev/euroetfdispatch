'use client';

import Image from 'next/image';
import compoundingImage from '@/src/assets/images/etf_compounding_monograph_1796825406452.jpg';
import type { EtfMentioned, GlossaryItem, VideoItem } from '@/lib/types';

interface TickersGlossaryViewProps {
  videos: VideoItem[];
}

export function TickersGlossaryView({ videos }: TickersGlossaryViewProps) {
  const analyzedVideos = videos.filter((v) => v.analysis);

  const etfEntries: Array<EtfMentioned & { sourceTitle: string; channelName: string }> = [];
  const seenTickers = new Set<string>();

  for (const v of analyzedVideos) {
    for (const etf of v.analysis!.etfsMentioned) {
      const key = `${etf.ticker.toUpperCase()}-${etf.isin}`;
      if (!seenTickers.has(key)) {
        seenTickers.add(key);
        etfEntries.push({
          ...etf,
          sourceTitle: v.title,
          channelName: v.channelName,
        });
      }
    }
  }

  const glossaryEntries: Array<GlossaryItem & { channelName: string }> = [];
  const seenTerms = new Set<string>();

  for (const v of analyzedVideos) {
    for (const g of v.analysis!.glossary) {
      const key = g.term.toLowerCase().trim();
      if (!seenTerms.has(key)) {
        seenTerms.add(key);
        glossaryEntries.push({
          ...g,
          channelName: v.channelName,
        });
      }
    }
  }

  return (
    <div className="space-y-14">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-10 border-b border-[#E7E2D8] dark:border-[#2E2A25]">
        <div className="lg:col-span-7 min-w-0 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs tracking-wider uppercase text-[#78716C] dark:text-[#A8A29E]">
              Moldova Beginner Reference Ledger
            </p>
            <h2 className="font-serif text-3xl font-medium text-[#1C1917] dark:text-[#F5F1EA] text-balance">
              European UCITS Instruments &amp; First-Principles Glossary
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E] leading-relaxed max-w-2xl">
              Every ticker, ISIN, and technical term extracted from your watched channels is
              indexed here so you can compare funds calmly without re-watching twenty-minute videos.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-white dark:bg-[#1C1917] p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#4ADE80]">
                Domicile Rule of Thumb
              </p>
              <p className="text-xs leading-relaxed text-[#44403C] dark:text-[#D6D0C4]">
                Prefer <strong>Irish-domiciled UCITS</strong> accumulating ETFs (ISIN starting with{' '}
                <code className="font-mono">IE00</code>) for reduced US dividend withholding and zero
                US estate tax exposure.
              </p>
            </div>
            <div className="rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-white dark:bg-[#1C1917] p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A8A] dark:text-[#93C5FD]">
                Moldova Funding &amp; Tax Hygiene
              </p>
              <p className="text-xs leading-relaxed text-[#44403C] dark:text-[#D6D0C4]">
                Confirm Moldovan residency onboarding (e.g. IBKR, XTB), keep SWIFT/SEPA transfer fees
                under ~1% by batching deposits, and archive annual broker statements for SFS.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] rounded-lg overflow-hidden border border-[#E7E2D8] dark:border-[#2E2A25] bg-[#F3EFE6] dark:bg-[#1C1917]">
          <Image
            src={compoundingImage}
            alt="Editorial still life of brass compass and compounding ledger"
            fill
            referrerPolicy="no-referrer"
            className="object-cover"
          />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#F5F1EA]">
            Extracted ETFs &amp; Tickers ({etfEntries.length})
          </h3>
          <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
            Across {analyzedVideos.length} analyzed briefings
          </span>
        </div>

        {etfEntries.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#D6D0C4] dark:border-[#3A342E] p-8 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">
            No ETFs extracted yet. Analyze a video to populate the ticker ledger.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-white dark:bg-[#1C1917]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E7E2D8] dark:border-[#2E2A25] bg-[#F7F4EE] dark:bg-[#221F1C] text-xs text-[#57534E] dark:text-[#A8A29E]">
                  <th className="py-3 px-4 font-medium">Ticker / ISIN</th>
                  <th className="py-3 px-4 font-medium">Fund Name</th>
                  <th className="py-3 px-4 font-medium">Domicile</th>
                  <th className="py-3 px-4 font-medium">Distribution · TER</th>
                  <th className="py-3 px-4 font-medium">Beginner Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EDE4] dark:divide-[#2E2A25]">
                {etfEntries.map((etf, idx) => (
                  <tr
                    key={`${etf.ticker}-${idx}`}
                    className="hover:bg-[#FBF9F5] dark:hover:bg-[#221F1C]/60"
                  >
                    <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#1C1917] dark:text-[#F5F1EA]">
                        {etf.ticker}
                      </div>
                      <div className="text-[#78716C] dark:text-[#A8A29E]">{etf.isin}</div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#1C1917] dark:text-[#F5F1EA]">
                      {etf.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#44403C] dark:text-[#D6D0C4] whitespace-nowrap">
                      {etf.domicile}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#44403C] dark:text-[#D6D0C4] whitespace-nowrap">
                      {etf.type} · {etf.ter}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#57534E] dark:text-[#A8A29E]">
                      <div>{etf.beginnerNote}</div>
                      <div className="mt-1 text-[11px] text-[#A8A29E] dark:text-[#78716C]">
                        Mentioned by {etf.channelName}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h3 className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#F5F1EA]">
          Beginner Glossary ({glossaryEntries.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {glossaryEntries.map((item, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-white dark:bg-[#1C1917] p-5 space-y-2"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-serif text-lg font-medium text-[#1C1917] dark:text-[#F5F1EA]">
                  {item.term}
                </h4>
                <span className="text-[11px] text-[#78716C] dark:text-[#A8A29E]">
                  {item.channelName}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[#44403C] dark:text-[#D6D0C4]">
                {item.simpleExplanation}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
