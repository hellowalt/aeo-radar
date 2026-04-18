import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const filePath = path.resolve(process.cwd(), '..', 'data', ...segments);

  // Security: ensure path is within data directory
  const dataDir = path.resolve(process.cwd(), '..', 'data');
  if (!filePath.startsWith(dataDir)) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 403 });
  }

  try {
    const file = await readFile(filePath);
    return new NextResponse(file, {
      headers: { 'Content-Type': 'image/png' },
    });
  } catch {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
}
