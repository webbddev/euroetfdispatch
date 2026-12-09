import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, isNeonConfigured } from '@/db';
import { ensureNeonInitialized } from '@/db/init';
import { videos } from '@/db/schema';
import {
  extractYouTubeVideoId,
  fetchVideoMetadataAndTranscript,
  fetchYouTubeOEmbed,
} from '@/lib/youtube';
import { analyzeVideoTranscriptWithGemini } from '@/lib/gemini';
import type { AnalysisCriteria, VideoAnalysis } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      existingVideoId?: string;
      videoUrlOrId?: string;
      channelId?: string;
      channelName?: string;
      channelHandle?: string;
      videoTitle?: string;
      videoUrl?: string;
      publishedAt?: string;
      manualTranscript?: string;
      criteria?: AnalysisCriteria;
    };

    const neonReady = isNeonConfigured();
    if (neonReady) {
      await ensureNeonInitialized();
    }

    const videoId = body.videoUrlOrId
      ? extractYouTubeVideoId(body.videoUrlOrId)
      : null;

    const oembed = videoId ? await fetchYouTubeOEmbed(videoId) : {};
    const handleFromOEmbed = oembed.channelUrl?.includes('@')
      ? '@' + oembed.channelUrl.split('@')[1].split('/')[0].split('?')[0]
      : undefined;

    let transcript = body.manualTranscript?.trim() || '';
    let resolvedTitle = body.videoTitle?.trim() || oembed.title || '';
    let resolvedChannel = body.channelName?.trim() || oembed.channelName || '';
    const resolvedHandle = body.channelHandle?.trim() || handleFromOEmbed || '@youtube';

    const criteria: AnalysisCriteria = body.criteria ?? {
      investorLocation: 'Moldova',
      experienceLevel: 'Beginner',
      prioritizeUcits: true,
      filterEuTaxWrappers: true,
      flagSponsorBias: true,
      includeBeginnerGlossary: true,
      customFocus: '',
    };

    let analysis: VideoAnalysis | null = null;

    if (transcript) {
      analysis = await analyzeVideoTranscriptWithGemini({
        channelName: resolvedChannel || 'European ETF Creator',
        videoTitle: resolvedTitle || (videoId ? `YouTube Video (${videoId})` : 'Manual Transcript'),
        transcript,
        criteria,
      });
    } else {
      if (!videoId) {
        return NextResponse.json(
          { error: 'Please provide a valid YouTube video URL/ID or paste a transcript.' },
          { status: 400 }
        );
      }

      try {
        const fetched = await fetchVideoMetadataAndTranscript(videoId);
        transcript = fetched.transcript;
        if (!resolvedTitle && fetched.title) resolvedTitle = fetched.title;
        if (!resolvedChannel && fetched.channelName) resolvedChannel = fetched.channelName;

        analysis = await analyzeVideoTranscriptWithGemini({
          channelName: resolvedChannel || 'European ETF Creator',
          videoTitle: resolvedTitle || `YouTube Video (${videoId})`,
          transcript,
          criteria,
        });
      } catch {
        const label = resolvedTitle ? `"${resolvedTitle}"` : 'this video';
        const errorMsg = `YouTube restricted automated caption extraction from this cloud server for ${label}. Paste or upload the transcript below, then click Analyze Pasted Transcript.`;

        if (neonReady && body.existingVideoId) {
          const db = getDb();
          await db
            .update(videos)
            .set({
              title: resolvedTitle || body.videoTitle || `YouTube Video (${videoId})`,
              channelName: resolvedChannel || body.channelName || 'European ETF Creator',
              status: 'TRANSCRIPT_UNAVAILABLE',
              errorMessage: errorMsg,
            })
            .where(eq(videos.id, body.existingVideoId));
        }

        return NextResponse.json(
          {
            transcriptUnavailable: true,
            videoId,
            title: resolvedTitle,
            channelName: resolvedChannel,
            error: errorMsg,
          },
          { status: 422 }
        );
      }
    }

    const finalChannelName = resolvedChannel || 'European ETF Creator';
    const finalTitle =
      resolvedTitle || (videoId ? `YouTube Video (${videoId})` : 'Manual Transcript');

    const ytId = videoId ?? `manual-${Date.now()}`;
    const recordId = body.existingVideoId || `yt-${ytId}`;
    const finalUrl =
      body.videoUrl ||
      (videoId ? `https://www.youtube.com/watch?v=${videoId}` : 'https://www.youtube.com');

    if (neonReady) {
      const db = getDb();
      if (body.existingVideoId) {
        await db
          .update(videos)
          .set({
            title: finalTitle,
            channelName: finalChannelName,
            channelHandle: resolvedHandle,
            transcript,
            analysis,
            status: 'ANALYZED',
            errorMessage: null,
            isSample: false,
          })
          .where(eq(videos.id, body.existingVideoId));
      } else {
        await db
          .insert(videos)
          .values({
            id: recordId,
            youtubeId: ytId,
            channelId: body.channelId || 'manual-entry',
            channelName: finalChannelName,
            channelHandle: resolvedHandle,
            title: finalTitle,
            url: finalUrl,
            publishedAt: body.publishedAt || new Date().toISOString(),
            isShort: false,
            status: 'ANALYZED',
            transcript,
            errorMessage: null,
            isSample: false,
            analysis,
          })
          .onConflictDoUpdate({
            target: videos.youtubeId,
            set: {
              title: finalTitle,
              channelName: finalChannelName,
              channelHandle: resolvedHandle,
              transcript,
              analysis,
              status: 'ANALYZED',
              errorMessage: null,
              isSample: false,
            },
          });
      }
    }

    return NextResponse.json({
      id: recordId,
      youtubeId: ytId,
      title: finalTitle,
      channelName: finalChannelName,
      channelHandle: resolvedHandle,
      transcript,
      analysis,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Video analysis failed.' },
      { status: 500 }
    );
  }
}
