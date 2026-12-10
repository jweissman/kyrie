import { describe, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';

// The item plates the page serves (data/paintings' arms, armour, gear, consumables, valuables, gems and plants) are
// keyed off their sheets' warm parchment (scripts/item-key.py, OR-7510): each has an alpha channel, and its corners
// are clear, so that a thing stands on the dark glass or the night vellum with no square of peach behind it. It reads
// the copies' bytes through Pillow, so it is the images lane's (CI's images job, with KYRIE_IMAGES=1). Where it fails,
// a plate was cut again by scripts/animal-portraits.py and not keyed: `python3 scripts/item-key.py`.
// Given its own time: Pillow reading every plate takes 4.7-5 s on CI's runner, at bun's default limit of 5 s (main's CI
// 48658032846, killed at 5,009 ms).
describe.skipIf(!process.env.KYRIE_IMAGES)('the item plates, keyed', () => {
  it('has every served plate with an alpha channel and clear corners', () => {
    const run = spawnSync('python3', ['scripts/item-key.py', '--check'], { encoding: 'utf8' });
    expect(run.stdout.trim()).toBe('Every plate keyed');
    expect(run.status).toBe(0);
  }, 30_000);
});
