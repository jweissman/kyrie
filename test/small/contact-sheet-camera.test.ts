import { describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Page } from 'playwright-core';
import { SheetCamera } from '../../scripts/contact-sheet-camera';

// A step a walk could not take is the camera's miss, never the player's (OR-9802: the rail walk's picture at 1920x1440,
// captioned "'A page after the four: Back the fourth row' could not be reached", was read by an outside review as a
// player trapped with no way back), and what follows it in that walk is passed by.
describe('a contact sheet\'s camera', () => {
  it('says that it missed its step, with the page as it stood, and why, and takes no step after it', async () => {
    const out = await mkdtemp(join(tmpdir(), 'kyrie-camera-')),
      [width, height] = [1920, 1440], at = { out, size: `${width}x${height}`, walk: 'rail', shots: [], misses: [] };
    const page = { waitForTimeout: () => Promise.resolve(), screenshot: () => Promise.resolve(),
      evaluate: () => Promise.reject(new Error('no page')) } as unknown as Page;
    try {
      const cam = new SheetCamera(page, undefined, at);
      expect(await cam.step('rest', 'At rest', () => Promise.resolve())).toBe(true);
      expect(await cam.step('page-turned', 'A page after the four', () => Promise.reject(new Error('Timeout\nat x')))).toBe(false);
      expect(await cam.step('yourself', 'Yourself pressed', () => Promise.resolve())).toBe(false);
    } finally { await rm(out, { recursive: true, force: true }); }
    expect(at.shots.map((s: { name: string; caption: string }) => [s.name, s.caption])).toEqual([['rest', 'At rest'],
      ['missed-page-turned', 'The camera missed its step, "A page after the four"; the page as it stood']]);
    expect(at.misses).toEqual([{ size: at.size, walk: 'rail', step: 'page-turned', why: 'Error: Timeout' }] as never);
  });
});
