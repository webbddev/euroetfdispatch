import { NextRequest, NextResponse } from 'next/server';
import { eq, inArray } from 'drizzle-orm';
import { getDb, isNeonConfigured } from '@/db';
import { ensureNeonInitialized } from '@/db/init';
import { videos } from '@/db/schema';

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      id?: string;
      ids?: string[];
      status?: string;
    };

    if (body.status !== 'DISMISSED' && body.status !== 'PENDING') {
      return NextResponse.json({ error: 'Unsupported status update.' }, { status: 400 });
    }

    const targetIds = Array.isArray(body.ids)
      ? body.ids.filter((item): item is string => typeof item === 'string' && item.length > 0)
      : body.id
        ? [body.id]
        : [];

    if (targetIds.length === 0) {
      return NextResponse.json({ error: 'Video id(s) required.' }, { status: 400 });
    }

    if (isNeonConfigured()) {
      await ensureNeonInitialized();
      const db = getDb();
      await db
        .update(videos)
        .set({
          status: body.status,
          ...(body.status === 'PENDING' ? { errorMessage: null } : {}),
        })
        .where(inArray(videos.id, targetIds));
    }

    return NextResponse.json({ updated: targetIds.length });
  } catch (err) {
    console.error('Video update failed:', err);
    return NextResponse.json({ error: 'Unable to update video.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Video id required.' }, { status: 400 });
    }

    if (isNeonConfigured()) {
      await ensureNeonInitialized();
      const db = getDb();
      await db.delete(videos).where(eq(videos.id, id));
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('Video delete failed:', err);
    return NextResponse.json({ error: 'Unable to delete video.' }, { status: 500 });
  }
}
