import { SettingPort } from '../../src/ports/setting-port';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { OriginOpenings } from '../../src/world/origin-opening';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';

// The page shown while a world is made says the opening's first page or nothing (OR-7269; the owner's play, 2 December:
// "says something but I completely miss it; it's way too quick but clearly different screen/options"). The wanderer's
// why waits on a word the world gives ("{hear}") and a house's heir comes for another, so the arrival had been shown as
// the first page; the opening's own first page, the why, then came over it.
class Origin {
  // Its words bound as a country binds them, every one but those left out (the world's own, still to come); a part a
  // whole line stands for (its incident) left out.
  static read(id: string, values: Record<string, string>, unbound: string[] = []) {
    const text = readFileSync(join(import.meta.dir, '../../data/origins', id, 'origin.kyr'), 'utf8')
      .replace(/^\{\w+\}/gm, '').replace(/\{(\w+)\}/g, (all, k: string) => unbound.includes(k) ? all : values[k] ?? 'Elmham');
    return OriginOpenings.of(text, id, CanonVocabulary.context());
  }
}
describe('the opening shown while the world is made', () => {
  it('is nothing where its first page is not yet known', () => {
    expect(Origin.read('wanderer', { scene: 'The road comes out from under the trees.' }, ['hear'])).toBeUndefined();
  });
  it('begins where the opening begins, its why, where that is known', () => {
    const lost = Origin.read('lost', { work: 'the barrow', where: 'the old woods', scene: 'The road comes out.' });
    // The setting's introduction first (5 December), then the origin's why.
    expect(lost?.beats[SettingPort.introduction.length]).toMatch(/^Her last letter is in your coat/);
  });
});
