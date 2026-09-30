import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { UPLOAD_DIR } from '@/lib/db';

/**
 * Serves uploaded files from data/uploads. Files live outside /public so the
 * database stays the single source of truth for what exists.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;

  // Refuse anything that could climb out of the upload directory.
  const safe = path.basename(decodeURIComponent(filename));
  if (!safe || safe !== decodeURIComponent(filename)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const full = path.join(UPLOAD_DIR, safe);
  if (!full.startsWith(UPLOAD_DIR) || !fs.existsSync(full)) {
    return new NextResponse('Not found', { status: 404 });
  }

  const stat = fs.statSync(full);
  if (!stat.isFile()) return new NextResponse('Not found', { status: 404 });

  const ext = path.extname(safe).toLowerCase();
  const types: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.avif': 'image/avif',
    '.pdf': 'application/pdf',
  };

  const file = fs.readFileSync(full);
  return new NextResponse(new Uint8Array(file), {
    headers: {
      'Content-Type': types[ext] ?? 'application/octet-stream',
      'Content-Length': String(stat.size),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
