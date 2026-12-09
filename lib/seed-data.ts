import { buildDigestHtmlEmail } from './email-template';
import type { Channel, DigestSettings, VideoItem, WeeklyDigest } from './types';

export const INITIAL_CHANNELS: Channel[] = [
  {
    id: 'ch-tom-crosshill',
    handle: '@thetomcrosshill',
    youtubeId: '',
    name: 'Tom Crosshill',
    url: 'https://www.youtube.com/@thetomcrosshill',
    focusNote: 'European passive index investing, expected returns, and long-term UCITS portfolio simplicity.',
    isActive: true,
  },
  {
    id: 'ch-bankers-notes',
    handle: '@TheBankersNotes',
    youtubeId: '',
    name: "The Banker's Notes",
    url: 'https://www.youtube.com/@TheBankersNotes',
    focusNote: 'European ETF comparisons, broker fees, and index fund mechanics for international residents.',
    isActive: true,
  },
  {
    id: 'ch-angelo-colombo',
    handle: '@AngeloColomboFi',
    youtubeId: '',
    name: 'Angelo Colombo',
    url: 'https://www.youtube.com/@AngeloColomboFi',
    focusNote: 'UCITS ETF breakdowns, TER vs. tracking difference, and European broker coverage.',
    isActive: true,
  },
];

export const DEFAULT_SETTINGS: DigestSettings = {
  recipientEmail: '',
  digestDay: 'Sunday',
  ignoreShorts: true,
  criteria: {
    investorLocation: 'Moldova (non-EU European tax resident)',
    experienceLevel: 'Beginner',
    prioritizeUcits: true,
    filterEuTaxWrappers: true,
    flagSponsorBias: true,
    includeBeginnerGlossary: true,
    customFocus:
      'Highlight Irish-domiciled accumulating UCITS ETFs, broker eligibility for Moldovan residents (IBKR, XTB), EUR/USD wire considerations, and SFS tax verification reminders.',
  },
};

export const STARTER_VIDEOS: VideoItem[] = [
  {
    id: 'sample-vwce-ucits',
    youtubeId: 'sample-1',
    channelId: 'ch-angelo-colombo',
    channelName: 'Angelo Colombo',
    channelHandle: '@AngeloColomboFi',
    title: 'One-ETF Global Portfolio for Europeans: VWCE vs. WEBN Fee & Structure Breakdown',
    url: 'https://www.youtube.com/@AngeloColomboFi',
    publishedAt: '2026-12-06T09:00:00.000Z',
    isShort: false,
    status: 'ANALYZED',
    isSample: true,
    digestId: 'digest-starter-1',
    analysis: {
      signalScore: 9,
      shouldWatch: true,
      headlineSummary:
        'A single Irish-domiciled accumulating global UCITS ETF remains the cleanest core holding, though newer low-TER rivals like WEBN warrant watching for tracking difference.',
      articleBody:
        'For a beginner building wealth over a 15-to-30-year horizon, the biggest enemy is portfolio complexity rather than a 0.10% fee gap. This briefing walks through why all-world UCITS funds give instant exposure to both developed and emerging markets in one ticket, eliminating the need to manually rebalance US, European, and Asian slices.\n\nThe core comparison pits established Vanguard FTSE All-World (VWCE) against newer low-cost entrants such as Amundi Prime All Country World (WEBN). While headline expense ratios (TER) grab headlines, real-world tracking difference—how closely the fund matches its index after internal dividend withholding taxes and securities lending—matters just as much as sticker fees.\n\nCrucially, both funds offer an accumulating share class, meaning dividends received from global companies are automatically reinvested inside the fund without paying cash out to your brokerage account each quarter.',
      moldovaRelevance:
        'Applies directly to Moldova residents: Irish-domiciled UCITS ETFs benefit from the Ireland–US 15% dividend tax treaty (halving US withholding leakage compared to 30% on direct US ETFs) and avoid US estate tax risk above $60,000. Both VWCE and WEBN trade in EUR on Xetra/Gettex and are accessible via Interactive Brokers or XTB for Moldovan residents.',
      euNoiseFiltered:
        'Ignore references to German Vorabpauschale tax prepayments and EU-only neobroker savings plans (Trade Republic / Scalable Capital), which do not onboard Moldovan tax residents.',
      biasAndSponsorCheck:
        'Calm, data-backed fee comparison. Includes a standard European broker affiliate mention, though the underlying UCITS structural analysis holds regardless of broker choice.',
      keyTakeaways: [
        'Choose Accumulating (Acc) over Distributing (Dist) while in the wealth-building phase to minimize annual dividend tax paperwork in Moldova.',
        'Compare Irish-domiciled UCITS funds on tracking difference and fund size (AUM), not just headline TER.',
        'One broad global index fund covers ~90% of investable global equities without manual rebalancing.',
      ],
      etfsMentioned: [
        {
          ticker: 'VWCE',
          isin: 'IE00BK5BQT80',
          name: 'Vanguard FTSE All-World UCITS ETF (Acc)',
          domicile: 'Ireland (UCITS)',
          type: 'Accumulating',
          ter: '0.22%',
          beginnerNote: 'Deep liquidity and proven tracking history; classic one-fund global core.',
        },
        {
          ticker: 'WEBN',
          isin: 'IE0003XJA0J9',
          name: 'Amundi Prime All Country World UCITS ETF (Acc)',
          domicile: 'Ireland (UCITS)',
          type: 'Accumulating',
          ter: '0.07%',
          beginnerNote: 'Ultra-low fee challenger domiciled in Ireland; newer track record to monitor.',
        },
      ],
      glossary: [
        {
          term: 'UCITS',
          simpleExplanation:
            'A European regulatory framework for funds that enforces strict investor protections, diversification rules, and cross-border accessibility—the standard wrapper for non-US investors.',
        },
        {
          term: 'Accumulating vs. Distributing',
          simpleExplanation:
            'Accumulating ETFs automatically reinvest company dividends into more shares inside the fund, whereas distributing ETFs pay cash dividends to your broker account.',
        },
        {
          term: 'TER (Total Expense Ratio)',
          simpleExplanation:
            'The annual percentage fee deducted automatically from the fund’s returns to cover management costs—0.22% equals €2.20 per €1,000 invested per year.',
        },
      ],
      analyzedAt: '2026-12-06T12:00:00.000Z',
    },
  },
  {
    id: 'sample-expected-returns',
    youtubeId: 'sample-2',
    channelId: 'ch-tom-crosshill',
    channelName: 'Tom Crosshill',
    channelHandle: '@thetomcrosshill',
    title: 'What Returns Can European ETF Investors Realistic Expect Over the Next 10 Years?',
    url: 'https://www.youtube.com/@thetomcrosshill',
    publishedAt: '2026-12-03T15:30:00.000Z',
    isShort: false,
    status: 'ANALYZED',
    isSample: true,
    digestId: 'digest-starter-1',
    analysis: {
      signalScore: 9,
      shouldWatch: true,
      headlineSummary:
        'Long-term global equity expectations center around 5–7% nominal (or ~4–5% after inflation), making steady monthly contributions far more decisive than market timing.',
      articleBody:
        'New investors often anchor expectations to the extraordinary 12–14% annualized US market run of the past decade. Looking across multi-decade global valuation cycles, forward-looking institutional estimates point toward more measured real returns—typically 4% to 5% above inflation over a full 10-to-20-year cycle.\n\nRather than discouraging beginners, realistic return math reinforces two essential habits: keeping investment costs below 0.25% per year and automating contributions regardless of short-term headlines. When expected real returns are 5%, paying 1.5% in bank fund fees eats nearly a third of your real compounding.\n\nEqually important is currency perspective: European investors earning or saving in EUR or MDL should focus on purchasing-power growth in hard global assets rather than chasing short-term exchange-rate swings.',
      moldovaRelevance:
        'Important for Moldovan beginners holding savings in MDL or EUR: global UCITS equity ETFs provide natural currency diversification across USD, EUR, GBP, and JPY corporate revenues. Verify SWIFT/SEPA transfer costs from Moldovan banks (e.g., maib, Victoriabank, OTP) so wire fees stay below ~0.5–1% per deposit by batching quarterly if needed.',
      euNoiseFiltered:
        'UK ISA allowance limits and Eurozone-specific inflation baskets are illustrative only; apply the real-return framework in EUR/USD terms.',
      biasAndSponsorCheck:
        'Grounded, sober educational framing with zero panic or clickbait promises. Focuses on historical base rates and valuation discipline.',
      keyTakeaways: [
        'Plan financial goals using a conservative 4–5% real (after-inflation) annual return assumption.',
        'Keep total costs (ETF TER + broker commission + bank wire fee) as low as practical.',
        'Batch smaller monthly savings into quarterly EUR transfers if international wire minimums are fixed.',
      ],
      etfsMentioned: [
        {
          ticker: 'IWDA',
          isin: 'IE00B4L5Y983',
          name: 'iShares Core MSCI World UCITS ETF (Acc)',
          domicile: 'Ireland (UCITS)',
          type: 'Accumulating',
          ter: '0.20%',
          beginnerNote: 'Covers developed markets across 23 countries; excludes emerging markets.',
        },
        {
          ticker: 'VUAA',
          isin: 'IE00BFMXXD54',
          name: 'Vanguard S&P 500 UCITS ETF (Acc)',
          domicile: 'Ireland (UCITS)',
          type: 'Accumulating',
          ter: '0.07%',
          beginnerNote: 'US large-cap only; higher single-country concentration than VWCE or IWDA.',
        },
      ],
      glossary: [
        {
          term: 'Real Return vs. Nominal Return',
          simpleExplanation:
            'Nominal return is the raw percentage gain shown on screen; real return subtracts inflation so you know how much extra purchasing power you actually gained.',
        },
        {
          term: 'Tracking Difference',
          simpleExplanation:
            'The true gap between an ETF’s actual performance and its benchmark index—often a better cost metric than TER alone.',
        },
      ],
      analyzedAt: '2026-12-04T10:00:00.000Z',
    },
  },
  {
    id: 'sample-broker-tax-check',
    youtubeId: 'sample-3',
    channelId: 'ch-bankers-notes',
    channelName: "The Banker's Notes",
    channelHandle: '@TheBankersNotes',
    title: 'Choosing an International Broker & Understanding European Withholding Taxes',
    url: 'https://www.youtube.com/@TheBankersNotes',
    publishedAt: '2026-11-30T11:00:00.000Z',
    isShort: false,
    status: 'ANALYZED',
    isSample: true,
    digestId: 'digest-starter-1',
    analysis: {
      signalScore: 8,
      shouldWatch: false,
      headlineSummary:
        'Broker custody regulation and W-8BEN/tax residency alignment matter more than zero-commission marketing banners for non-EU European residents.',
      articleBody:
        'Many beginner videos rank brokers solely on €0 trading promos, overlooking jurisdiction, investor compensation coverage, and whether the broker supports residents outside the EU/EEA. For long-term investors, tier-1 regulatory oversight, segregated client assets, and transparent FX conversion spreads matter far more than saving €1 on an order.\n\nThe second half explains internal vs. personal dividend taxation: even when you buy an accumulating UCITS ETF, the fund still pays internal withholding tax (e.g., 15% on US dividends for Irish UCITS) before reinvesting—you do not reclaim this yourself. Your personal tax obligation arises when you sell shares at a profit or receive cash distributions.',
      moldovaRelevance:
        'Critical distinction for Moldova: Interactive Brokers (IBKR) and XTB remain primary regulated options onboarding Moldovan tax residents, whereas EU-only apps mentioned in the video are unavailable. Keep annual broker statements to declare realized capital gains or cash dividends to the Moldovan State Tax Service (SFS) under current Fiscal Code rules.',
      euNoiseFiltered:
        'Skip the French PEA tax-free wrapper, Dutch Box 3 wealth tax examples, and Degiro EU-passporting rules—none apply to Moldovan tax residents.',
      biasAndSponsorCheck:
        'Contains an affiliate disclosure for a European broker; verify directly on each broker’s Moldova onboarding list before opening an account.',
      keyTakeaways: [
        'Prioritize regulated tier-1 brokers that explicitly onboard Moldovan residents and allow direct ETF ownership (not CFDs).',
        'Distinguish Level-1 fund withholding tax (handled inside Irish UCITS) from personal capital gains reporting.',
        'Export and archive every annual broker activity statement for future SFS tax verification.',
      ],
      etfsMentioned: [],
      glossary: [
        {
          term: 'Withholding Tax (Level 1 vs. Level 2)',
          simpleExplanation:
            'Level 1 is tax taken automatically before dividends reach the ETF; Level 2 is personal tax your local tax authority may charge when cash dividends or sale profits arrive in your account.',
        },
        {
          term: 'CFD vs. Physical ETF',
          simpleExplanation:
            'A physical ETF gives you real ownership of fund shares; a CFD is a derivative contract with the broker—always verify you are buying real ETF shares, not CFDs.',
        },
      ],
      analyzedAt: '2026-12-01T08:30:00.000Z',
    },
  },
];

export const STARTER_DIGEST: WeeklyDigest = {
  id: 'digest-starter-1',
  createdAt: '2026-12-06T18:00:00.000Z',
  weekLabel: '6 Dec 2026',
  subject: 'Sunday ETF Dispatch: One-Fund UCITS Cores, 10-Year Return Math & Moldova Broker Checks',
  editorialIntro:
    'This week’s European ETF creators converged on two calming fundamentals for beginners: keeping your portfolio to a single Irish-domiciled accumulating UCITS core (VWCE or WEBN) and anchoring expectations around 4–5% real long-term returns. Start with Angelo Colombo’s fee comparison first, then review the Moldova non-EU broker and tax-reporting notes below.',
  keyThemes: [
    'Irish UCITS Core Selection',
    'Realistic 10-Year Return Math',
    'Moldova Broker & Tax Filtering',
  ],
  priorityVideoId: 'sample-vwce-ucits',
  videoIds: ['sample-vwce-ucits', 'sample-expected-returns', 'sample-broker-tax-check'],
  htmlContent: buildDigestHtmlEmail({
    weekLabel: '6 Dec 2026',
    subject: 'Sunday ETF Dispatch: One-Fund UCITS Cores, 10-Year Return Math & Moldova Broker Checks',
    editorialIntro:
      'This week’s European ETF creators converged on two calming fundamentals for beginners: keeping your portfolio to a single Irish-domiciled accumulating UCITS core (VWCE or WEBN) and anchoring expectations around 4–5% real long-term returns. Start with Angelo Colombo’s fee comparison first, then review the Moldova non-EU broker and tax-reporting notes below.',
    keyThemes: [
      'Irish UCITS Core Selection',
      'Realistic 10-Year Return Math',
      'Moldova Broker & Tax Filtering',
    ],
    videos: STARTER_VIDEOS,
  }),
  sentViaEmail: false,
};
