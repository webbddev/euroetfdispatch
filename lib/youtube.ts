import { XMLParser } from 'fast-xml-parser';
import { YoutubeTranscript } from 'youtube-transcript';

export interface ResolvedChannel {
  youtubeId: string;
  name: string;
  handle: string;
  url: string;
}

export interface RssVideoEntry {
  youtubeId: string;
  title: string;
  url: string;
  isShort: boolean;
  publishedAt: string;
}

export interface YouTubeOEmbedInfo {
  title?: string;
  channelName?: string;
  channelUrl?: string;
}

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const vParam = url.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

    const parts = url.pathname.split('/').filter(Boolean);
    const markerIdx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live');
    if (markerIdx !== -1 && parts[markerIdx + 1]) {
      const candidate = parts[markerIdx + 1];
      return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }
  } catch {
    return null;
  }

  return null;
}

export async function fetchYouTubeOEmbed(videoId: string): Promise<YouTubeOEmbedInfo> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`
    )}&format=json`;
    const res = await fetch(oembedUrl, { cache: 'no-store' });
    if (!res.ok) return {};
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
      author_url?: string;
    };
    return {
      title: data.title ? decodeHtmlEntities(data.title) : undefined,
      channelName: data.author_name ? decodeHtmlEntities(data.author_name) : undefined,
      channelUrl: data.author_url,
    };
  } catch {
    return {};
  }
}

export async function resolveChannelFromInput(urlOrHandle: string): Promise<ResolvedChannel> {
  const cleaned = urlOrHandle.trim();
  if (!cleaned) {
    throw new Error('Please provide a YouTube channel URL or @handle.');
  }

  const ucDirectMatch =
    cleaned.match(/^(UC[a-zA-Z0-9_-]{22})$/) ??
    cleaned.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);

  const targetUrl = ucDirectMatch
    ? `https://www.youtube.com/channel/${ucDirectMatch[1]}`
    : cleaned.includes('@')
      ? `https://www.youtube.com/@${cleaned.split('@')[1].split('/')[0].split('?')[0]}`
      : cleaned.startsWith('http')
        ? cleaned
        : `https://www.youtube.com/@${cleaned}`;

  const res = await fetch(targetUrl, {
    headers: {
      'User-Agent': BROWSER_UA,
      'Accept-Language': 'en-US,en;q=0.9',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`YouTube returned HTTP ${res.status} for ${targetUrl}`);
  }

  const html = await res.text();
  const idMatch =
    ucDirectMatch ??
    html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/) ??
    html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/) ??
    html.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);

  if (!idMatch) {
    throw new Error(`Could not locate the YouTube channel ID for "${urlOrHandle}".`);
  }

  const titleMatch =
    html.match(/<meta property="og:title" content="([^"]+)"/) ??
    html.match(/<title>([^<]+)<\/title>/);

  const handleMatch =
    html.match(/"vanityChannelUrl":"https?:\/\/www\.youtube\.com\/(@[^"]+)"/) ??
    targetUrl.match(/(@[a-zA-Z0-9_.-]+)/);

  const rawTitle = titleMatch?.[1]?.replace(/\s*-\s*YouTube$/, '').trim();
  const handle = handleMatch?.[1] ?? `@${idMatch[1].slice(0, 10)}`;

  return {
    youtubeId: idMatch[1],
    name: decodeHtmlEntities(rawTitle || handle),
    handle,
    url: handle.startsWith('@')
      ? `https://www.youtube.com/${handle}`
      : `https://www.youtube.com/channel/${idMatch[1]}`,
  };
}

export async function fetchChannelRss(channelYoutubeId: string): Promise<{
  channelTitle?: string;
  videos: RssVideoEntry[];
}> {
  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelYoutubeId)}`;
  const res = await fetch(rssUrl, {
    headers: { 'User-Agent': BROWSER_UA },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`RSS feed unavailable (HTTP ${res.status}) for channel ${channelYoutubeId}`);
  }

  const xml = await res.text();
  const parser = new XMLParser({ ignoreAttributes: false });
  const parsed = parser.parse(xml);

  const channelTitle = parsed?.feed?.title ? String(parsed.feed.title) : undefined;
  const rawEntries = parsed?.feed?.entry;
  const entries = rawEntries ? (Array.isArray(rawEntries) ? rawEntries : [rawEntries]) : [];

  const videos: RssVideoEntry[] = entries.map((entry: Record<string, unknown>) => {
    const videoId = String(entry['yt:videoId'] ?? '');
    const linkRaw = entry['link'];
    let href = `https://www.youtube.com/watch?v=${videoId}`;

    if (Array.isArray(linkRaw) && linkRaw[0] && typeof linkRaw[0] === 'object') {
      const candidate = (linkRaw[0] as Record<string, unknown>)['@_href'];
      if (candidate) href = String(candidate);
    } else if (linkRaw && typeof linkRaw === 'object') {
      const candidate = (linkRaw as Record<string, unknown>)['@_href'];
      if (candidate) href = String(candidate);
    }

    return {
      youtubeId: videoId,
      title: decodeHtmlEntities(String(entry['title'] ?? 'Untitled Video')),
      url: href,
      isShort: href.includes('/shorts/'),
      publishedAt: String(entry['published'] ?? new Date().toISOString()),
    };
  });

  return { channelTitle, videos };
}

export async function fetchVideoMetadataAndTranscript(videoId: string): Promise<{
  title?: string;
  channelName?: string;
  transcript: string;
}> {
  const oembed = await fetchYouTubeOEmbed(videoId);

  // Attempt 1: youtube-transcript package
  try {
    const segments = await YoutubeTranscript.fetchTranscript(videoId);
    if (segments && segments.length > 0) {
      const joined = decodeHtmlEntities(segments.map((s) => s.text).join(' '));
      if (joined.length > 30) {
        return {
          title: oembed.title,
          channelName: oembed.channelName,
          transcript: joined,
        };
      }
    }
  } catch {
    // Fall through to watch-page caption track inspection
  }

  // Attempt 2: Parse watch page player response captionTracks directly
  const watchRes = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
    headers: {
      'User-Agent': BROWSER_UA,
      'Accept-Language': 'en-US,en;q=0.9',
    },
    cache: 'no-store',
  });

  if (!watchRes.ok) {
    throw new Error(`Could not open YouTube video page (HTTP ${watchRes.status}).`);
  }

  const html = await watchRes.text();
  const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
  const authorMatch = html.match(/"author":"([^"]+)"/);
  const pageTitle = oembed.title || (titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : undefined);
  const channelName =
    oembed.channelName || (authorMatch?.[1] ? decodeHtmlEntities(authorMatch[1]) : undefined);

  const captionsMatch = html.match(/"captionTracks":(\[.*?\])/);
  if (!captionsMatch) {
    throw new Error(
      'Captions were not returned by YouTube for this video (either captions are disabled/pending or YouTube blocked automated cloud IP caption access).'
    );
  }

  const tracks = JSON.parse(captionsMatch[1]) as Array<{
    baseUrl?: string;
    languageCode?: string;
    kind?: string;
  }>;

  const preferredTrack =
    tracks.find((t) => t.languageCode?.startsWith('en') && t.kind !== 'asr') ??
    tracks.find((t) => t.languageCode?.startsWith('en')) ??
    tracks[0];

  if (!preferredTrack?.baseUrl) {
    throw new Error('No playable caption track found for this video.');
  }

  const trackRes = await fetch(preferredTrack.baseUrl, {
    headers: { 'User-Agent': BROWSER_UA },
    cache: 'no-store',
  });

  if (!trackRes.ok) {
    throw new Error(`Caption XML download failed (HTTP ${trackRes.status}).`);
  }

  const trackXml = await trackRes.text();
  const parser = new XMLParser({ ignoreAttributes: false });
  const parsedXml = parser.parse(trackXml);
  const textNodes = parsedXml?.transcript?.text;
  const items = textNodes ? (Array.isArray(textNodes) ? textNodes : [textNodes]) : [];

  const textParts = items
    .map((item: unknown) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object' && '#text' in item) {
        return String((item as Record<string, unknown>)['#text'] ?? '');
      }
      return '';
    })
    .filter(Boolean);

  const transcript = decodeHtmlEntities(textParts.join(' '));
  if (!transcript || transcript.length < 25) {
    throw new Error('Transcript returned empty from YouTube.');
  }

  return { title: pageTitle, channelName, transcript };
}

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
