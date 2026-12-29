import { describe, expect, it } from 'bun:test';
import { StandingTown as S } from './support/standing-town';
import { Tiny } from './support/tiny';
import { SceneHeads } from '../packages/kyr-lang/src/scene-heads';
import { Persona } from '../src/ports/persona';
import type { Act } from '../src/presentation/screen-types';
import type { Creature } from '../src/creature';
import type { CreatureStore } from '../src/creature-store';

// A line that is a hero's to say for who they are (the owner, 29 December, DR-550; OR-7330): opened by a word of
// theirs at its high end or its low, licensed and never rolled, tagged with the word, never shown to one it is not
// for, and one of them at most to a person. The first four answer the healer of the standing town, whose mother went
// down alone.
class Healer {
  static async asked(persona: Record<string, number>, verve = 12): Promise<Tiny> {
    const even = Object.fromEntries(['empathy', 'cunning', 'valor'].map(w => [w, 3]));
    const t = await Tiny.start(S.kyr(S.nature('provider'), l => `${l}\nInitially Assert oak_wood_bound(party).`),
      { horizon: S.horizon, seed: 'standingWith',
        party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior',
          rolled: { strength: 12, dexterity: 12, constitution: verve, intelligence: 10,
            wisdom: 10, charisma: 10 } } as never] });
    this.held(t, c => { c.persona = Persona.order.map(w => ({ ...even, ...persona }[w] ?? 3)).join(''); });
    t.campaign.refreshProjection(); t.look();
    await t.play('To the green', "To Finnan's house", '^Talk to Finnan');
    return t;
  }
  static own(t: Tiny): string[] {
    const every = (acts: readonly Act[]): Act[] => acts.flatMap(a => [a, ...every(a.children ?? [])]);
    return every(t.screen.people.flatMap(p => p.acts)).filter(a => a.follows)
      .map(a => `${a.label} ${a.follows}`);
  }
  // Wenna as she is kept, changed or read.
  static held<T>(t: Tiny, change: (c: Creature) => T): T {
    type Kept = { creatures: CreatureStore; readout: Tiny['campaign']['readout'] };
    const { creatures, readout } = t.campaign as unknown as Kept;
    const lease = creatures.acquire([readout.creatures.find(c => c.name === 'Wenna')!.id]);
    try {
      const out = change(lease.creatures[0]!);
      lease.commit(lease.creatures);
      return out;
    } finally { lease.release(); }
  }
  static draughts(t: Tiny): number {
    return this.held(t, c => JSON.stringify(c).split('minor_healing_potion').length - 1);
  }
}
describe('a line opened by who the hero is', () => {
  it('is there for a hero at that end of the word, tagged with it, and for nobody in the middle', async () => {
    expect(Healer.own(await Healer.asked({}))).toEqual([]);
    expect(Healer.own(await Healer.asked({}, 17))).toEqual(['Say you mind very much what became of her [high verve]']);
    expect(Healer.own(await Healer.asked({ empathy: 6 }))).toEqual(['Say that nobody could have kept her [high empathy]']);
    expect(Healer.own(await Healer.asked({ empathy: 1, cunning: 2 }))).toEqual(['Ask why nobody went after her [low cunning]']);
  });
  it('is one line at most, the one that is most the hero\'s, beside every plain answer', async () => {
    const t = await Healer.asked({ empathy: 5, cunning: 2, valor: 1 }, 15);
    expect(Healer.own(t)).toEqual(['Say you are afraid to go down [low valor]']);
    expect(S.labels(t)).toEqual(expect.arrayContaining(['Say you know no one here', 'Say you go better alone']));
  });
  it('comes to something the plain answers do not', async () => {
    const afraid = await Healer.asked({ valor: 1 });
    await afraid.play('^Say you are afraid');
    expect(S.told(afraid)).toContain('try the bottom step before you stand on it');
    expect(S.holds(afraid, 't__oak_bell_sent', 'party')).toBe(true);
    const kind = await Healer.asked({ empathy: 6 }), had = Healer.draughts(kind);
    await kind.play('^Say that nobody');
    expect(Healer.draughts(kind)).toBeGreaterThan(had);
    const plain = await Healer.asked({ cunning: 1 }), stood = S.standing(plain);
    await plain.play('^Ask why nobody');
    expect(S.standing(plain)).toBe(stood + 1);
    expect(S.told(plain)).toContain('We were afraid.');
  });
  it('is written in a script as its tag is read', () => {
    const head = { when: [], after: [] } as unknown as Parameters<typeof SceneHeads.guards>[1];
    expect(SceneHeads.guards(['high verve', 'once'], head, 'a.scene', 1).when).toEqual(['high(party, persona_verve)']);
    expect(SceneHeads.guards(['low cunning'], head, 'a.scene', 1).when).toEqual(['low(party, persona_cunning)']);
  });
});
