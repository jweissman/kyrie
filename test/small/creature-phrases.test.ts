import { describe, expect, it } from 'bun:test';
import monsters from '../../data/catalog/monsters.json';

// A creature's likeness is said of one of a band by the page ("Each is a gnoll in a shirt of iron rings, a chipped axe
// across one shoulder."), so that it is a phrase and no sentence: "Each is a gnoll in a shirt of iron rings rests a
// chipped axe across one shoulder." (the fourteenth impatient play: OR-13685).
const does = /^[^,:;.]*\b(rests|clutches|drags|holds|grips|turns?|carries|stands|watches|wears|leans|waits|raises)\b/;
const looks = (o: unknown): string[] => !o || typeof o !== 'object' ? []
  : Object.entries(o).flatMap(([k, v]) => k === 'looks' && typeof v === 'string' ? [v] : looks(v));
describe('a creature\'s likeness', () => {
  it('is a phrase, with no verb of its own in its first clause', () => {
    const all = looks(monsters).map(l => l.split('. ')[0]!);
    expect(all.length).toBeGreaterThan(50);
    expect(all.filter(l => does.test(l.replace(/ (that|on which) .*/, '')))).toEqual([]);
    expect(all.filter(l => !/^An? /.test(l))).toEqual([]);
  });
});
// Whoever holds a stair of the deep may be drawn a room off by the noise of a fight, and says there what it says here
// (OR-13691): nothing of the way, which it bars at its stair alone.
describe('whoever holds a stair of the deep', () => {
  it('warns the company off in words that are so in any room', async () => {
    const rooms = await Bun.file(new URL('../../data/generation/deep/rooms.kyrt', import.meta.url)).text();
    const holder = rooms.slice(rooms.indexOf('--- holder'), rooms.indexOf('--- beside'));
    expect(holder).toContain('Warns "{they} warn{s} you off."');
    expect(holder.match(/"[^"]*"/g)!.filter(t => /the way/.test(t))).toEqual([]);
  });
});
