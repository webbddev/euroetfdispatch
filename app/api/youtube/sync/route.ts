import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, isNeonConfigured } from '@/db';
import { ensureNeonInitialized } from '@/db/init';
import { channels, videos } from '@/db/schema';
import { fetchChannelRss, resolveChannelFromInput } from '@/lib/youtube';
import type { Channel } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      channels?: Channel[];
      ignoreShorts?: boolean;
    };

    const neonReady = isNeonConfigured();
    if (neonReady) {
      await ensureNeonInitialized();
    }

    const inputChannels = body.channels ?? [];
    if (inputChannels.length === 0) {
      return NextResponse.json({ error: 'No active channels provided.' }, { status: 400 });
    }

    const updatedChannels: Channel[] = [];
    const discoveredVideos: Array<{
      youtubeId: string;
      channelId: string;
      channelName: string;
      channelHandle: string;
      title: string;
      url: string;
      publishedAt: string;
      isShort: boolean;
    }> = [];
    const errors: Array<{ channelName: string; message: string }> = [];

    for (const ch of inputChannels) {
      if (!ch.isActive) {
        updatedChannels.push(ch);
        continue;
      }

      try {
        let youtubeId = ch.youtubeId;
        let name = ch.name;
        let handle = ch.handle;
        let url = ch.url;

        if (!youtubeId || !youtubeId.startsWith('UC')) {
          const resolved = await resolveChannelFromInput(ch.url || ch.handle);
          youtubeId = resolved.youtubeId;
          name = resolved.name;
          handle = resolved.handle;
          url = resolved.url;
        }

        const rss = await fetchChannelRss(youtubeId);
        const now = new Date().toISOString();
        const finalName = rss.channelTitle || name;

        updatedChannels.push({
          ...ch,
          youtubeId,
          name: finalName,
          handle,
          url,
          lastSyncedAt: now,
        });

        if (neonReady) {
          const db = getDb();
          await db
            .update(channels)
            .set({
              youtubeId,
              name: finalName,
              handle,
              url,
              lastSyncedAt: now,
            })
            .where(eq(channels.id, ch.id));
        }

        for (const rv of rss.videos.slice(0, 6)) {
          if (body.ignoreShorts && rv.isShort) continue;

          if (neonReady) {
            const db = getDb();
            await db
              .insert(videos)
              .values({
                id: `yt-${rv.youtubeId}`,
                youtubeId: rv.youtubeId,
                channelId: ch.id,
                channelName: finalName,
                channelHandle: handle,
                title: rv.title,
                url: rv.url,
                publishedAt: rv.publishedAt,
                isShort: rv.isShort,
                status: 'PENDING',
                isSample: false,
              })
              .onConflictDoNothing();
          }

          discoveredVideos.push({
            youtubeId: rv.youtubeId,
            channelId: ch.id,
            channelName: finalName,
            channelHandle: handle,
            title: rv.title,
            url: rv.url,
            publishedAt: rv.publishedAt,
            isShort: rv.isShort,
          });
        }
      } catch (err) {
        updatedChannels.push(ch);
        errors.push({
          channelName: ch.name,
          message: err instanceof Error ? err.message : 'Sync failed',
        });
      }
    }

    return NextResponse.json({
      updatedChannels,
      discoveredVideos,
      errors,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Channel sync failed.' },
      { status: 500 }
    );
  }
}
