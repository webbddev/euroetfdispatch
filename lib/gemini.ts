import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type GenerateContentParameters,
} from '@google/genai';
import type { AnalysisCriteria, VideoAnalysis, VideoItem } from './types';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const DEFAULT_GATEWAY_MODEL = 'google/gemini-2.5-flash';

function getGatewayToken(): string | undefined {
  return (
    process.env.AI_GATEWAY_API_KEY?.trim() ||
    process.env.VERCEL_OIDC_TOKEN?.trim() ||
    undefined
  );
}

function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
}

async function callVercelAiGateway(params: {
  system: string;
  prompt: string;
}): Promise<string> {
  const token = getGatewayToken();
  if (!token) {
    throw new Error(
      'Neither AI_GATEWAY_API_KEY nor GEMINI_API_KEY is configured in environment secrets.'
    );
  }

  const model = process.env.AI_GATEWAY_MODEL?.trim() || DEFAULT_GATEWAY_MODEL;
  const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: params.system },
        { role: 'user', content: params.prompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Vercel AI Gateway error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Vercel AI Gateway returned an empty response.');
  }

  return stripJsonFences(content);
}

async function generateWithFallback(
  params: Omit<GenerateContentParameters, 'model'>
) {
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('PRIMARY_TIMEOUT_503')), 15000)
  );

  try {
    return await Promise.race([
      ai.models.generateContent({
        model: PRIMARY_MODEL,
        ...params,
      }),
      timeoutPromise,
    ]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient =
      msg.includes('PRIMARY_TIMEOUT_503') ||
      msg.includes('503') ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('high demand') ||
      msg.includes('429');

    if (!isTransient) throw err;

    const fallbackConfig = params.config
      ? {
          ...params.config,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        }
      : undefined;

    return await ai.models.generateContent({
      model: FALLBACK_MODEL,
      contents: params.contents,
      config: fallbackConfig,
    });
  }
}

function buildSystemInstruction(criteria: AnalysisCriteria): string {
  return `You are a calm, objective financial educator writing editorial research briefings for a complete beginner to ETF investing living in ${criteria.investorLocation || 'Moldova'} (geographically in Europe, non-EU tax resident).

Core analytical rules:
1. Strip away YouTube clickbait, panic thumbnails, and hype. Write with intellectual rigor and clarity.
2. Translate complex concepts (TER, tracking difference, accumulating vs. distributing, UCITS vs. US-domiciled ETFs, expected long-term real returns, global equity concentration) into plain language.
3. Explicitly separate what applies to a Moldova-based non-EU investor:
   ${criteria.prioritizeUcits ? '- Highlight universal Irish-domiciled UCITS ETF principles (VWCE, IWDA, VUAA, WEBN, etc.), dividend withholding treaties, and international brokers accessible from Moldova (e.g., Interactive Brokers, XTB, Freedom24).' : ''}
   ${criteria.filterEuTaxWrappers ? '- Clearly filter out EU/UK-only noise (UK ISAs, German Vorabpauschale / Sparerpauschbetrag, French PEA, Dutch Box 3, EU-only neobrokers like Trade Republic or Scalable Capital). Never give personalized tax advice; flag tax points as items to verify with Moldova State Tax Service (SFS) rules.' : ''}
4. ${criteria.flagSponsorBias ? 'Audit the video for broker sponsorships, affiliate pushes, fear-mongering, or unrealistic return claims.' : 'Note any obvious promotional bias.'}
5. ${criteria.includeBeginnerGlossary ? 'Extract 2 to 5 technical terms from the video and explain them in 1-2 plain sentences for a first-time investor.' : 'Include a minimal glossary only if essential.'}
${criteria.customFocus ? `6. Additional user focus criteria: ${criteria.customFocus}` : ''}`;
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    signalScore: {
      type: Type.INTEGER,
      description:
        'Score from 1 to 10 indicating practical educational value for a beginner ETF investor in Moldova (1 = pure clickbait or EU-only tax noise, 10 = essential foundational guidance).',
    },
    shouldWatch: {
      type: Type.BOOLEAN,
      description: 'True only if watching the video itself adds meaningful nuance beyond the article.',
    },
    headlineSummary: {
      type: Type.STRING,
      description: 'One crisp, non-clickbait sentence summarizing the core thesis.',
    },
    articleBody: {
      type: Type.STRING,
      description:
        'A 250-400 word well-structured editorial newsletter article explaining the insights clearly for a beginner, split into 2-3 readable paragraphs.',
    },
    moldovaRelevance: {
      type: Type.STRING,
      description:
        'Specific breakdown of what applies to an investor based in Moldova (UCITS access, IBKR/XTB considerations, EUR/USD funding, SFS verification notes).',
    },
    euNoiseFiltered: {
      type: Type.STRING,
      description:
        'Specific EU/UK-only tax rules, wrappers, or brokers mentioned in the video that a Moldova resident can safely ignore (or "None mentioned" if universal).',
    },
    biasAndSponsorCheck: {
      type: Type.STRING,
      description:
        'Honest assessment of sponsor pitches, affiliate conflicts, hype, or balanced data-backed tone.',
    },
    keyTakeaways: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 concise actionable takeaways for a long-term passive ETF beginner.',
    },
    etfsMentioned: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          ticker: { type: Type.STRING },
          isin: { type: Type.STRING, description: 'ISIN if known/mentioned, otherwise "Check broker"' },
          name: { type: Type.STRING },
          domicile: { type: Type.STRING, description: 'e.g. Ireland (UCITS), Luxembourg (UCITS), US' },
          type: {
            type: Type.STRING,
            description: 'Must be one of: Accumulating, Distributing, Mixed, N/A',
          },
          ter: { type: Type.STRING, description: 'Expense ratio e.g. 0.22% or Unknown' },
          beginnerNote: { type: Type.STRING },
        },
        required: ['ticker', 'isin', 'name', 'domicile', 'type', 'ter', 'beginnerNote'],
      },
    },
    glossary: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          simpleExplanation: { type: Type.STRING },
        },
        required: ['term', 'simpleExplanation'],
      },
    },
  },
  required: [
    'signalScore',
    'shouldWatch',
    'headlineSummary',
    'articleBody',
    'moldovaRelevance',
    'euNoiseFiltered',
    'biasAndSponsorCheck',
    'keyTakeaways',
    'etfsMentioned',
    'glossary',
  ],
};

function normalizeAnalysis(rawText: string): VideoAnalysis {
  const parsed = JSON.parse(stripJsonFences(rawText));
  const normalizeType = (val: string): 'Accumulating' | 'Distributing' | 'Mixed' | 'N/A' => {
    if (val === 'Accumulating' || val === 'Distributing' || val === 'Mixed') return val;
    return 'N/A';
  };

  return {
    signalScore: Math.max(1, Math.min(10, Math.round(Number(parsed.signalScore) || 5))),
    shouldWatch: Boolean(parsed.shouldWatch),
    headlineSummary: String(parsed.headlineSummary || 'Summary unavailable.'),
    articleBody: String(parsed.articleBody || ''),
    moldovaRelevance: String(parsed.moldovaRelevance || ''),
    euNoiseFiltered: String(parsed.euNoiseFiltered || 'None noted.'),
    biasAndSponsorCheck: String(parsed.biasAndSponsorCheck || 'No obvious bias detected.'),
    keyTakeaways: Array.isArray(parsed.keyTakeaways)
      ? parsed.keyTakeaways.map((item: unknown) => String(item))
      : [],
    etfsMentioned: Array.isArray(parsed.etfsMentioned)
      ? parsed.etfsMentioned.map((e: Record<string, unknown>) => ({
          ticker: String(e.ticker || ''),
          isin: String(e.isin || 'Verify ISIN'),
          name: String(e.name || ''),
          domicile: String(e.domicile || 'Unknown'),
          type: normalizeType(String(e.type || 'N/A')),
          ter: String(e.ter || 'Unknown'),
          beginnerNote: String(e.beginnerNote || ''),
        }))
      : [],
    glossary: Array.isArray(parsed.glossary)
      ? parsed.glossary.map((g: Record<string, unknown>) => ({
          term: String(g.term || ''),
          simpleExplanation: String(g.simpleExplanation || ''),
        }))
      : [],
    analyzedAt: new Date().toISOString(),
  };
}

export async function analyzeVideoTranscriptWithGemini(params: {
  channelName: string;
  videoTitle: string;
  transcript: string;
  criteria: AnalysisCriteria;
}): Promise<VideoAnalysis> {
  const useGateway = Boolean(process.env.AI_GATEWAY_API_KEY?.trim()) || (!process.env.GEMINI_API_KEY && Boolean(getGatewayToken()));

  if (useGateway) {
    const system = `${buildSystemInstruction(params.criteria)}\n\nOutput ONLY valid JSON matching the exact schema requested. No markdown fences.`;
    const prompt = `Analyze this YouTube video transcript and return ONLY a valid JSON object with these exact keys:
{
  "signalScore": integer (1-10),
  "shouldWatch": boolean,
  "headlineSummary": string,
  "articleBody": string (250-400 words in 2-3 paragraphs),
  "moldovaRelevance": string,
  "euNoiseFiltered": string,
  "biasAndSponsorCheck": string,
  "keyTakeaways": [string, string, string],
  "etfsMentioned": [{"ticker": string, "isin": string, "name": string, "domicile": string, "type": "Accumulating"|"Distributing"|"Mixed"|"N/A", "ter": string, "beginnerNote": string}],
  "glossary": [{"term": string, "simpleExplanation": string}]
}

Channel: ${params.channelName}
Video Title: ${params.videoTitle}

Transcript:
${params.transcript.slice(0, 48000)}`;

    const jsonText = await callVercelAiGateway({ system, prompt });
    return normalizeAnalysis(jsonText);
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      'No AI API key configured. Set AI_GATEWAY_API_KEY (for Vercel AI Gateway) or GEMINI_API_KEY in your environment variables.'
    );
  }

  const response = await generateWithFallback({
    contents: `Analyze this YouTube video transcript and return a structured editorial analysis.

Channel: ${params.channelName}
Video Title: ${params.videoTitle}

Transcript:
${params.transcript.slice(0, 48000)}`,
    config: {
      systemInstruction: buildSystemInstruction(params.criteria),
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: ANALYSIS_RESPONSE_SCHEMA,
    },
  });

  return normalizeAnalysis(response.text ?? '{}');
}

export async function compileWeeklyDigestWithGemini(videos: VideoItem[]): Promise<{
  subject: string;
  editorialIntro: string;
  keyThemes: string[];
  priorityVideoId: string;
}> {
  const analyzed = videos.filter((v) => v.analysis);
  if (analyzed.length === 0) {
    throw new Error('At least one analyzed video is required to compile a weekly digest.');
  }

  const summaryInput = analyzed
    .map(
      (v) =>
        `ID: ${v.id} | Channel: ${v.channelName} | Signal: ${v.analysis!.signalScore}/10 | Title: "${v.title}" | Thesis: ${v.analysis!.headlineSummary} | Moldova Note: ${v.analysis!.moldovaRelevance}`
    )
    .join('\n');

  const useGateway = Boolean(process.env.AI_GATEWAY_API_KEY?.trim()) || (!process.env.GEMINI_API_KEY && Boolean(getGatewayToken()));

  let rawJsonText = '{}';

  if (useGateway) {
    const system =
      'You are the chief editor of a calm, intelligent weekly European ETF newsletter tailored for a beginner investor in Moldova. Output ONLY valid JSON.';
    const prompt = `Synthesize these analyzed European ETF videos into a cohesive Sunday Morning Weekly Digest and return ONLY valid JSON with keys:
{
  "subject": string,
  "editorialIntro": string (3-4 sentences),
  "keyThemes": [string],
  "priorityVideoId": string (exact ID from input list)
}

Videos:
${summaryInput}`;
    rawJsonText = await callVercelAiGateway({ system, prompt });
  } else {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error(
        'No AI API key configured. Set AI_GATEWAY_API_KEY (for Vercel AI Gateway) or GEMINI_API_KEY in your environment variables.'
      );
    }

    const response = await generateWithFallback({
      contents: `Synthesize these analyzed European ETF videos into a cohesive Sunday Morning Weekly Digest for a beginner investor in Moldova.\n\nVideos:\n${summaryInput}`,
      config: {
        systemInstruction:
          'You are the chief editor of a calm, intelligent weekly European ETF newsletter tailored for a beginner investor in Moldova. Avoid hype or urgency.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: {
              type: Type.STRING,
              description: 'Calm, editorial email subject line summarizing the week.',
            },
            editorialIntro: {
              type: Type.STRING,
              description:
                'A 3-4 sentence editorial introduction connecting the week’s videos, highlighting common threads, and advising which single dispatch to read first.',
            },
            keyThemes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2-4 short thematic phrases covered this week.',
            },
            priorityVideoId: {
              type: Type.STRING,
              description: 'The exact ID of the highest-signal video from the input list.',
            },
          },
          required: ['subject', 'editorialIntro', 'keyThemes', 'priorityVideoId'],
        },
      },
    });
    rawJsonText = response.text ?? '{}';
  }

  const parsed = JSON.parse(stripJsonFences(rawJsonText));
  const validPriority = analyzed.some((v) => v.id === parsed.priorityVideoId)
    ? String(parsed.priorityVideoId)
    : analyzed[0].id;

  return {
    subject: String(parsed.subject || 'Weekly European ETF Dispatch'),
    editorialIntro: String(parsed.editorialIntro || ''),
    keyThemes: Array.isArray(parsed.keyThemes)
      ? parsed.keyThemes.map((t: unknown) => String(t))
      : [],
    priorityVideoId: validPriority,
  };
}
