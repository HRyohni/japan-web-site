import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';

import { UPLOAD_DIR } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { createMedia, getMedia } from '@/lib/repo';
import { slugify } from '@/lib/slug';

/**
 * Uploads used by the media picker inside the editors.
 *
 * The picker lives inside a form that is already bound to a server action, and
 * a form cannot be nested in another form — so it posts here with fetch and
 * gets the new media row back to select immediately.
 */

const ALLOWED: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
};

const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await currentUser())) {
    return NextResponse.json({ error: 'Niste prijavljeni.' }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: 'Neispravan zahtjev.' }, { status: 400 });

  const files = form.getAll('files').filter((f): f is File => f instanceof File);
  if (!files.length) {
    return NextResponse.json({ error: 'Nije poslana nijedna datoteka.' }, { status: 400 });
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const created: unknown[] = [];
  const skipped: string[] = [];

  for (const file of files) {
    const ext = ALLOWED[file.type];
    if (!ext) {
      skipped.push(`${file.name}: nepodržan format`);
      continue;
    }
    if (!file.size || file.size > MAX_BYTES) {
      skipped.push(`${file.name}: prevelika (najviše 12 MB)`);
      continue;
    }

    const stem = slugify(path.basename(file.name, path.extname(file.name))).slice(0, 48);
    const filename = `${stem || 'datoteka'}-${crypto.randomBytes(4).toString('hex')}${ext}`;

    const buf = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), buf);

    const id = createMedia({
      filename,
      originalName: file.name,
      mime: file.type,
      size: file.size,
    });

    const row = getMedia(id);
    if (row) {
      created.push({
        id: row.id,
        url: row.url,
        name: row.originalName || row.filename,
        isImage: row.mime.startsWith('image/'),
      });
    }
  }

  if (!created.length) {
    return NextResponse.json(
      { error: skipped.join('; ') || 'Prijenos nije uspio.' },
      { status: 400 },
    );
  }

  return NextResponse.json({ media: created, skipped });
}
