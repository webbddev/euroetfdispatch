'use client';

import { useState } from 'react';
import { ArrowUpRight, Plus, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import type { Channel, VideoItem } from '@/lib/types';

interface ChannelManagerProps {
  channels: Channel[];
  videos: VideoItem[];
  onAddChannel: (input: string) => Promise<void>;
  onToggleChannel: (channelId: string) => void;
  onRemoveChannel: (channelId: string) => void;
  onSyncChannels: () => Promise<void>;
  onAnalyzePendingVideo: (video: VideoItem, manualTranscript?: string) => Promise<void>;
  onDismissPendingVideo: (videoId: string) => void;
  onClearPendingQueue?: () => void;
  onRestoreDismissedVideo: (videoId: string) => void;
  onRestoreAllDismissed?: () => void;
  onDeleteDismissedVideo: (videoId: string) => void;
  syncing: boolean;
  analyzingId: string | null;
}

export function ChannelManager({
  channels,
  videos,
  onAddChannel,
  onToggleChannel,
  onRemoveChannel,
  onSyncChannels,
  onAnalyzePendingVideo,
  onDismissPendingVideo,
  onClearPendingQueue,
  onRestoreDismissedVideo,
  onRestoreAllDismissed,
  onDeleteDismissedVideo,
  syncing,
  analyzingId,
}: ChannelManagerProps) {
  const [channelInput, setChannelInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualVideoId, setManualVideoId] = useState<string | null>(null);
  const [manualTranscript, setManualTranscript] = useState('');
  const [showDismissed, setShowDismissed] = useState(false);

  const pendingVideos = videos.filter(
    (v) => v.status !== 'ANALYZED' && v.status !== 'DISMISSED'
  );
  const dismissedVideos = videos.filter((v) => v.status === 'DISMISSED');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!channelInput.trim()) return;
    setAdding(true);
    setError(null);
    try {
      await onAddChannel(channelInput.trim());
      setChannelInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add channel.');
    } finally {
      setAdding(false);
    }
  }

  const activeChannelCount = channels.filter((c) => c.isActive).length;

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* 01 · Source Registry */}
      <section className="rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-white dark:bg-[#1C1917] p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E7E2D8] dark:border-[#2E2A25]">
          <div className="max-w-2xl space-y-2 min-w-0">
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#A8A29E] tabular-nums">
              01 · Source Registry · {activeChannelCount} Active of {channels.length} Tracked
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-medium tracking-tight text-[#1C1917] dark:text-[#F5F1EA] leading-[1.12] text-balance">
              Tracked YouTube Channels
            </h2>
            <p className="text-sm sm:text-[15px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
              Channels are monitored via YouTube&apos;s public Atom RSS feeds so new uploads are
              discovered without quota limits.
            </p>
          </div>
          <button
            type="button"
            onClick={onSyncChannels}
            disabled={syncing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#14532D] text-white rounded-md hover:bg-[#14532D]/90 dark:bg-[#166534] dark:hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Checking RSS Feeds...' : 'Check RSS Feeds Now'}
          </button>
        </div>

        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={channelInput}
            onChange={(e) => setChannelInput(e.target.value)}
            placeholder="Paste YouTube URL or @handle (e.g., https://www.youtube.com/@thetomcrosshill)"
            className="flex-1 rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-[#FBF9F5] dark:bg-[#141210] px-3.5 py-2.5 text-sm text-[#1C1917] dark:text-[#F5F1EA] placeholder:text-[#A8A29E] dark:placeholder:text-[#78716C] focus:border-[#14532D] dark:focus:border-[#4ADE80] focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding || !channelInput.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-white dark:bg-[#F5F1EA] dark:text-[#1C1917] rounded-md hover:bg-[#292524] dark:hover:bg-[#E7E2D8] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {adding ? 'Resolving...' : 'Add Channel'}
          </button>
        </form>

        {error && (
          <p className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] dark:border-[#7F1D1D] dark:bg-[#2A1215] px-4 py-2.5 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
            {error}
          </p>
        )}

        <div className="divide-y divide-[#E7E2D8] dark:divide-[#2E2A25] border-t border-[#E7E2D8] dark:border-[#2E2A25]">
          {channels.map((ch, idx) => {
            const count = videos.filter((v) => v.channelId === ch.id).length;
            const rowNum = String(idx + 1).padStart(2, '0');
            return (
              <div
                key={ch.id}
                className="py-5 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <span className="hidden sm:inline-block font-mono text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums pt-1 shrink-0">
                    {rowNum}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                      <span className="font-mono">{ch.handle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ch.isActive ? 'Active' : 'Paused'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{count} videos tracked</span>
                      {ch.lastSyncedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            Synced{' '}
                            {new Date(ch.lastSyncedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-lg font-medium text-[#1C1917] dark:text-[#F5F1EA]">
                        {ch.name}
                      </h3>
                      <a
                        href={ch.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#1E3A8A] dark:text-[#93C5FD] hover:underline shrink-0"
                        aria-label={`Open ${ch.name} on YouTube`}
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                    {ch.focusNote && (
                      <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">{ch.focusNote}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleChannel(ch.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      ch.isActive
                        ? 'border-[#14532D]/30 bg-[#F2F7F4] text-[#14532D] hover:bg-[#E5EFE9] dark:border-[#1E3A2A] dark:bg-[#132219] dark:text-[#4ADE80] dark:hover:bg-[#193022]'
                        : 'border-[#D6D0C4] bg-[#FBF9F5] text-[#57534E] hover:bg-[#F3EFE6] dark:border-[#3A342E] dark:bg-[#141210] dark:text-[#A8A29E] dark:hover:bg-[#26221E]'
                    }`}
                  >
                    {ch.isActive ? 'Tracking On' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveChannel(ch.id)}
                    aria-label={`Remove ${ch.name}`}
                    className="p-2 text-[#78716C] hover:text-[#9A3412] dark:text-[#A8A29E] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 02 · Ingestion Workbench */}
      <section className="rounded-lg border border-[#E7E2D8] dark:border-[#2E2A25] bg-[#F3EFE6]/70 dark:bg-[#181512] p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DFD8CA] dark:border-[#2E2A25]">
          <div className="max-w-2xl space-y-2 min-w-0">
            <p className="text-xs font-medium tracking-widest uppercase text-[#78716C] dark:text-[#A8A29E] tabular-nums">
              02 · Ingestion Workbench · {pendingVideos.length} Awaiting Analysis
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-medium tracking-tight text-[#1C1917] dark:text-[#F5F1EA] leading-[1.12] text-balance">
              Discovered Uploads Queue{' '}
              <span className="text-[#78716C] dark:text-[#A8A29E] font-normal tabular-nums">
                ({pendingVideos.length})
              </span>
            </h2>
            <p className="text-sm sm:text-[15px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
              Freshly synced uploads awaiting transcript extraction and Moldova ETF analysis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {dismissedVideos.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDismissed((prev) => !prev)}
                className="px-3.5 py-2 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#1C1917] text-[#57534E] dark:text-[#A8A29E] rounded-md hover:text-[#1C1917] dark:hover:text-[#F5F1EA] hover:bg-[#FBF9F5] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                {showDismissed
                  ? `Hide Dismissed (${dismissedVideos.length})`
                  : `Dismissed (${dismissedVideos.length})`}
              </button>
            )}
            {pendingVideos.length > 1 && onClearPendingQueue && (
              <button
                type="button"
                onClick={() => {
                  setManualVideoId(null);
                  setManualTranscript('');
                  onClearPendingQueue();
                }}
                className="px-3.5 py-2 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#1C1917] text-[#57534E] dark:text-[#A8A29E] rounded-md hover:text-[#9A3412] dark:hover:text-[#FCA5A5] hover:bg-[#FBF9F5] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear Queue
              </button>
            )}
          </div>
        </div>

        {pendingVideos.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#D6D0C4] dark:border-[#3A342E] bg-[#FBF9F5]/80 dark:bg-[#1C1917]/60 p-8 text-center text-sm text-[#78716C] dark:text-[#A8A29E] space-y-3">
            <p>
              No unanalyzed videos in queue. Click <strong>Check RSS Feeds Now</strong> above to
              fetch the latest uploads from your channels.
            </p>
            {dismissedVideos.length > 0 && !showDismissed && (
              <button
                type="button"
                onClick={() => setShowDismissed(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] dark:text-[#4ADE80] hover:underline cursor-pointer tabular-nums"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Review {dismissedVideos.length} dismissed upload
                {dismissedVideos.length === 1 ? '' : 's'}
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#DFD8CA] dark:divide-[#2E2A25]">
            {pendingVideos.map((v, idx) => {
              const isManualOpen = manualVideoId === v.id;
              const rowNum = String(idx + 1).padStart(2, '0');
              return (
                <div key={v.id} className="py-5 first:pt-1 last:pb-1 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <span className="hidden sm:inline-block font-mono text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums pt-1 shrink-0">
                        {rowNum}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                          {v.channelName} ·{' '}
                          {new Date(v.publishedAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          · {v.status === 'TRANSCRIPT_UNAVAILABLE' ? 'Needs Manual Transcript' : v.status}
                        </p>
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-serif text-lg font-medium text-[#1C1917] dark:text-[#F5F1EA] hover:underline inline-flex items-center gap-1"
                        >
                          {v.title}
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </a>
                        {v.errorMessage && (
                          <p className="text-xs text-[#9A3412] dark:text-[#FCA5A5] max-w-2xl">
                            {v.errorMessage}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAnalyzePendingVideo(v)}
                        disabled={analyzingId === v.id}
                        className="px-4 py-2 text-xs font-medium bg-[#14532D] text-white rounded-md hover:bg-[#14532D]/90 dark:bg-[#166534] dark:hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
                      >
                        {analyzingId === v.id ? 'Extracting...' : 'Extract & Analyze'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setManualVideoId(isManualOpen ? null : v.id);
                          setManualTranscript('');
                        }}
                        className="px-3.5 py-2 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#1C1917] text-[#44403C] dark:text-[#D6D0C4] rounded-md hover:bg-[#FBF9F5] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isManualOpen ? 'Cancel Paste' : 'Paste Transcript'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isManualOpen) {
                            setManualVideoId(null);
                            setManualTranscript('');
                          }
                          onDismissPendingVideo(v.id);
                        }}
                        disabled={analyzingId === v.id}
                        aria-label={`Remove ${v.title} from queue`}
                        title="Remove unwanted video from queue"
                        className="p-2 text-[#78716C] hover:text-[#9A3412] dark:text-[#A8A29E] dark:hover:text-[#FCA5A5] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isManualOpen && (
                    <div className="space-y-2 pt-2 sm:pl-8">
                      <textarea
                        rows={5}
                        value={manualTranscript}
                        onChange={(e) => setManualTranscript(e.target.value)}
                        placeholder="Paste the video transcript text here..."
                        className="w-full rounded-md border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#141210] p-3 text-xs text-[#1C1917] dark:text-[#F5F1EA] focus:border-[#14532D] dark:focus:border-[#4ADE80] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!manualTranscript.trim() || analyzingId === v.id}
                        onClick={async () => {
                          await onAnalyzePendingVideo(v, manualTranscript.trim());
                          setManualVideoId(null);
                          setManualTranscript('');
                        }}
                        className="px-4 py-2 text-xs font-medium bg-[#1C1917] text-white dark:bg-[#F5F1EA] dark:text-[#1C1917] rounded-md hover:bg-[#292524] dark:hover:bg-[#E7E2D8] transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {analyzingId === v.id ? 'Analyzing...' : 'Analyze Pasted Transcript'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {showDismissed && dismissedVideos.length > 0 && (
          <div className="pt-6 border-t border-[#DFD8CA] dark:border-[#2E2A25] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="font-serif text-xl font-medium text-[#1C1917] dark:text-[#F5F1EA] tabular-nums">
                  Dismissed Uploads ({dismissedVideos.length})
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  Previously removed from the queue. Restore any topic to analyze it later or delete
                  it permanently.
                </p>
              </div>
              {dismissedVideos.length > 1 && onRestoreAllDismissed && (
                <button
                  type="button"
                  onClick={() => {
                    onRestoreAllDismissed();
                    setShowDismissed(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#1C1917] text-[#1C1917] dark:text-[#F5F1EA] rounded-md hover:bg-[#FBF9F5] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore All
                </button>
              )}
            </div>

            <div className="divide-y divide-[#DFD8CA] dark:divide-[#2E2A25] border-t border-[#DFD8CA] dark:border-[#2E2A25]">
              {dismissedVideos.map((v) => (
                <div
                  key={v.id}
                  className="py-4 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-[#78716C] dark:text-[#A8A29E] tabular-nums">
                      {v.channelName} ·{' '}
                      {new Date(v.publishedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-serif text-base font-medium text-[#44403C] dark:text-[#D6D0C4] hover:underline inline-flex items-center gap-1"
                    >
                      {v.title}
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => onRestoreDismissedVideo(v.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border border-[#D6D0C4] dark:border-[#3A342E] bg-white dark:bg-[#1C1917] text-[#1C1917] dark:text-[#F5F1EA] rounded-md hover:bg-[#FBF9F5] dark:hover:bg-[#26221E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore to Queue
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDismissedVideo(v.id)}
                      aria-label={`Delete ${v.title} permanently`}
                      title="Delete permanently"
                      className="p-2 text-[#78716C] hover:text-[#9A3412] dark:text-[#A8A29E] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
