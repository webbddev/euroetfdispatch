'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  Download,
  Mail,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import heroMapImage from '@/src/assets/images/editorial_europe_dispatch_hero_1796825404134.jpg';
import {
  DEFAULT_SETTINGS,
  INITIAL_CHANNELS,
  STARTER_DIGEST,
  STARTER_VIDEOS,
} from '@/lib/seed-data';
import type {
  Channel,
  DigestSettings,
  VideoItem,
  WeeklyDigest,
} from '@/lib/types';
import { ArticleDetail } from './ArticleDetail';
import { ChannelManager } from './ChannelManager';
import { ModeToggle } from './mode-toggle';
import { TickersGlossaryView } from './TickersGlossaryView';

type TabKey = 'digest' | 'articles' | 'channels' | 'glossary';

const STORAGE_KEY = 'euro_etf_dispatch_state_v1';

interface StoredState {
  channels: Channel[];
  videos: VideoItem[];
  digests: WeeklyDigest[];
  settings: DigestSettings;
}

export function DigestWorkspace() {
  const [activeTab, setActiveTab] = useState<TabKey>('digest');
  const [hydrated, setHydrated] = useState(false);

  const [channels, setChannels] = useState<Channel[]>(INITIAL_CHANNELS);
  const [videos, setVideos] = useState<VideoItem[]>(STARTER_VIDEOS);
  const [digests, setDigests] = useState<WeeklyDigest[]>([STARTER_DIGEST]);
  const [settings, setSettings] = useState<DigestSettings>(DEFAULT_SETTINGS);

  const [syncing, setSyncing] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [compilingDigest, setCompilingDigest] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'info' | 'error';
    text: string;
    actionLabel?: string;
    actionTab?: TabKey;
  } | null>(null);

  // Digest email preview / delivery states
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [copiedHtml, setCopiedHtml] = useState(false);

  // Articles tab states
  const [quickUrl, setQuickUrl] = useState('');
  const [quickTranscript, setQuickTranscript] = useState('');
  const [needsManualTranscript, setNeedsManualTranscript] = useState(false);
  const [analyzingQuick, setAnalyzingQuick] = useState(false);
  const [showCriteria, setShowCriteria] = useState(false);
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [signalFilter, setSignalFilter] = useState<'all' | 'high'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Load persisted state from NeonDB API (or localStorage fallback if DATABASE_URL is unset)
  useEffect(() => {
    let cancelled = false;
    async function loadInitialState() {
      try {
        const res = await fetch('/api/state', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as {
            persistence?: 'neondb' | 'local';
            channels?: Channel[];
            videos?: VideoItem[];
            digests?: WeeklyDigest[];
            settings?: DigestSettings;
          };
          if (!cancelled && data.persistence === 'neondb') {
            if (Array.isArray(data.channels) && data.channels.length > 0) {
              setChannels(data.channels);
            }
            if (Array.isArray(data.videos) && data.videos.length > 0) {
              setVideos(data.videos);
            }
            if (Array.isArray(data.digests) && data.digests.length > 0) {
              setDigests(data.digests);
            }
            if (data.settings) {
              setSettings(data.settings);
            }
            setHydrated(true);
            return;
          }
        }
      } catch {
        // Fallback to localStorage if API is unavailable
      }

      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<StoredState>;
          if (Array.isArray(parsed.channels) && parsed.channels.length > 0) {
            setChannels(parsed.channels);
          }
          if (Array.isArray(parsed.videos) && parsed.videos.length > 0) {
            setVideos(parsed.videos);
          }
          if (Array.isArray(parsed.digests) && parsed.digests.length > 0) {
            setDigests(parsed.digests);
          }
          if (parsed.settings) {
            setSettings(parsed.settings);
          }
        }
      } catch {
        // Ignore malformed storage and keep defaults
      } finally {
        if (!cancelled) {
          setHydrated(true);
        }
      }
    }

    loadInitialState();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save state to localStorage cache
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredState = { channels, videos, digests, settings };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, channels, videos, digests, settings]);

  // Persist settings updates to NeonDB when configured
  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      }).catch(() => {
        // Ignore silent background sync errors
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [hydrated, settings]);

  const latestDigest = digests[0] ?? null;

  const analyzedVideos = useMemo(
    () =>
      videos
        .filter((v) => v.status === 'ANALYZED' && v.analysis)
        .sort(
          (a, b) =>
            new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        ),
    [videos]
  );

  const digestVideos = useMemo(() => {
    if (!latestDigest) return analyzedVideos;
    const byId = new Map(analyzedVideos.map((v) => [v.id, v]));
    const matched = latestDigest.videoIds
      .map((id) => byId.get(id))
      .filter((v): v is VideoItem => Boolean(v));
    return matched.length > 0 ? matched : analyzedVideos;
  }, [latestDigest, analyzedVideos]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return analyzedVideos.filter((v) => {
      if (channelFilter !== 'all' && v.channelId !== channelFilter) return false;
      if (signalFilter === 'high' && (v.analysis?.signalScore ?? 0) < 7) return false;
      if (!q) return true;
      const haystack = [
        v.title,
        v.channelName,
        v.analysis?.headlineSummary ?? '',
        v.analysis?.articleBody ?? '',
        ...(v.analysis?.etfsMentioned.map((e) => `${e.ticker} ${e.isin} ${e.name}`) ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [analyzedVideos, channelFilter, signalFilter, searchQuery]);

  async function handleSyncChannels() {
    setSyncing(true);
    setNotice(null);
    try {
      const res = await fetch('/api/youtube/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channels,
          ignoreShorts: settings.ignoreShorts,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Channel sync failed.');
      }

      if (Array.isArray(data.updatedChannels)) {
        setChannels(data.updatedChannels);
      }

      const incoming = (data.discoveredVideos ?? []) as Array<{
        youtubeId: string;
        channelId: string;
        channelName: string;
        channelHandle: string;
        title: string;
        url: string;
        publishedAt: string;
        isShort: boolean;
      }>;

      let addedCount = 0;
      setVideos((prev) => {
        const existingYtIds = new Set(prev.map((p) => p.youtubeId));
        const newItems: VideoItem[] = [];
        for (const item of incoming) {
          if (!existingYtIds.has(item.youtubeId)) {
            existingYtIds.add(item.youtubeId);
            addedCount++;
            newItems.push({
              id: `yt-${item.youtubeId}`,
              youtubeId: item.youtubeId,
              channelId: item.channelId,
              channelName: item.channelName,
              channelHandle: item.channelHandle,
              title: item.title,
              url: item.url,
              publishedAt: item.publishedAt,
              isShort: item.isShort,
              status: 'PENDING',
            });
          }
        }
        return [...newItems, ...prev];
      });

      const errCount = Array.isArray(data.errors) ? data.errors.length : 0;
      setNotice({
        type: errCount > 0 ? 'error' : 'info',
        text:
          addedCount > 0
            ? `Synced RSS feeds: discovered ${addedCount} new upload${addedCount === 1 ? '' : 's'}. Open Channels or Articles to extract & analyze.`
            : errCount > 0
              ? `Sync completed with ${errCount} feed warning(s): ${data.errors[0].message}`
              : 'All active channels are up to date.',
      });

      if (addedCount > 0) {
        setActiveTab('channels');
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to sync channels.',
      });
    } finally {
      setSyncing(false);
    }
  }

  async function handleAddChannel(input: string) {
    const res = await fetch('/api/channels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input,
        ignoreShorts: settings.ignoreShorts,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not resolve channel.');
    }

    const resolved = data.channel as Channel;

    const existing = channels.find(
      (c) =>
        c.youtubeId === resolved.youtubeId ||
        c.handle.toLowerCase() === resolved.handle.toLowerCase()
    );
    if (existing) {
      throw new Error(`${resolved.name} (${resolved.handle}) is already tracked.`);
    }

    setChannels((prev) => [resolved, ...prev]);

    const recent = (data.recentVideos ?? []) as Array<{
      youtubeId: string;
      title: string;
      url: string;
      isShort: boolean;
      publishedAt: string;
    }>;

    setVideos((prev) => {
      const existingIds = new Set(prev.map((v) => v.youtubeId));
      const newVids: VideoItem[] = recent
        .filter((rv) => !existingIds.has(rv.youtubeId))
        .map((rv) => ({
          id: `yt-${rv.youtubeId}`,
          youtubeId: rv.youtubeId,
          channelId: resolved.id,
          channelName: resolved.name,
          channelHandle: resolved.handle,
          title: rv.title,
          url: rv.url,
          publishedAt: rv.publishedAt,
          isShort: rv.isShort,
          status: 'PENDING',
        }));
      return [...newVids, ...prev];
    });

    setNotice({
      type: 'info',
      text: `Added ${resolved.name} (${resolved.handle}) and imported recent uploads.`,
    });
  }

  async function handleAnalyzeVideo(video: VideoItem, manualTranscript?: string) {
    setAnalyzingId(video.id);
    setNotice(null);
    try {
      const res = await fetch('/api/youtube/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          existingVideoId: video.id,
          videoUrlOrId: video.youtubeId.startsWith('sample-') ? undefined : video.youtubeId,
          channelId: video.channelId,
          channelName: video.channelName,
          channelHandle: video.channelHandle,
          videoTitle: video.title,
          videoUrl: video.url,
          publishedAt: video.publishedAt,
          manualTranscript: manualTranscript ?? video.transcript,
          criteria: settings.criteria,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.transcriptUnavailable) {
          setVideos((prev) =>
            prev.map((item) =>
              item.id === video.id
                ? {
                    ...item,
                    status: 'TRANSCRIPT_UNAVAILABLE',
                    errorMessage: data.error,
                  }
                : item
            )
          );
          setNotice({ type: 'error', text: data.error });
          return;
        }
        throw new Error(data.error || 'Analysis failed.');
      }

      setVideos((prev) =>
        prev.map((item) =>
          item.id === video.id
            ? {
                ...item,
                status: 'ANALYZED',
                transcript: data.transcript,
                analysis: data.analysis,
                errorMessage: undefined,
                isSample: false,
              }
            : item
        )
      );

      setNotice({
        type: 'info',
        text: `Analyzed "${video.title}" — Signal ${data.analysis.signalScore}/10.`,
        actionLabel: 'View in Articles',
        actionTab: 'articles',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed.';
      setVideos((prev) =>
        prev.map((item) =>
          item.id === video.id ? { ...item, status: 'FAILED', errorMessage: msg } : item
        )
      );
      setNotice({ type: 'error', text: msg });
    } finally {
      setAnalyzingId(null);
    }
  }

  async function handleQuickAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!quickUrl.trim() && !quickTranscript.trim()) return;
    setAnalyzingQuick(true);
    setNotice(null);

    try {
      const res = await fetch('/api/youtube/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoUrlOrId: quickUrl.trim() || undefined,
          manualTranscript: quickTranscript.trim() || undefined,
          criteria: settings.criteria,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.transcriptUnavailable) {
          setNeedsManualTranscript(true);
          setNotice({ type: 'error', text: data.error });
          return;
        }
        throw new Error(data.error || 'Analysis failed.');
      }

      const matchedChannel = channels.find(
        (c) =>
          (data.channelHandle &&
            c.handle.toLowerCase() === String(data.channelHandle).toLowerCase()) ||
          (data.channelName &&
            c.name.toLowerCase() === String(data.channelName).toLowerCase())
      );

      const newVideo: VideoItem = {
        id: data.id || `yt-${data.youtubeId}`,
        youtubeId: data.youtubeId,
        channelId: matchedChannel?.id || 'manual-entry',
        channelName: data.channelName || 'European ETF Creator',
        channelHandle: data.channelHandle || '@youtube',
        title: data.title || 'Analyzed YouTube Briefing',
        url: quickUrl.trim().startsWith('http')
          ? quickUrl.trim()
          : `https://www.youtube.com/watch?v=${data.youtubeId}`,
        publishedAt: new Date().toISOString(),
        isShort: false,
        status: 'ANALYZED',
        transcript: data.transcript,
        analysis: data.analysis,
      };

      setVideos((prev) => [
        newVideo,
        ...prev.filter((item) => item.youtubeId !== newVideo.youtubeId),
      ]);
      setChannelFilter('all');
      setSignalFilter('all');
      setSearchQuery('');
      setQuickUrl('');
      setQuickTranscript('');
      setNeedsManualTranscript(false);
      setNotice({
        type: 'info',
        text: `Analyzed "${newVideo.title}" (Signal ${data.analysis.signalScore}/10) — added below.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to analyze video.',
      });
    } finally {
      setAnalyzingQuick(false);
    }
  }

  async function handleCompileDigest(sendEmail: boolean) {
    if (analyzedVideos.length === 0) {
      setNotice({ type: 'error', text: 'Analyze at least one video first.' });
      return;
    }

    setCompilingDigest(true);
    setNotice(null);
    try {
      const pool = analyzedVideos.slice(0, 7);
      const res = await fetch('/api/digest/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videos: pool,
          recipientEmail: settings.recipientEmail,
          sendEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Digest compilation failed.');
      }

      setDigests((prev) => [data.digest, ...prev]);
      setShowEmailPreview(true);
      const isEmailError = Boolean(sendEmail && !data.digest?.sentViaEmail);
      setNotice({
        type: isEmailError ? 'error' : 'info',
        text: data.emailNotice || 'Weekly digest compiled successfully.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to compile digest.',
      });
    } finally {
      setCompilingDigest(false);
    }
  }

  function handleCopyHtml() {
    if (!latestDigest) return;
    navigator.clipboard.writeText(latestDigest.htmlContent);
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 2000);
  }

  function handleDownloadHtml() {
    if (!latestDigest) return;
    const blob = new Blob([latestDigest.htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `euro-etf-digest-${latestDigest.weekLabel.replace(/\s+/g, '-').toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const navItems: Array<{ key: TabKey; label: string }> = [
    { key: 'digest', label: 'Digest' },
    { key: 'articles', label: 'Articles' },
    { key: 'channels', label: 'Channels' },
    { key: 'glossary', label: 'Tickers & Glossary' },
  ];

  const leadVideo = digestVideos[0] ?? null;
  const secondaryVideos = digestVideos.slice(1);

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-[#E7E2D8] dark:border-[#2E2A25] bg-[#FBF9F5]/95 dark:bg-[#141210]/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-[1200px] px-3.5 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2 sm:gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('digest')}
            className="font-serif text-[15px] sm:text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5F1EA] whitespace-nowrap shrink-0 text-left cursor-pointer"
          >
            EuroETF Dispatch
          </button>

          <nav
            aria-label="Primary sections"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#14532D] dark:border-[#4ADE80] text-[#1C1917] dark:text-[#F5F1EA]'
                      : 'border-transparent text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F1EA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ModeToggle />
            <button
              type="button"
              onClick={handleSyncChannels}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 text-xs font-medium bg-[#14532D] text-white rounded-md hover:bg-[#14532D]/90 dark:bg-[#166534] dark:hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing...' : 'Sync Channels'}</span>
            </button>
          </div>
        </div>

        {/* Mobile & tablet navigation row */}
        <div className="flex lg:hidden border-t border-[#ECE7DD] dark:border-[#2E2A25] px-3.5 sm:px-6 py-2 gap-4 sm:gap-6 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`text-xs sm:text-[13px] font-medium py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#14532D] dark:border-[#4ADE80] text-[#1C1917] dark:text-[#F5F1EA]'
                    : 'border-transparent text-[#57534E] dark:text-[#A8A29E]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 sm:px-6 py-6 sm:py-10 space-y-10">
        {notice && (
          <div
            role="status"
            className={`rounded-lg border px-4 py-3 text-sm flex items-center justify-between gap-4 ${
              notice.type === 'error'
                ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#2A1215] dark:text-[#FCA5A5]'
                : 'border-[#D1E2D7] bg-[#F2F7F4] text-[#14532D] dark:border-[#1E3A2A] dark:bg-[#132219] dark:text-[#4ADE80]'
            }`}
          >
            <span className="min-w-0">
              {notice.text}
              {notice.actionLabel && notice.actionTab && (
                <>
                  {' '}
                  <button
                    type="button"
                    onClick={() => {
                      const targetTab = notice.actionTab!;
                      if (targetTab === 'articles') {
                        setChannelFilter('all');
                        setSignalFilter('all');
                        setSearchQuery('');
                      }
                      setActiveTab(targetTab);
                      setNotice(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer"
                  >
                    {notice.actionLabel} →
                  </button>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-medium underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          {activeTab === 'digest' && (
            <motion.div
              key="digest"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-12"
            >
              {/* Editorial Hero Split */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-10 border-b border-[#E7E2D8] dark:border-[#2E2A25]">
                <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <p className="text-xs tracking-widest uppercase text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                      Weekly European ETF Briefing · Moldova Edition ·{' '}
                      {channels.filter((c) => c.isActive).length} Channels Tracked
                    </p>
                    <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#1C1917] dark:text-[#F5F1EA] leading-[1.1] text-balance">
                      Calm ETF Research for Investors in Moldova
                    </h1>
                    <p className="text-base text-[#44403C] dark:text-[#D6D0C4] leading-relaxed max-w-xl">
                      Monitors European ETF YouTube channels, extracts transcripts, strips out
                      clickbait and EU-only tax wrappers, and compiles a Sunday-ready dispatch
                      focused on UCITS fundamentals.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleCompileDigest(false)}
                      disabled={compilingDigest}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-white dark:bg-[#F5F1EA] dark:text-[#1C1917] rounded-md hover:bg-[#292524] dark:hover:bg-[#E7E2D8] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      {compilingDigest ? 'Compiling Briefing...' : 'Compile Weekly Digest'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('articles')}
                      className="px-4 py-2.5 text-sm font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#1C1917] text-[#1C1917] dark:text-[#F5F1EA] rounded-md hover:bg-[#F7F4EE] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Analyze a Video URL
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[320px] rounded-lg overflow-hidden border border-[#E7E2D8] dark:border-[#2E2A25] bg-[#F3EFE6] dark:bg-[#1C1917]">
                  <Image
                    src={heroMapImage}
                    alt="Editorial map connecting London, Frankfurt, Paris, and Chisinau"
                    fill
                    priority
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              </section>

              {/* Weekly Digest Briefing & Email Builder */}
              {latestDigest && (
                <section className="rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-[#F3EFE6]/70 dark:bg-[#1C1917] p-5 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2 max-w-3xl min-w-0">
                      <p className="text-xs tracking-widest uppercase text-[#57534E] dark:text-[#A8A29E] tabular-nums">
                        Current Weekly Issue · {latestDigest.weekLabel} ·{' '}
                        {latestDigest.videoIds.length} Briefings Included
                      </p>
                      <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#1C1917] dark:text-[#F5F1EA] text-balance">
                        {latestDigest.subject}
                      </h2>
                    </div>
                  </div>

                  <p className="text-[15.5px] leading-relaxed text-[#292524] dark:text-[#E7E2D8] max-w-3xl">
                    {latestDigest.editorialIntro}
                  </p>

                  {latestDigest.keyThemes.length > 0 && (
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F5F1EA]">
                        Themes:{' '}
                      </span>
                      {latestDigest.keyThemes.join(' · ')}
                    </p>
                  )}

                  {/* Newsletter Delivery & Export Toolbar */}
                  <div className="pt-5 border-t border-[#DFD8CA] dark:border-[#2E2A25] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowEmailPreview((prev) => !prev)}
                        className="px-3.5 py-2 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F1EA] rounded-md hover:bg-[#FBF9F5] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {showEmailPreview ? 'Hide Email Preview' : 'Preview HTML Email'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyHtml}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F1EA] rounded-md hover:bg-[#FBF9F5] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedHtml ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#14532D] dark:text-[#4ADE80]" />
                            Copied HTML
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy HTML
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadHtml}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F1EA] rounded-md hover:bg-[#FBF9F5] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download .html
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full lg:w-auto">
                      <input
                        type="email"
                        value="digest@tetradov.uk"
                        readOnly
                        disabled
                        aria-label="Sender email"
                        title="Verified sender address"
                        className="w-full sm:w-auto sm:min-w-[175px] rounded-md border border-[#DFD8CA] dark:border-[#2E2A25] bg-[#EFEAE0] dark:bg-[#221F1C] px-3 py-2 text-xs text-[#57534E] dark:text-[#A8A29E] cursor-not-allowed"
                      />
                      <input
                        type="email"
                        value={settings.recipientEmail}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, recipientEmail: e.target.value }))
                        }
                        placeholder="To (recipient email)"
                        className="w-full sm:w-auto sm:min-w-[195px] rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#141210] px-3 py-2 text-xs text-[#1C1917] dark:text-[#F5F1EA] placeholder:text-[#A8A29E] dark:placeholder:text-[#78716C] focus:border-[#14532D] dark:focus:border-[#4ADE80] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleCompileDigest(true)}
                        disabled={compilingDigest || !settings.recipientEmail.trim()}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#14532D] text-white rounded-md hover:bg-[#14532D]/90 dark:bg-[#166534] dark:hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Send Digest
                      </button>
                    </div>
                  </div>

                  {showEmailPreview && (
                    <div className="pt-4">
                      <iframe
                        title="Weekly Digest Email Preview"
                        srcDoc={latestDigest.htmlContent}
                        className="w-full h-[420px] sm:h-[540px] rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-white"
                      />
                    </div>
                  )}
                </section>
              )}

              {/* Lead Story + Secondary Dispatches */}
              <section className="space-y-2">
                <div className="flex items-baseline justify-between gap-4 pb-2">
                  <h2 className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#F5F1EA]">
                    Dispatches in This Issue
                  </h2>
                  <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                    Ranked for Moldova beginner relevance
                  </span>
                </div>

                {leadVideo && (
                  <ArticleDetail
                    video={leadVideo}
                    indexLabel="01 · Lead Dispatch"
                    isLead
                    onReanalyze={(v) => handleAnalyzeVideo(v)}
                    analyzingId={analyzingId}
                  />
                )}

                {secondaryVideos.map((v, idx) => (
                  <ArticleDetail
                    key={v.id}
                    video={v}
                    indexLabel={`0${idx + 2}`}
                    onReanalyze={(item) => handleAnalyzeVideo(item)}
                    analyzingId={analyzingId}
                  />
                ))}
              </section>
            </motion.div>
          )}

          {activeTab === 'articles' && (
            <motion.div
              key="articles"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="space-y-10"
            >
              {/* Single-Video Extractor & Criteria */}
              <section className="rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-white dark:bg-[#1C1917] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-serif text-2xl font-medium text-[#1C1917] dark:text-[#F5F1EA]">
                      Extract &amp; Analyze Any ETF Video
                    </h2>
                    <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                      Paste a YouTube video link to extract its transcript and generate a
                      Moldova-tailored article.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCriteria((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-[#FBF9F5] dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F1EA] rounded-md hover:bg-[#F3EFE6] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    {showCriteria ? 'Hide Agent Criteria' : 'Edit Agent Criteria'}
                  </button>
                </div>

                <form onSubmit={handleQuickAnalyze} className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={quickUrl}
                      onChange={(e) => setQuickUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... or video ID"
                      className="flex-1 rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-[#FBF9F5] dark:bg-[#141210] px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F5F1EA] placeholder:text-[#A8A29E] dark:placeholder:text-[#78716C] focus:border-[#14532D] dark:focus:border-[#4ADE80] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={analyzingQuick || (!quickUrl.trim() && !quickTranscript.trim())}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#14532D] text-white rounded-md hover:bg-[#14532D]/90 dark:bg-[#166534] dark:hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      {analyzingQuick ? 'Analyzing...' : 'Extract & Analyze'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setNeedsManualTranscript((prev) => !prev)}
                      className="text-xs text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F1EA] underline"
                    >
                      {needsManualTranscript
                        ? 'Hide manual transcript box'
                        : 'Or paste a transcript manually'}
                    </button>
                  </div>

                  {needsManualTranscript && (
                    <div className="space-y-3 pt-1">
                      <textarea
                        rows={6}
                        value={quickTranscript}
                        onChange={(e) => setQuickTranscript(e.target.value)}
                        placeholder="Paste video transcript text here..."
                        className="w-full rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-[#FBF9F5] dark:bg-[#141210] p-3 text-sm text-[#1C1917] dark:text-[#F5F1EA] placeholder:text-[#A8A29E] dark:placeholder:text-[#78716C] focus:border-[#14532D] dark:focus:border-[#4ADE80] focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="px-3 py-1.5 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#141210] text-[#44403C] dark:text-[#D6D0C4] rounded-md hover:bg-[#F7F4EE] dark:hover:bg-[#26221E] transition-colors cursor-pointer whitespace-nowrap">
                            Upload .txt / .srt file
                            <input
                              type="file"
                              accept=".txt,.srt,.vtt,.md"
                              className="sr-only"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const content = await file.text();
                                setQuickTranscript(content);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          <span className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                            {quickTranscript.trim()
                              ? `${quickTranscript.trim().split(/\s+/).length.toLocaleString()} words ready`
                              : 'Paste text or upload a transcript file'}
                          </span>
                        </div>
                        <button
                          type="submit"
                          disabled={analyzingQuick || !quickTranscript.trim()}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1C1917] text-white dark:bg-[#F5F1EA] dark:text-[#1C1917] rounded-md hover:bg-[#292524] dark:hover:bg-[#E7E2D8] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {analyzingQuick ? 'Analyzing Transcript...' : 'Analyze Pasted Transcript'}
                        </button>
                      </div>
                    </div>
                  )}
                </form>

                {showCriteria && (
                  <div className="pt-5 border-t border-[#E7E2D8] dark:border-[#2E2A25] grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                        Investor Jurisdiction Profile
                      </label>
                      <input
                        type="text"
                        value={settings.criteria.investorLocation}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            criteria: { ...prev.criteria, investorLocation: e.target.value },
                          }))
                        }
                        className="w-full rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-[#FBF9F5] dark:bg-[#141210] px-3 py-2 text-sm text-[#1C1917] dark:text-[#F5F1EA]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                        Custom Focus Prompt
                      </label>
                      <input
                        type="text"
                        value={settings.criteria.customFocus}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            criteria: { ...prev.criteria, customFocus: e.target.value },
                          }))
                        }
                        className="w-full rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-[#FBF9F5] dark:bg-[#141210] px-3 py-2 text-sm text-[#1C1917] dark:text-[#F5F1EA]"
                      />
                    </div>
                    <div className="md:col-span-2 flex flex-wrap gap-5 pt-1 text-xs text-[#292524] dark:text-[#D6D0C4]">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.criteria.prioritizeUcits}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              criteria: { ...prev.criteria, prioritizeUcits: e.target.checked },
                            }))
                          }
                        />
                        Prioritize Irish UCITS &amp; Moldova-accessible brokers
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.criteria.filterEuTaxWrappers}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              criteria: {
                                ...prev.criteria,
                                filterEuTaxWrappers: e.target.checked,
                              },
                            }))
                          }
                        />
                        Filter out EU/UK-only tax wrappers (ISA, PEA, Vorabpauschale)
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.criteria.flagSponsorBias}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              criteria: { ...prev.criteria, flagSponsorBias: e.target.checked },
                            }))
                          }
                        />
                        Flag sponsor bias &amp; clickbait
                      </label>
                    </div>
                  </div>
                )}
              </section>

              {/* Filter & Search Toolbar */}
              <section className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEAE0] dark:bg-[#221F1C] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setChannelFilter('all')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        channelFilter === 'all'
                          ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F1EA] shadow-xs'
                          : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F1EA]'
                      }`}
                    >
                      All Channels
                    </button>
                    {channels.map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setChannelFilter(ch.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          channelFilter === ch.id
                            ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F1EA] shadow-xs'
                            : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F1EA]'
                        }`}
                      >
                        {ch.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1 p-1 bg-[#EFEAE0] dark:bg-[#221F1C] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setSignalFilter('all')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          signalFilter === 'all'
                            ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F1EA] shadow-xs'
                            : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F1EA]'
                        }`}
                      >
                        All Signals
                      </button>
                      <button
                        type="button"
                        onClick={() => setSignalFilter('high')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          signalFilter === 'high'
                            ? 'bg-white dark:bg-[#141210] text-[#1C1917] dark:text-[#F5F1EA] shadow-xs'
                            : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F5F1EA]'
                        }`}
                      >
                        High Signal 7+
                      </button>
                    </div>

                    <div className="relative w-full sm:w-auto">
                      <Search className="w-3.5 h-3.5 text-[#78716C] dark:text-[#A8A29E] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search ticker or topic..."
                        className="w-full sm:w-auto rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#1C1917] pl-8 pr-3 py-1.5 text-xs text-[#1C1917] dark:text-[#F5F1EA] placeholder:text-[#A8A29E] dark:placeholder:text-[#78716C] focus:border-[#14532D] dark:focus:border-[#4ADE80] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {filteredArticles.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#D6D0C4] dark:border-[#3A342E] p-10 text-center text-sm text-[#78716C] dark:text-[#A8A29E]">
                    No articles match your current filter.
                  </p>
                ) : (
                  <div>
                    {filteredArticles.map((v, idx) => (
                      <ArticleDetail
                        key={v.id}
                        video={v}
                        indexLabel={`0${idx + 1}`}
                        onReanalyze={(item) => handleAnalyzeVideo(item)}
                        onDelete={(id) => {
                          setVideos((prev) => prev.filter((item) => item.id !== id));
                          fetch(`/api/videos?id=${encodeURIComponent(id)}`, {
                            method: 'DELETE',
                          }).catch(() => {});
                        }}
                        analyzingId={analyzingId}
                      />
                    ))}
                  </div>
                )}
              </section>
            </motion.div>
          )}

          {activeTab === 'channels' && (
            <motion.div
              key="channels"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              <ChannelManager
                channels={channels}
                videos={videos}
                onAddChannel={handleAddChannel}
                onToggleChannel={(id) => {
                  const target = channels.find((c) => c.id === id);
                  const nextActive = target ? !target.isActive : true;
                  setChannels((prev) =>
                    prev.map((c) => (c.id === id ? { ...c, isActive: nextActive } : c))
                  );
                  fetch('/api/channels', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id, isActive: nextActive }),
                  }).catch(() => {});
                }}
                onRemoveChannel={(id) => {
                  setChannels((prev) => prev.filter((c) => c.id !== id));
                  fetch(`/api/channels?id=${encodeURIComponent(id)}`, {
                    method: 'DELETE',
                  }).catch(() => {});
                }}
                onSyncChannels={handleSyncChannels}
                onAnalyzePendingVideo={handleAnalyzeVideo}
                onDismissPendingVideo={(id) => {
                  const target = videos.find((v) => v.id === id);
                  setVideos((prev) =>
                    prev.map((v) =>
                      v.id === id ? { ...v, status: 'DISMISSED', errorMessage: undefined } : v
                    )
                  );
                  if (target) {
                    setNotice({
                      type: 'info',
                      text: `Removed "${target.title}" from the uploads queue.`,
                    });
                  }
                  fetch('/api/videos', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id, status: 'DISMISSED' }),
                  }).catch(() => {});
                }}
                onClearPendingQueue={() => {
                  const pendingIds = videos
                    .filter((v) => v.status !== 'ANALYZED' && v.status !== 'DISMISSED')
                    .map((v) => v.id);
                  if (pendingIds.length === 0) return;
                  const idSet = new Set(pendingIds);
                  setVideos((prev) =>
                    prev.map((v) =>
                      idSet.has(v.id)
                        ? { ...v, status: 'DISMISSED', errorMessage: undefined }
                        : v
                    )
                  );
                  setNotice({
                    type: 'info',
                    text: `Cleared ${pendingIds.length} item${pendingIds.length === 1 ? '' : 's'} from the uploads queue.`,
                  });
                  fetch('/api/videos', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ids: pendingIds, status: 'DISMISSED' }),
                  }).catch(() => {});
                }}
                onRestoreDismissedVideo={(id) => {
                  const target = videos.find((v) => v.id === id);
                  setVideos((prev) =>
                    prev.map((v) =>
                      v.id === id ? { ...v, status: 'PENDING', errorMessage: undefined } : v
                    )
                  );
                  if (target) {
                    setNotice({
                      type: 'info',
                      text: `Restored "${target.title}" to the uploads queue.`,
                    });
                  }
                  fetch('/api/videos', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ id, status: 'PENDING' }),
                  }).catch(() => {});
                }}
                onRestoreAllDismissed={() => {
                  const dismissedIds = videos
                    .filter((v) => v.status === 'DISMISSED')
                    .map((v) => v.id);
                  if (dismissedIds.length === 0) return;
                  const idSet = new Set(dismissedIds);
                  setVideos((prev) =>
                    prev.map((v) =>
                      idSet.has(v.id)
                        ? { ...v, status: 'PENDING', errorMessage: undefined }
                        : v
                    )
                  );
                  setNotice({
                    type: 'info',
                    text: `Restored ${dismissedIds.length} dismissed upload${dismissedIds.length === 1 ? '' : 's'} to the queue.`,
                  });
                  fetch('/api/videos', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ids: dismissedIds, status: 'PENDING' }),
                  }).catch(() => {});
                }}
                onDeleteDismissedVideo={(id) => {
                  const target = videos.find((v) => v.id === id);
                  setVideos((prev) => prev.filter((v) => v.id !== id));
                  if (target) {
                    setNotice({
                      type: 'info',
                      text: `Deleted "${target.title}".`,
                    });
                  }
                  fetch(`/api/videos?id=${encodeURIComponent(id)}`, {
                    method: 'DELETE',
                  }).catch(() => {});
                }}
                syncing={syncing}
                analyzingId={analyzingId}
              />
            </motion.div>
          )}

          {activeTab === 'glossary' && (
            <motion.div
              key="glossary"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              <TickersGlossaryView videos={videos} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-[#E7E2D8] dark:border-[#2E2A25] mt-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#78716C] dark:text-[#A8A29E]">
          <span>
            EuroETF Dispatch · Educational research companion for Moldova-based ETF beginners
          </span>
          <span>
            Verify broker availability &amp; Moldovan SFS tax declarations independently
          </span>
        </div>
      </footer>
    </div>
  );
}
