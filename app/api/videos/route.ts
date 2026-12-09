import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, isNeonConfigured } from '@/db';
import { ensureNeonInitialized } from '@/db/init';
import { videos } from '@/db/schema';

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
