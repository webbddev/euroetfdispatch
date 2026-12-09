import { NextRequest, NextResponse } from 'next/server';
import { fetchChannelRss, resolveChannelFromInput } from '@/lib/youtube';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { input?: string };
    if (!body.input?.trim()) {
      return NextResponse.json({ error: 'Please enter a YouTube @handle or channel URL.' }, { status: 400 });
    }

    const channel = await resolveChannelFromInput(body.input);
    const rss = await fetchChannelRss(channel.youtubeId);

    return NextResponse.json({
      channel: {
        ...channel,
        name: rss.channelTitle || channel.name,
      },
      recentVideos: rss.videos.slice(0, 10),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to resolve YouTube channel.' },
      { status: 500 }
    );
  }
}
