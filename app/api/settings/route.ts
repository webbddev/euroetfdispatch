import { NextRequest, NextResponse } from 'next/server';
import { getDb, isNeonConfigured } from '@/db';
import { ensureNeonInitialized } from '@/db/init';
import { appSettings } from '@/db/schema';
import type { DigestSettings } from '@/lib/types';

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as { settings?: DigestSettings };
    if (!body.settings) {
      return NextResponse.json({ error: 'Settings payload required.' }, { status: 400 });
    }

    if (isNeonConfigured()) {
      await ensureNeonInitialized();
      const db = getDb();
      await db
        .insert(appSettings)
        .values({
          id: 'default',
          settings: body.settings,
        })
        .onConflictDoUpdate({
          target: appSettings.id,
          set: {
            settings: body.settings,
            updatedAt: new Date(),
          },
        });
    }

    return NextResponse.json({ saved: true });
  } catch (err) {
    console.error('Settings update failed:', err);
    return NextResponse.json({ error: 'Unable to save settings.' }, { status: 500 });
  }
}
