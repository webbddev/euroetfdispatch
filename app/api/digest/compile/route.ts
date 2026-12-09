import { NextRequest, NextResponse } from 'next/server';
import { inArray } from 'drizzle-orm';
import { Resend } from 'resend';
import { getDb, isNeonConfigured } from '@/db';
import { ensureNeonInitialized } from '@/db/init';
import { digests, videos } from '@/db/schema';
import { compileWeeklyDigestWithGemini } from '@/lib/gemini';
import { buildDigestHtmlEmail } from '@/lib/email-template';
import type { VideoItem, WeeklyDigest } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      videos?: VideoItem[];
      recipientEmail?: string;
      senderEmail?: string;
      sendEmail?: boolean;
    };

    const analyzed = (body.videos ?? []).filter((v) => Boolean(v.analysis));
    if (analyzed.length === 0) {
      return NextResponse.json(
        { error: 'Analyze at least one video before compiling a weekly digest.' },
        { status: 400 }
      );
    }

    const sorted = [...analyzed].sort(
      (a, b) => (b.analysis?.signalScore ?? 0) - (a.analysis?.signalScore ?? 0)
    );

    const synthesis = await compileWeeklyDigestWithGemini(sorted);
    const weekLabel = new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const htmlContent = buildDigestHtmlEmail({
      weekLabel,
      subject: synthesis.subject,
      editorialIntro: synthesis.editorialIntro,
      keyThemes: synthesis.keyThemes,
      videos: sorted,
    });

    let sentViaEmail = false;
    let emailNotice = 'HTML newsletter compiled and ready for preview, copy, or download.';

    if (body.sendEmail) {
      const resendKey = process.env.RESEND_API_KEY;
      const recipient = body.recipientEmail?.trim();
      const customSender = body.senderEmail?.trim();
      const fromAddress = customSender
        ? customSender.includes('<')
          ? customSender
          : `EuroETF Dispatch <${customSender}>`
        : process.env.DIGEST_FROM_EMAIL || 'EuroETF Dispatch <onboarding@resend.dev>';

      if (!resendKey) {
        emailNotice =
          'Email delivery skipped because RESEND_API_KEY is not configured in server secrets. You can copy or download the compiled HTML newsletter below.';
      } else if (!recipient) {
        emailNotice = 'Please enter a recipient email address to dispatch via Resend.';
      } else {
        const resend = new Resend(resendKey);
        const { error } = await resend.emails.send({
          from: fromAddress,
          to: [recipient],
          subject: synthesis.subject,
          html: htmlContent,
        });
        if (error) {
          emailNotice = `Resend delivery error (from ${fromAddress}): ${error.message}`;
        } else {
          sentViaEmail = true;
          emailNotice = `Weekly digest dispatched from ${fromAddress} to ${recipient}.`;
        }
      }
    }

    const digest: WeeklyDigest = {
      id: `digest-${Date.now()}`,
      createdAt: new Date().toISOString(),
      weekLabel,
      subject: synthesis.subject,
      editorialIntro: synthesis.editorialIntro,
      keyThemes: synthesis.keyThemes,
      priorityVideoId: synthesis.priorityVideoId,
      videoIds: sorted.map((v) => v.id),
      htmlContent,
      sentViaEmail,
      recipientEmail: body.recipientEmail,
    };

    if (isNeonConfigured()) {
      await ensureNeonInitialized();
      const db = getDb();
      await db.insert(digests).values({
        id: digest.id,
        createdAt: digest.createdAt,
        weekLabel: digest.weekLabel,
        subject: digest.subject,
        editorialIntro: digest.editorialIntro,
        keyThemes: digest.keyThemes,
        priorityVideoId: digest.priorityVideoId,
        videoIds: digest.videoIds,
        htmlContent: digest.htmlContent,
        sentViaEmail: digest.sentViaEmail,
        recipientEmail: digest.recipientEmail ?? null,
      });

      if (digest.videoIds.length > 0) {
        await db
          .update(videos)
          .set({ digestId: digest.id })
          .where(inArray(videos.id, digest.videoIds));
      }
    }

    return NextResponse.json({ digest, emailNotice });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to compile weekly digest.' },
      { status: 500 }
    );
  }
}
