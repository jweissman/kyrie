import { ItemCatalog } from '../../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { Content } from '../../src/content';
import { CombatProjection } from '../../src/combat-projection';
import { Barks } from '../../src/narrative/barks';
import { Installed } from '../../src/ports/installed';
import { PresentationResources } from '../../src/ports/presentation-resources';
import { Voice } from '../../src/narrative/voice';
import { VoiceContext } from '../../src/narrative/voice-context';
import type { CombatEvent } from '../../src/model';

// A blow that takes one of the company past half their strength, or past a quarter, and leaves them standing is
// remarked on: the lines for it had been written and never said, and a company worn down with nothing said of it
// (AB-02, R82). Only grim, cheerful and jovial fighters had a line; the proud, acerbic, compassionate and stoic said
// nothing, however hurt. A blow that crosses neither mark is not remarked on. No world: the fight's own barks.
const blow = (id: string, left: number): CombatEvent[] => [{ type: 'damage', turn: 1, actor: 'wolf', target: id,
  amount: 20 - left, hp: left, rolled: 20 - left } as unknown as CombatEvent];
const fighter = (id: string) => {
  const f = CombatProjection.fighter(ItemCatalog.canon, new Content('barks').createCreature(ItemCatalog.canon, id, { raceId: 'human', classId: 'warrior' }), 'fighters');
  f.maxHp = 20;
  return f;
};

describe('a blow that tells', () => {
  it('adds only declared speech when the fall itself has already been told', () => {
    const falling = [{ type: 'death', actor: 'guard' }] as CombatEvent[];
    for (const speech of [false, true]) {
      const text = speech ? 'Mercy!' : '‘The Guard’ falls.';
      const presentation = { ...PresentationResources.defaults(), voiceIds: ['fall'],
        voice: <T>() => ({ kinds: ['fall'], lines: [{ id: 'fall', speech, text }] }) as T };
      const said = Installed.within({ id: 'fall', presentation }, () =>
        new Barks([{ id: 'guard', name: 'the guard' }], 'fall').of(falling, 1));
      expect(said).toBe(speech ? text : undefined);
    }
  });
  it('has a line for one of the company of every manner', () => {
    const silent = VoiceContext.manners.filter(manner => !Voice.fitting('hurt', { side: 'company', kind: 'person', manner })
      .length);
    expect(silent).toEqual([]);
  });
  it('is remarked on past half the strength, most of the time, and never short of it', () => {
    const said = (left: number) => Array.from({ length: 40 }, (_, i) => new Barks([fighter(`m${i}`)], `s${i}`)
      .of(blow(`m${i}`, left), 1));
    expect(said(9).filter(Boolean).length).toBeGreaterThan(15);
    expect(said(15).filter(Boolean)).toEqual([]);
  });
  // One fighter is one, whatever the pronoun said of them: "'Oh, well struck,' say Haze" (the laboratory).
  it('agrees with the one fighter it is said of', () => {
    const said = Array.from({ length: 80 }, (_, i) => new Barks([fighter(`m${i}`)], `s${i}`).of(blow(`m${i}`, 4), 1))
      .filter((x): x is string => !!x);
    // The verb beside the name, before or after it (one after the pronoun goes by the pronoun).
    expect(said.filter(x => /\b(say|straighten) [A-Z]|\b[A-Z][a-z]+ (straighten|say)\b/.test(x))).toEqual([]);
  });
});
