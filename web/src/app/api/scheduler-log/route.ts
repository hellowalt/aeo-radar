import { NextResponse } from 'next/server';
import { readFile, stat } from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

// launchd writes logs under ~/Library/Logs/aeo-radar/ because macOS TCC
// blocks launchd from opening files inside ~/Desktop/ for stdout/stderr
// redirection. Override with AEO_LOG_DIR if your scheduler writes elsewhere.
const LOG_DIR = process.env.AEO_LOG_DIR
  || path.join(os.homedir(), 'Library', 'Logs', 'aeo-radar');
const STDOUT_PATH = path.join(LOG_DIR, 'aeo-crawl.log');
const STDERR_PATH = path.join(LOG_DIR, 'aeo-crawl-error.log');

const TAIL_BYTES = 32 * 1024;

interface LogPaneData {
  tail: string;
  size: number;
  modifiedAt: string | null;
  exists: boolean;
}

async function readTail(filePath: string): Promise<LogPaneData> {
  try {
    const st = await stat(filePath);
    const buf = await readFile(filePath);
    const slice = buf.length > TAIL_BYTES ? buf.subarray(buf.length - TAIL_BYTES) : buf;
    let text = slice.toString('utf-8');
    if (buf.length > TAIL_BYTES) {
      const newlineIdx = text.indexOf('\n');
      if (newlineIdx >= 0) text = text.slice(newlineIdx + 1);
    }
    return {
      tail: text,
      size: st.size,
      modifiedAt: st.mtime.toISOString(),
      exists: true,
    };
  } catch {
    return { tail: '', size: 0, modifiedAt: null, exists: false };
  }
}

export async function GET() {
  const [stdout, stderr] = await Promise.all([
    readTail(STDOUT_PATH),
    readTail(STDERR_PATH),
  ]);

  return NextResponse.json({ stdout, stderr });
}
