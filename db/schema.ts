import {
  boolean,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type { DigestSettings, VideoAnalysis } from '@/lib/types';

export const channels = pgTable('channels', {
  id: text('id').primaryKey(),
  handle: text('handle').notNull().unique(),
  youtubeId: text('youtube_id').notNull().default(''),
  name: text('name').notNull(),
  url: text('url').notNull(),
  focusNote: text('focus_note').notNull().default(''),
  isActive: boolean('is_active').notNull().default(true),
  lastSyncedAt: text('last_synced_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const videos = pgTable('videos', {
  id: text('id').primaryKey(),
  youtubeId: text('youtube_id').notNull().unique(),
  channelId: text('channel_id').notNull(),
  channelName: text('channel_name').notNull(),
  channelHandle: text('channel_handle').notNull(),
  title: text('title').notNull(),
  url: text('url').notNull(),
  publishedAt: text('published_at').notNull(),
  isShort: boolean('is_short').notNull().default(false),
  status: text('status').notNull().default('PENDING'),
  transcript: text('transcript'),
  errorMessage: text('error_message'),
  isSample: boolean('is_sample').notNull().default(false),
  analysis: jsonb('analysis').$type<VideoAnalysis>(),
  digestId: text('digest_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const digests = pgTable('digests', {
  id: text('id').primaryKey(),
  createdAt: text('created_at').notNull(),
  weekLabel: text('week_label').notNull(),
  subject: text('subject').notNull(),
  editorialIntro: text('editorial_intro').notNull(),
  keyThemes: jsonb('key_themes').$type<string[]>().notNull(),
  priorityVideoId: text('priority_video_id').notNull(),
  videoIds: jsonb('video_ids').$type<string[]>().notNull(),
  htmlContent: text('html_content').notNull(),
  sentViaEmail: boolean('sent_via_email').notNull().default(false),
  recipientEmail: text('recipient_email'),
});

export const appSettings = pgTable('app_settings', {
  id: text('id').primaryKey(),
  settings: jsonb('settings').$type<DigestSettings>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
