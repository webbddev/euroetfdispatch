export type EtfDistributionType = 'Accumulating' | 'Distributing' | 'Mixed' | 'N/A';

export interface EtfMentioned {
  ticker: string;
  isin: string;
  name: string;
  domicile: string;
  type: EtfDistributionType;
  ter: string;
  beginnerNote: string;
}

export interface GlossaryItem {
  term: string;
  simpleExplanation: string;
}

export interface VideoAnalysis {
  signalScore: number; // 1 to 10
  shouldWatch: boolean;
  headlineSummary: string;
  articleBody: string;
  moldovaRelevance: string;
  euNoiseFiltered: string;
  biasAndSponsorCheck: string;
  keyTakeaways: string[];
  etfsMentioned: EtfMentioned[];
  glossary: GlossaryItem[];
  analyzedAt: string;
}

export type VideoStatus =
  | 'PENDING'
  | 'TRANSCRIPT_UNAVAILABLE'
  | 'ANALYZED'
  | 'FAILED'
  | 'DISMISSED';

export interface Channel {
  id: string;
  handle: string;
  youtubeId: string;
  name: string;
  url: string;
  focusNote: string;
  isActive: boolean;
  lastSyncedAt?: string;
}

export interface VideoItem {
  id: string;
  youtubeId: string;
  channelId: string;
  channelName: string;
  channelHandle: string;
  title: string;
  url: string;
  publishedAt: string;
  isShort: boolean;
  status: VideoStatus;
  transcript?: string;
  errorMessage?: string;
  isSample?: boolean;
  analysis?: VideoAnalysis;
  digestId?: string;
}

export interface WeeklyDigest {
  id: string;
  createdAt: string;
  weekLabel: string;
  subject: string;
  editorialIntro: string;
  keyThemes: string[];
  priorityVideoId: string;
  videoIds: string[];
  htmlContent: string;
  sentViaEmail: boolean;
  recipientEmail?: string;
}

export interface AnalysisCriteria {
  investorLocation: string;
  experienceLevel: string;
  prioritizeUcits: boolean;
  filterEuTaxWrappers: boolean;
  flagSponsorBias: boolean;
  includeBeginnerGlossary: boolean;
  customFocus: string;
}

export interface DigestSettings {
  recipientEmail: string;
  senderEmail?: string;
  digestDay: 'Sunday' | 'Monday' | 'Friday';
  ignoreShorts: boolean;
  criteria: AnalysisCriteria;
}
