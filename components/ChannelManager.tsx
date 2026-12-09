'use client';

import { useState } from 'react';
import { ArrowUpRight, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { Channel, VideoItem } from '@/lib/types';

interface ChannelManagerProps {
  channels: Channel[];
  videos: VideoItem[];
  onAddChannel: (input: string) => Promise<void>;
  onToggleChannel: (channelId: string) => void;
  onRemoveChannel: (channelId: string) => void;
  onSyncChannels: () => Promise<void>;
  onAnalyzePendingVideo: (video: VideoItem, manualTranscript?: string) => Promise<void>;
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
  syncing,
  analyzingId,
}: ChannelManagerProps) {
  const [channelInput, setChannelInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualVideoId, setManualVideoId] = useState<string | null>(null);
  const [manualTranscript, setManualTranscript] = useState('');

  const pendingVideos = videos.filter((v) => v.status !== 'ANALYZED');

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

  return (
    <div className="space-y-12">
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E7E2D8]">
          <div className="max-w-xl space-y-1.5">
            <h2 className="font-serif text-2xl font-medium text-[#1C1917]">
              Tracked YouTube Channels
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Channels are monitored via YouTube&apos;s public Atom RSS feeds so new uploads are
              discovered without quota limits.
            </p>
          </div>
          <button
            type="button"
            onClick={onSyncChannels}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#14532D] text-white rounded-md hover:bg-[#14532D]/90 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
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
            className="flex-1 rounded-md border border-[#D6D0C4] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#14532D] focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding || !channelInput.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-medium bg-[#1C1917] text-white rounded-md hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {adding ? 'Resolving...' : 'Add Channel'}
          </button>
        </form>

        {error && (
          <p className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B]">
            {error}
          </p>
        )}

        <div className="divide-y divide-[#E7E2D8] border-t border-b border-[#E7E2D8]">
          {channels.map((ch) => {
            const count = videos.filter((v) => v.channelId === ch.id).length;
            return (
              <div
                key={ch.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] tabular-nums">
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
                    <h3 className="font-serif text-lg font-medium text-[#1C1917]">{ch.name}</h3>
                    <a
                      href={ch.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#1E3A8A] hover:underline"
                      aria-label={`Open ${ch.name} on YouTube`}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                  {ch.focusNote && <p className="text-xs text-[#57534E]">{ch.focusNote}</p>}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleChannel(ch.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      ch.isActive
                        ? 'border-[#14532D]/30 bg-[#F2F7F4] text-[#14532D] hover:bg-[#E5EFE9]'
                        : 'border-[#D6D0C4] bg-white text-[#57534E] hover:bg-[#F7F4EE]'
                    }`}
                  >
                    {ch.isActive ? 'Tracking On' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveChannel(ch.id)}
                    aria-label={`Remove ${ch.name}`}
                    className="p-2 text-[#78716C] hover:text-[#9A3412] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h3 className="font-serif text-xl font-medium text-[#1C1917]">
            Discovered Uploads Queue ({pendingVideos.length})
          </h3>
          <p className="text-sm text-[#57534E]">
            Freshly synced uploads awaiting transcript extraction and Moldova ETF analysis.
          </p>
        </div>

        {pendingVideos.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D6D0C4] p-8 text-center text-sm text-[#78716C]">
            No unanalyzed videos in queue. Click <strong>Check RSS Feeds Now</strong> to fetch the
            latest uploads from your channels.
          </div>
        ) : (
          <div className="divide-y divide-[#E7E2D8] border-t border-b border-[#E7E2D8]">
            {pendingVideos.map((v) => {
              const isManualOpen = manualVideoId === v.id;
              return (
                <div key={v.id} className="py-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-[#78716C] tabular-nums">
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
                        className="font-serif text-lg font-medium text-[#1C1917] hover:underline inline-flex items-center gap-1"
                      >
                        {v.title}
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </a>
                      {v.errorMessage && (
                        <p className="text-xs text-[#9A3412] max-w-2xl">{v.errorMessage}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAnalyzePendingVideo(v)}
                        disabled={analyzingId === v.id}
                        className="px-4 py-2 text-xs font-medium bg-[#14532D] text-white rounded-md hover:bg-[#14532D]/90 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                      >
                        {analyzingId === v.id ? 'Extracting...' : 'Extract & Analyze'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setManualVideoId(isManualOpen ? null : v.id);
                          setManualTranscript('');
                        }}
                        className="px-3.5 py-2 text-xs font-medium border border-[#D6D0C4] bg-white text-[#44403C] rounded-md hover:bg-[#F7F4EE] transition-colors whitespace-nowrap shrink-0"
                      >
                        {isManualOpen ? 'Cancel Paste' : 'Paste Transcript'}
                      </button>
                    </div>
                  </div>

                  {isManualOpen && (
                    <div className="space-y-2 pt-2">
                      <textarea
                        rows={5}
                        value={manualTranscript}
                        onChange={(e) => setManualTranscript(e.target.value)}
                        placeholder="Paste the video transcript text here..."
                        className="w-full rounded-md border border-[#D6D0C4] bg-white p-3 text-xs text-[#1C1917] focus:border-[#14532D] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!manualTranscript.trim() || analyzingId === v.id}
                        onClick={async () => {
                          await onAnalyzePendingVideo(v, manualTranscript.trim());
                          setManualVideoId(null);
                          setManualTranscript('');
                        }}
                        className="px-4 py-2 text-xs font-medium bg-[#1C1917] text-white rounded-md hover:bg-[#292524] transition-colors disabled:opacity-50"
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
      </section>
    </div>
  );
}
