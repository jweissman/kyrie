import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../../../web/engine/engine-host';
import { ZxPainting } from '../../../web/reader/spectrum/zx-painting';
import type { Frame } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Interface › One likeness for one subject (the owner,
// 1 December, on the Spectrum: "two different portraits flashing in quick succession"): whoever is met is painted in
// one likeness wherever they are met, a talk and a trade with them included, frame after frame (the engine's,
// Sittings); and the Spectrum draws a subject in the likeness it first drew them in, in that life, whatever a later
// frame names, so that a frame drawn before its subject settles never shows another face for a moment.
describe('Interface › One likeness for one subject', () => {
  it('names one likeness for each person met, in the scene and in a talk, frame after frame', async () => {
    const host = new EngineHost(() => undefined), held = new Map<string, string>(), changed: string[] = [];
    // Begun without the oubliette (7 December): the claim is each person's likeness, frame after frame.
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: 's0', opening: 'none',
      party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] }) as Frame;
    const read = () => {
      const t = f.question?.talk;
      for (const [who, src] of [...(f.screen.people ?? []).map(p => [p.name, p.portrait?.large] as const),
        ...t ? [[t.talk.subject.name, t.talk.subject.portrait?.large] as const] : []]) {
        if (!src) { continue; }
        if (held.has(who) && held.get(who) !== src) { changed.push(`${who}: ${held.get(who)} then ${src}`); }
        held.set(who, src);
      }
    };
    // Into Finnan's house, a word with whoever is there, and on round the town's doors.
    for (let i = 0; i < 6; i++) {
      read();
      const t = f.question?.talk, rows = (t ? t.rows : f.question?.place?.rows ?? [])
        .filter(c => c.command && !c.disabled && !/^view:|^focus:page/.test(c.command));
      const pick = rows[(i * 3) % Math.max(1, rows.length)];
      if (!pick) { break; }
      const c = pick.command!;
      f = await host.handle(c.startsWith('travel:') ? { kind: 'travel', destination: c.slice(7) }
        : { kind: 'perform', command: c }) as Frame;
    }
    read();
    expect(held.size).toBeGreaterThan(0);
    expect(changed).toEqual([]);
  }, 30000);
  it('draws a subject in the likeness it first drew them in, in that life', () => {
    expect(ZxPainting.sitting('finnan', 'a.webp', 'life-1')).toBe('a.webp');
    expect(ZxPainting.sitting('finnan', 'b.webp', 'life-1')).toBe('a.webp');
    expect(ZxPainting.sitting('levan', 'b.webp', 'life-1')).toBe('b.webp');
    // Another life is painted afresh.
    expect(ZxPainting.sitting('finnan', 'b.webp', 'life-2')).toBe('b.webp');
  });
});
