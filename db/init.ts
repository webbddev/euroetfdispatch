import { count } from 'drizzle-orm';
import { getDb, getNeonSql, isNeonConfigured } from './index';
import { appSettings, channels, digests, videos } from './schema';
import {
  DEFAULT_SETTINGS,
  INITIAL_CHANNELS,
  STARTER_DIGEST,
  STARTER_VIDEOS,
} from '@/lib/seed-data';

let initPromise: Promise<void> | null = null;
let initializedUrl: string | null = null;

export async function ensureNeonInitialized(): Promise<boolean> {
  if (!isNeonConfigured()) return false;

  const currentUrl = process.env.DATABASE_URL?.trim() ?? '';
  if (initPromise && initializedUrl === currentUrl) {
    await initPromise;
    return true;
  }

  initializedUrl = currentUrl;
  initPromise = (async () => {
    const sql = getNeonSql();

    await sql`
      CREATE TABLE IF NOT EXISTS channels (
        id TEXT PRIMARY KEY,
        handle TEXT NOT NULL UNIQUE,
        youtube_id TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        focus_note TEXT NOT NULL DEFAULT '',
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        last_synced_at TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS videos (
        id TEXT PRIMARY KEY,
        youtube_id TEXT NOT NULL UNIQUE,
        channel_id TEXT NOT NULL,
        channel_name TEXT NOT NULL,
        channel_handle TEXT NOT NULL,
        title TEXT NOT NULL,
        url TEXT NOT NULL,
        published_at TEXT NOT NULL,
        is_short BOOLEAN NOT NULL DEFAULT FALSE,
        status TEXT NOT NULL DEFAULT 'PENDING',
        transcript TEXT,
        error_message TEXT,
        is_sample BOOLEAN NOT NULL DEFAULT FALSE,
        analysis JSONB,
        digest_id TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS digests (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        week_label TEXT NOT NULL,
        subject TEXT NOT NULL,
        editorial_intro TEXT NOT NULL,
        key_themes JSONB NOT NULL,
        priority_video_id TEXT NOT NULL,
        video_ids JSONB NOT NULL,
        html_content TEXT NOT NULL,
        sent_via_email BOOLEAN NOT NULL DEFAULT FALSE,
        recipient_email TEXT
      );
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS app_settings (
        id TEXT PRIMARY KEY,
        settings JSONB NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `;

    const db = getDb();
    const [{ value: channelCount }] = await db.select({ value: count() }).from(channels);
    const [{ value: videoCount }] = await db.select({ value: count() }).from(videos);

    if (Number(channelCount) === 0) {
      for (const ch of INITIAL_CHANNELS) {
        await db
          .insert(channels)
          .values({
            id: ch.id,
            handle: ch.handle,
            youtubeId: ch.youtubeId,
            name: ch.name,
            url: ch.url,
            focusNote: ch.focusNote,
            isActive: ch.isActive,
            lastSyncedAt: ch.lastSyncedAt ?? null,
          })
          .onConflictDoNothing();
      }
    }

    if (Number(videoCount) === 0) {
      for (const v of STARTER_VIDEOS) {
        await db
          .insert(videos)
          .values({
            id: v.id,
            youtubeId: v.youtubeId,
            channelId: v.channelId,
            channelName: v.channelName,
            channelHandle: v.channelHandle,
            title: v.title,
            url: v.url,
            publishedAt: v.publishedAt,
            isShort: v.isShort,
            status: v.status,
            transcript: v.transcript ?? null,
            errorMessage: v.errorMessage ?? null,
            isSample: Boolean(v.isSample),
            analysis: v.analysis ?? null,
            digestId: v.digestId ?? null,
          })
          .onConflictDoNothing();
      }

      await db
        .insert(digests)
        .values({
          id: STARTER_DIGEST.id,
          createdAt: STARTER_DIGEST.createdAt,
          weekLabel: STARTER_DIGEST.weekLabel,
          subject: STARTER_DIGEST.subject,
          editorialIntro: STARTER_DIGEST.editorialIntro,
          keyThemes: STARTER_DIGEST.keyThemes,
          priorityVideoId: STARTER_DIGEST.priorityVideoId,
          videoIds: STARTER_DIGEST.videoIds,
          htmlContent: STARTER_DIGEST.htmlContent,
          sentViaEmail: STARTER_DIGEST.sentViaEmail,
          recipientEmail: STARTER_DIGEST.recipientEmail ?? null,
        })
        .onConflictDoNothing();
    }

    await db
      .insert(appSettings)
      .values({
        id: 'default',
        settings: DEFAULT_SETTINGS,
      })
      .onConflictDoNothing();
  })();

  try {
    await initPromise;
    return true;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}
