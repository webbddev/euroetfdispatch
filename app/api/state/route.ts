import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getDb, isNeonConfigured } from '@/db';
import { ensureNeonInitialized } from '@/db/init';
import { appSettings, channels, digests, videos } from '@/db/schema';
import { DEFAULT_SETTINGS } from '@/lib/seed-data';
import type { Channel, VideoItem, VideoStatus, WeeklyDigest } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isNeonConfigured()) {
    return NextResponse.json({ persistence: 'local' });
  }

  try {
    await ensureNeonInitialized();
    const db = getDb();

    const [channelRows, videoRows, digestRows, settingsRows] = await Promise.all([
      db.select().from(channels).orderBy(desc(channels.createdAt)),
      db.select().from(videos),
      db.select().from(digests),
      db.select().from(appSettings).where(eq(appSettings.id, 'default')),
    ]);

    const mappedChannels: Channel[] = channelRows.map((c) => ({
      id: c.id,
      handle: c.handle,
      youtubeId: c.youtubeId,
      name: c.name,
      url: c.url,
      focusNote: c.focusNote,
      isActive: c.isActive,
      lastSyncedAt: c.lastSyncedAt ?? undefined,
    }));

    const mappedVideos: VideoItem[] = videoRows
      .map((v) => ({
        id: v.id,
        youtubeId: v.youtubeId,
        channelId: v.channelId,
        channelName: v.channelName,
        channelHandle: v.channelHandle,
        title: v.title,
        url: v.url,
        publishedAt: v.publishedAt,
        isShort: v.isShort,
        status: v.status as VideoStatus,
        transcript: v.transcript ?? undefined,
        errorMessage: v.errorMessage ?? undefined,
        isSample: v.isSample,
        analysis: v.analysis ?? undefined,
        digestId: v.digestId ?? undefined,
      }))
      .sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );

    const mappedDigests: WeeklyDigest[] = digestRows
      .map((d) => ({
        id: d.id,
        createdAt: d.createdAt,
        weekLabel: d.weekLabel,
        subject: d.subject,
        editorialIntro: d.editorialIntro,
        keyThemes: d.keyThemes,
        priorityVideoId: d.priorityVideoId,
        videoIds: d.videoIds,
        htmlContent: d.htmlContent,
        sentViaEmail: d.sentViaEmail,
        recipientEmail: d.recipientEmail ?? undefined,
      }))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    return NextResponse.json({
      persistence: 'neondb',
      channels: mappedChannels,
      videos: mappedVideos,
      digests: mappedDigests,
      settings: settingsRows[0]?.settings ?? DEFAULT_SETTINGS,
    });
  } catch (err) {
    console.error('Failed to load state from NeonDB:', err);
    return NextResponse.json(
      {
        persistence: 'local',
        error: 'Unable to reach NeonDB. Verify DATABASE_URL in Secrets.',
      },
      { status: 500 }
    );
  }
}
