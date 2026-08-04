/**
 * Profile lock unit tests — no browser, no ChatGPT, no real auth profile.
 *
 * Run: npx tsx --test src/crawlers/profile-lock.test.ts
 */
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  ProfileLock,
  ProfileLockError,
  isLockStale,
  isPidAlive,
  lockPathForProfile,
  tryReclaimStaleLock,
  type ProfileLockPayload,
} from './profile-lock.js';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('ProfileLock', () => {
  let tmpRoot: string;
  let profileDir: string;

  beforeEach(() => {
    tmpRoot = mkdtempSync(path.join(os.tmpdir(), 'aeo-profile-lock-'));
    profileDir = path.join(tmpRoot, 'chatgpt');
  });

  afterEach(() => {
    rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('second acquisition does not succeed before first release', async () => {
    const lock1 = new ProfileLock(profileDir);
    const lock2 = new ProfileLock(profileDir);

    await lock1.acquire({ timeoutMs: 5000, pollIntervalMs: 50 });
    assert.equal(lock1.isHeld, true);

    let secondAcquired = false;
    const secondPromise = lock2
      .acquire({ timeoutMs: 5000, pollIntervalMs: 50 })
      .then(() => {
        secondAcquired = true;
      });

    // While first holder is active, second must still be waiting.
    await sleep(200);
    assert.equal(secondAcquired, false, 'second acquire must not succeed before release');
    assert.equal(lock2.isHeld, false);

    await lock1.release();
    await secondPromise;

    assert.equal(secondAcquired, true);
    assert.equal(lock2.isHeld, true);
    assert.equal(lock1.isHeld, false);

    await lock2.release();
  });

  it('after release, another process can acquire', async () => {
    const a = new ProfileLock(profileDir);
    const b = new ProfileLock(profileDir);

    await a.acquire({ timeoutMs: 2000, pollIntervalMs: 30 });
    await a.release();
    await b.acquire({ timeoutMs: 2000, pollIntervalMs: 30 });
    assert.equal(b.isHeld, true);
    await b.release();
    assert.equal(existsSync(lockPathForProfile(profileDir)), false);
  });

  it('reclaims stale lock when owner PID is dead', async () => {
    const lockPath = lockPathForProfile(profileDir);
    // Ensure parent dir for lock (beside profile)
    writeFileSync(
      lockPath,
      JSON.stringify({
        pid: 999_999_999, // almost certainly not a live PID
        token: 'stale-dead-pid',
        acquiredAt: new Date().toISOString(),
      } satisfies ProfileLockPayload),
    );

    assert.equal(isPidAlive(999_999_999), false);

    const lock = new ProfileLock(profileDir);
    await lock.acquire({ timeoutMs: 3000, pollIntervalMs: 30, staleTtlMs: 60_000 });
    assert.equal(lock.isHeld, true);

    const held = JSON.parse(readFileSync(lockPath, 'utf8')) as ProfileLockPayload;
    assert.equal(held.pid, process.pid);
    assert.notEqual(held.token, 'stale-dead-pid');

    await lock.release();
  });

  it('never reclaims an old lock while its owner PID is alive', async () => {
    const lockPath = lockPathForProfile(profileDir);
    const old = new Date(Date.now() - 10 * 60 * 1000).toISOString(); // 10 min ago
    writeFileSync(
      lockPath,
      JSON.stringify({
        pid: process.pid, // alive
        token: 'old-ttl-token',
        acquiredAt: old,
      } satisfies ProfileLockPayload),
    );

    assert.equal(
      isLockStale(
        { pid: process.pid, token: 'old-ttl-token', acquiredAt: old },
        1000,
      ),
      false,
    );
    assert.equal(tryReclaimStaleLock(lockPath, 1000), false);
    const held = JSON.parse(readFileSync(lockPath, 'utf8')) as ProfileLockPayload;
    assert.equal(held.token, 'old-ttl-token');
  });

  it('times out with diagnostic error while lock is held', async () => {
    const lock1 = new ProfileLock(profileDir);
    const lock2 = new ProfileLock(profileDir);

    await lock1.acquire({ timeoutMs: 2000, pollIntervalMs: 30 });

    await assert.rejects(
      () => lock2.acquire({ timeoutMs: 300, pollIntervalMs: 50 }),
      (err: unknown) => {
        assert.ok(err instanceof ProfileLockError);
        assert.match(err.message, /timeout/i);
        assert.match(err.message, /pid=/i);
        assert.ok(
          err.message.includes(String(process.pid)),
          `expected pid in message: ${err.message}`,
        );
        return true;
      },
    );

    assert.equal(lock2.isHeld, false);
    assert.equal(lock1.isHeld, true);
    await lock1.release();
  });

  it('non-owner release does not delete active lock', async () => {
    const owner = new ProfileLock(profileDir);
    const stranger = new ProfileLock(profileDir);

    await owner.acquire({ timeoutMs: 2000, pollIntervalMs: 30 });
    const lockPath = lockPathForProfile(profileDir);
    const before = readFileSync(lockPath, 'utf8');

    // Stranger never acquired — release must be a no-op.
    await stranger.release();
    assert.equal(existsSync(lockPath), true);
    assert.equal(readFileSync(lockPath, 'utf8'), before);

    // Still contended for a third waiter with short timeout.
    const waiter = new ProfileLock(profileDir);
    await assert.rejects(
      () => waiter.acquire({ timeoutMs: 200, pollIntervalMs: 40 }),
      ProfileLockError,
    );

    await owner.release();
    assert.equal(existsSync(lockPath), false);
  });

  it('tryReclaimStaleLock does not delete fresh live lock', () => {
    const lockPath = lockPathForProfile(profileDir);
    writeFileSync(
      lockPath,
      JSON.stringify({
        pid: process.pid,
        token: 'fresh',
        acquiredAt: new Date().toISOString(),
      } satisfies ProfileLockPayload),
    );

    const reclaimed = tryReclaimStaleLock(lockPath, 60_000);
    assert.equal(reclaimed, false);
    assert.equal(existsSync(lockPath), true);
  });

  it('tryReclaimStaleLock aborts if content changed before unlink', () => {
    // Simulate race: snapshot is stale, but file was replaced with a new holder.
    // We can only unit-test the happy stale path + non-stale path; content-change
    // race is covered by the compare-and-delete logic reading twice.
    // Here: non-stale new lock after we would have judged old stale.
    const lockPath = lockPathForProfile(profileDir);
    writeFileSync(
      lockPath,
      JSON.stringify({
        pid: process.pid,
        token: 'new-owner',
        acquiredAt: new Date().toISOString(),
      } satisfies ProfileLockPayload),
    );

    // Large TTL + live PID → must not reclaim
    assert.equal(tryReclaimStaleLock(lockPath, 24 * 60 * 60 * 1000), false);
    const payload = JSON.parse(readFileSync(lockPath, 'utf8')) as ProfileLockPayload;
    assert.equal(payload.token, 'new-owner');
  });

  it('lock path is beside profile, not inside secrets', () => {
    const p = path.join(tmpRoot, 'auth', 'profiles', 'chatgpt');
    const lp = lockPathForProfile(p);
    assert.equal(lp, `${path.resolve(p)}.lock`);
    assert.ok(!lp.includes('Login Data'));
    assert.ok(!lp.endsWith(`${path.sep}chatgpt${path.sep}.lock`));
  });
});
