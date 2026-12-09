import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, isNeonConfigured } from '@/db';
import { ensureNeonInitialized } from '@/db/init';
import { channels, videos } from '@/db/schema';
import { fetchChannelRss, resolveChannelFromInput } from '@/lib/youtube';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      input?: string;
      ignoreShorts?: boolean;
    };
    if (!body.input?.trim()) {
      return NextResponse.json(
        { error: 'Please enter a YouTube @handle or channel URL.' },
        { status: 400 }
      );
    }

    const resolved = await resolveChannelFromInput(body.input);
    const rss = await fetchChannelRss(resolved.youtubeId);
    const channelName = rss.channelTitle || resolved.name;
    const now = new Date().toISOString();
    const channelId = `ch-${resolved.youtubeId}`;

    const recentFiltered = rss.videos
      .filter((rv) => !(body.ignoreShorts && rv.isShort))
      .slice(0, 5);

    if (isNeonConfigured()) {
      await ensureNeonInitialized();
      const db = getDb();

      await db
        .insert(channels)
        .values({
          id: channelId,
          handle: resolved.handle,
          youtubeId: resolved.youtubeId,
          name: channelName,
          url: resolved.url,
          focusNote: 'Added via YouTube RSS channel resolver.',
          isActive: true,
          lastSyncedAt: now,
        })
        .onConflictDoNothing();

      for (const rv of recentFiltered) {
        await db
          .insert(videos)
          .values({
            id: `yt-${rv.youtubeId}`,
            youtubeId: rv.youtubeId,
            channelId,
            channelName,
            channelHandle: resolved.handle,
            title: rv.title,
            url: rv.url,
            publishedAt: rv.publishedAt,
            isShort: rv.isShort,
            status: 'PENDING',
            isSample: false,
          })
          .onConflictDoNothing();
      }
    }

    return NextResponse.json({
      channel: {
        id: channelId,
        handle: resolved.handle,
        youtubeId: resolved.youtubeId,
        name: channelName,
        url: resolved.url,
        focusNote: 'Added via YouTube RSS channel resolver.',
        isActive: true,
        lastSyncedAt: now,
      },
      recentVideos: recentFiltered,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to add channel.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id?: string; isActive?: boolean };
    if (!body.id || typeof body.isActive !== 'boolean') {
      return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
    }

    if (isNeonConfigured()) {
      await ensureNeonInitialized();
      const db = getDb();
      await db
        .update(channels)
        .set({ isActive: body.isActive })
        .where(eq(channels.id, body.id));
    }

    return NextResponse.json({ updated: true });
  } catch (err) {
    console.error('Channel update failed:', err);
    return NextResponse.json({ error: 'Unable to update channel.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Channel id required.' }, { status: 400 });
    }

    if (isNeonConfigured()) {
      await ensureNeonInitialized();
      const db = getDb();
      await db.delete(channels).where(eq(channels.id, id));
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('Channel delete failed:', err);
    return NextResponse.json({ error: 'Unable to delete channel.' }, { status: 500 });
  }
}
