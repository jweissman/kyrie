import { describe, expect, it } from 'bun:test';
import { DeepLayouts } from '../../src/world/deep/deep-layout';
import { DeepPacing } from '../../src/world/deep/deep-pacing';
import { DeepParley } from '../../src/world/deep/deep-parley';
import { DeepPurposes, type DeepPurpose } from '../../src/world/deep/deep-purposes';

// A band that talks below the first level (DeepTalkers, OR-9120): the barrow's halls hold one of the captain's men at
// the head of the robbers' tunnel, where they dug it, a problem a company meets on a later expedition with more than
// one answer (fought, talked round and asked, lied to, warned off). Proved on the deep's plans alone, no world
// written: each plan against the same deep without its talkers.
// Sites of their own, so that each plan's rooms have keys of their own.
const keys = Array.from({ length: 24 }, (_, n) => `talkers${n}`);
const barrow = DeepPurposes.of('bone')!;
const plan = (purpose: DeepPurpose, key: string) => {
  const layout = DeepLayouts.make(purpose, key, key);
  return { layout, content: DeepPacing.plan(purpose, layout, key) };
};
const without: DeepPurpose = { ...barrow, talkers: [] };
describe('a band that talks below the first level', () => {
  it('works the head of the way it tells of on the barrow\'s second level, where no leader keeps it, and nowhere else', () => {
    const drawn = new Set<string>();
    for (const key of keys) {
      const { content } = plan(barrow, key), was = plan(without, key).content;
      const talking = content.filter(c => c.room.level > 0 && c.dwellers?.group.parley);
      const led = was.find(c => c.room.level === 1 && c.room.role === 'ossuary')?.dwellers?.elite;
      expect(talking.map(c => [c.room.level, c.room.role])).toEqual(led ? [] : [[1, 'ossuary']]);
      for (const t of talking) { drawn.add(t.dwellers!.group.label); }
    }
    // Drawn among the level's talkers by the room's own key: more than one met across barrows.
    expect(drawn.size).toBeGreaterThan(1);
  });
  it('leaves every other room of the deep as it was drawn, and the room\'s own treasure, trap and riddle', () => {
    for (const key of keys) {
      const now = plan(barrow, key).content, was = plan(without, key).content;
      const room = (c: (typeof now)[number]) => [c.room.id, c.trap?.key, c.riddle, c.wonder, c.treasure];
      expect(now.map(room)).toEqual(was.map(room));
      const others = (l: typeof now) => l.filter(c => c.room.role !== 'ossuary' || c.room.level !== 1)
        .map(c => [c.room.id, c.dwellers]);
      expect(others(now)).toEqual(others(was));
      // At the level of whoever it stands in place of.
      const at = (l: typeof now) => l.find(c => c.room.level === 1 && c.room.role === 'ossuary');
      expect(at(now)!.dwellers!.level).toBe(at(was)!.dwellers?.level ?? 3);
    }
  });
  it('writes the tunnel once, hidden until the first band that tells of it tells it, and both teach it', () => {
    for (const key of keys) {
      const { layout, content } = plan(barrow, key), lines = DeepParley.lines(layout, content).join('\n');
      const tellers = content.filter(c => c.dwellers?.group.parley?.way.join() === 'halls,ossuary');
      expect(tellers.length).toBeGreaterThanOrEqual(1);
      const told = `${tellers[0]!.dwellers!.id}_told`;
      expect(lines.match(/^\s*Passage /gm)?.length).toBe(1);
      expect(lines.match(/^\s*Discovery /gm)?.length).toBe(1);
      // One rule a way for the lie that lets it slip, whichever of them believed it; one shared law for quitting.
      expect(lines.match(/^\s*Rule \S+_lets_slip when \(/gm)?.length).toBe(1);
      expect(lines).not.toMatch(/_quits when/);
      for (const t of tellers) {
        expect(lines).toContain(`deceived(${t.dwellers!.id}, party)`);
        expect(lines).toContain(`Initially Assert quitsFrom(${t.dwellers!.id}, ${t.room.id}).`);
        expect(lines).toContain(`Topic ${t.dwellers!.id}_tells`);
        expect(lines).toMatch(new RegExp(`Topic ${t.dwellers!.id}_tells[^]*?knows\\(actor, ${told}\\)`));
      }
    }
  });
});
