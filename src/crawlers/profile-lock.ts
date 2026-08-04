/**
 * Cross-process exclusive lock for a Playwright persistent profile directory.
 *
 * Chromium user-data dirs must not be opened by two launchPersistentContext
 * calls at once (exitCode=21 / SingletonLock conflicts). This helper serializes
 * access across Node processes without copying or clearing the profile.
 *
 * Lock file lives beside the profile: `<profileDir>.lock` (no secrets).
 */
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

export const DEFAULT_LOCK_TIMEOUT_MS = 120 * 60 * 1000; // 120 min — schedule overlap
export const DEFAULT_STALE_TTL_MS = 150 * 60 * 1000; // 150 min — hung holder recovery
export const DEFAULT_POLL_INTERVAL_MS = 2000;

export interface ProfileLockPayload {
  pid: number;
  token: string;
  acquiredAt: string; // ISO-8601
}

export interface AcquireOptions {
  /** How long to wait for the lock (default 120 min). */
  timeoutMs?: number;
  /** Stale metadata TTL used for diagnostics (default 150 min). */
  staleTtlMs?: number;
  /** Poll interval while waiting (default 2s, not busy-wait). */
  pollIntervalMs?: number;
}

export class ProfileLockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProfileLockError';
  }
}

export function lockPathForProfile(profileDir: string): string {
  // Beside profile so we never touch Chrome user-data contents.
  return `${path.resolve(profileDir)}.lock`;
}

export function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    // signal 0: existence check, does not kill
    process.kill(pid, 0);
    return true;
  } catch (err) {
    // EPERM = process exists but we cannot signal it (still alive)
    const code = (err as NodeJS.ErrnoException).code;
    return code === 'EPERM';
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readLockPayload(lockPath: string): { raw: string; payload: ProfileLockPayload | null } {
  const raw = readFileSync(lockPath, 'utf8');
  try {
    const parsed = JSON.parse(raw) as Partial<ProfileLockPayload>;
    if (
      typeof parsed.pid === 'number' &&
      typeof parsed.token === 'string' &&
      typeof parsed.acquiredAt === 'string'
    ) {
      return {
        raw,
        payload: { pid: parsed.pid, token: parsed.token, acquiredAt: parsed.acquiredAt },
      };
    }
  } catch {
    // corrupt / non-JSON
  }
  return { raw, payload: null };
}

function formatHolder(payload: ProfileLockPayload | null, raw: string): string {
  if (payload) {
    return `pid=${payload.pid} token=${payload.token} acquiredAt=${payload.acquiredAt} alive=${isPidAlive(payload.pid)}`;
  }
  return `unparseable lock content (${raw.slice(0, 120).replace(/\s+/g, ' ')})`;
}

/**
 * Decide whether an existing lock file is safe to reclaim.
 * A live owner is never reclaimed merely because the crawl is long-running.
 * Corrupt locks and locks owned by a dead PID are reclaimable; deletion still
 * uses compare-and-delete below so a replacement owner is not removed.
 */
export function isLockStale(
  payload: ProfileLockPayload | null,
  _staleTtlMs: number,
  _nowMs: number = Date.now(),
): boolean {
  if (!payload) return true;
  return !isPidAlive(payload.pid);
}

/**
 * Unlink only if file content still matches the snapshot we judged stale.
 * Prevents deleting a lock that another process just re-created.
 */
export function tryReclaimStaleLock(lockPath: string, staleTtlMs: number): boolean {
  if (!existsSync(lockPath)) return false;

  let snapshot: { raw: string; payload: ProfileLockPayload | null };
  try {
    snapshot = readLockPayload(lockPath);
  } catch {
    return false;
  }

  if (!isLockStale(snapshot.payload, staleTtlMs)) return false;

  try {
    const current = readFileSync(lockPath, 'utf8');
    if (current !== snapshot.raw) {
      // Another process reclaimed / rewrote between read and unlink.
      return false;
    }
    unlinkSync(lockPath);
    return true;
  } catch {
    return false;
  }
}

function tryCreateExclusive(lockPath: string, payload: ProfileLockPayload): boolean {
  const dir = path.dirname(lockPath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  try {
    // 'wx' = write + exclusive create (atomic on Windows & POSIX)
    const fd = openSync(lockPath, 'wx');
    try {
      writeFileSync(fd, JSON.stringify(payload, null, 2), 'utf8');
    } finally {
      closeSync(fd);
    }
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'EEXIST') return false;
    throw err;
  }
}

export class ProfileLock {
  readonly profileDir: string;
  readonly lockPath: string;
  private token: string | null = null;
  private held = false;

  constructor(profileDir: string) {
    this.profileDir = path.resolve(profileDir);
    this.lockPath = lockPathForProfile(this.profileDir);
  }

  get isHeld(): boolean {
    return this.held;
  }

  get ownerToken(): string | null {
    return this.token;
  }

  /**
   * Block until this process exclusively owns the profile lock, or timeout.
   */
  async acquire(options: AcquireOptions = {}): Promise<void> {
    if (this.held) return;

    const timeoutMs = options.timeoutMs ?? DEFAULT_LOCK_TIMEOUT_MS;
    const staleTtlMs = options.staleTtlMs ?? DEFAULT_STALE_TTL_MS;
    const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
    const deadline = Date.now() + timeoutMs;
    const token = randomUUID();
    const payload: ProfileLockPayload = {
      pid: process.pid,
      token,
      acquiredAt: new Date().toISOString(),
    };

    while (true) {
      if (tryCreateExclusive(this.lockPath, payload)) {
        this.token = token;
        this.held = true;
        return;
      }

      // Contended: maybe reclaim stale, then retry immediately.
      if (tryReclaimStaleLock(this.lockPath, staleTtlMs)) {
        if (tryCreateExclusive(this.lockPath, payload)) {
          this.token = token;
          this.held = true;
          return;
        }
      }

      if (Date.now() >= deadline) {
        let holderInfo = 'unknown holder';
        try {
          if (existsSync(this.lockPath)) {
            const { raw, payload: held } = readLockPayload(this.lockPath);
            holderInfo = formatHolder(held, raw);
          } else {
            holderInfo = 'lock file disappeared during wait';
          }
        } catch {
          holderInfo = 'could not read lock file';
        }
        throw new ProfileLockError(
          `Profile lock timeout after ${Math.round(timeoutMs / 1000)}s for ${this.lockPath}. ` +
            `Still held: ${holderInfo}. ` +
            `Waited for exclusive access to profile ${this.profileDir}.`,
        );
      }

      await sleep(pollIntervalMs);
    }
  }

  /**
   * Release only if this instance still owns the lock (token match).
   * Non-owners are no-ops and never delete another holder's file.
   */
  async release(): Promise<void> {
    if (!this.held || !this.token) {
      this.held = false;
      this.token = null;
      return;
    }

    const myToken = this.token;
    this.held = false;
    this.token = null;

    try {
      if (!existsSync(this.lockPath)) return;
      const { payload } = readLockPayload(this.lockPath);
      if (!payload || payload.token !== myToken) {
        // Not our lock (stolen after stale reclaim by someone else, or never ours).
        return;
      }
      // Re-check token via full content before unlink would still race; re-read
      // and compare token is enough — a new owner has a different token.
      const again = readLockPayload(this.lockPath);
      if (again.payload?.token !== myToken) return;
      unlinkSync(this.lockPath);
    } catch {
      // Best-effort release; next waiter may reclaim via stale rules.
    }
  }
}
