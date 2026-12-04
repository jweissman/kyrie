import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Member } from '../src/creation/protocol';
import type { Act } from '../src/presentation/screen-types';

// Someone met on the way in, with something that wants deciding (the owner, 7 November: a decision on the road that
// reveals your character early, diegetically): the opening sets them apart before the first place, with what can be
// done about them, each by its command (data/origins/prologue.kyrt, Prologue.meeting). Each answer changes something
// that stays: what the company knows of itself (its notes keep it, as the town will), and what it carries or its purse;
// and once answered the meeting is not told again. A thief is offered what a warrior is not. One who begins under a
// roof (a debt, the brothers' errand) meets no one on a road. Since 5 December it is met in the first place, no longer
// set apart before it as the opening's spine (the owner: "it can't be 'you find a guy with his cart wheel in the
// road'"): the opening is the setting and the life's forming, then the place, where the meeting is.
class Road {
  static readonly warrior: Member[] = [{ name: 'Aud', raceId: 'human', classId: 'warrior' }];
  static async begin(seed: string, origin = 'wanderer', party = Road.warrior): Promise<{ host: EngineHost; f: Frame }> {
    const host = new EngineHost(() => undefined);
    const f = await host.handle({ kind: 'begin', campaign: 'world', seed, party, origin }) as Frame;
    return { host, f };
  }
  static knows(f: Frame): string[] { return f.screen.knowledge.map(k => k.text); }
  static lifts(f: Frame): boolean { return Road.meeting(f)!.choices.some(c => /Steal a sack/.test(c.label)); }
  // Whoever is met on the road, as the place has them: the meeting's words, and every act of theirs (by their prefix).
  static meeting(f: Frame): { who: string; text: string; choices: { label: string; command: string }[] } | undefined {
    const said = f.screen.observed.find(o => o.id === 'origin__meeting');
    const who = said && f.screen.people.find(p => /^origin__(carter|poacher|pedlar)$/.test(p.id));
    if (!said || !who) { return undefined; }
    const all = (acts: Act[]): Act[] => acts.flatMap(a => [a, ...all(a.children ?? [])]);
    const choices = all([...f.screen.people, ...f.screen.things].flatMap(r => r.acts))
      .filter(a => a.command && !a.disabled && a.does?.startsWith(`${who.id}_`))
      .map(a => ({ label: a.label, command: a.command! }));
    return { who: who.id, text: said.text, choices: [...new Map(choices.map(c => [c.command, c])).values()] };
  }
  static held(f: Frame): string { return `${f.screen.purse.coin}:${f.screen.purse.rations}:${f.screen.items.length}`; }
}

describe('the meeting on the road in', () => {
  it.each([['kite', 'origin__carter'], ['mere', 'origin__pedlar'], ['fen', 'origin__poacher']])(
    'in %s is %s, with answers, and an answer changes what the company knows and holds', async (seed, who) => {
      const { host, f } = await Road.begin(seed);
      const meeting = Road.meeting(f)!;
      expect(meeting.who).toBe(who);
      expect(meeting.choices.length).toBeGreaterThanOrEqual(3);
      // No longer the opening's: no page of it sets the meeting apart.
      expect(f.leaf.prologue).toBeUndefined();
      const before = { knows: Road.knows(f), held: Road.held(f) };
      // The second answer is never the one that walks on: a bargain, a sack, holding the boy.
      const second = meeting.choices.filter(c => !/^Leave /.test(c.label))[1] ?? meeting.choices[1]!;
      const after = await host.handle({ kind: 'perform', command: second.command }) as Frame;
      expect(after.leaf.exchange?.lines.length).toBeGreaterThan(0);
      expect(Road.knows(after).filter(k => !before.knows.includes(k)).some(k => /^On the way into/.test(k))
        || Road.held(after) !== before.held).toBe(true);
      expect(after.screen.observed.some(o => o.id === 'origin__meeting')).toBe(false);
      // Whoever the answer sends off is gone from the road: the boy had been told as here under the words that had him
      // gone into the bracken (round 12, B: T24-19); held for the keeper, he goes with the keeper.
      if (who === 'origin__poacher') { expect(after.screen.people.map(p => p.id)).not.toContain(who); }
    }, 120000);
  it('is answered differently by walking on, which the company knows of itself too', async () => {
    const { host, f } = await Road.begin('mere');
    const walk = Road.meeting(f)!.choices.find(c => /^Leave /.test(c.label))!;
    expect(walk.label).toMatch(/^Leave /);
    const after = await host.handle({ kind: 'perform', command: walk.command }) as Frame;
    expect(Road.knows(after).join(' ')).toContain('kept to the far side of the road');
    expect(Road.held(after)).toBe(Road.held(f));
  }, 120000);
  it('offers a thief a sack off the cart, which a warrior is not offered', async () => {
    const thief = (await Road.begin('kite', 'wanderer', [{ name: 'Aud', raceId: 'human', classId: 'thief' }])).f;
    const warrior = (await Road.begin('kite')).f;
    expect([Road.lifts(thief), Road.lifts(warrior)]).toEqual([true, false]);
  }, 120000);
  it('is not had by one who begins under a roof', async () => {
    const { f } = await Road.begin('kite', 'debt');
    expect(Road.meeting(f)).toBeUndefined();
    expect(f.screen.objectives[0]).toMatch(/owe/);
  }, 120000);
});
