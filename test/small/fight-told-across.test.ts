import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { FightRecord } from '../../src/ui/fight-record';
import { RoundsTold } from '../../src/ui/rounds-told';
import type { Frame } from '../../src/creation/protocol';
import type { PlaySession } from '../../src/session/play-session';

// A fight that falls on the company as another ends, in the same command (Engagement.next), goes on from that one's
// telling as the page shows it (OR-10210; impatient-presser-v3-2, P143-P153: the slump's fight gave onto a blasting
// charge's, the round going back from two to one and the slump's last blow never shown). The barrow-king's chamber of
// test/small/second-assault: the king's patience spent, his thane's running out in the fight with him; the page asks
// each of the company's turns and is answered by the tactics. Every frame's telling is the one before it, grown at its
// end; its round never goes back; the king's last blow is among the thane's fight's telling.
const howe = `
  Place flutes "the fluted hall" is room underground.
  Place throne "the high chamber" is room underground.
  Passage high "the steps up" is steps between flutes and throne.
  Company party "You" of 1 at flutes.
  Person king "the barrow-king" at throne {
    Role "the last king of the Barrow-Kin". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The king on the seat lifts his skull from his chest.".
  }
  Person thane "the barrow-thane" at throne {
    Role "the king's last thane". Species revenant. Level 1. Temperament territorial. Lair throne.
    Warns "The thane by the seat turns his skull toward you.".
  }
  Objective crowned when not knows(party, crown) toward throne "Find the king's crown in {throne}.".
  Entity crown: fact "Where the king's crown is.".
  Goal false.`;
const fought = async () => {
  const t = await Tiny.start(howe, { horizon: ['inhabitants', 'belongings'],
    party: [{ name: 'Ama', raceId: 'human', classId: 'warrior' }], unread: true });
  await t.perform('light_item(t__party_1__torch)');
  await t.perform('go(t__high,t__throne)');
  t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('patience', 't__king'),
    value: ModuleWriter.number(0) }]));
  const frames: NonNullable<Frame['combat']>[] = [], aims: string[][] = [];
  const host = new EngineHost(m => {
    if (m.kind === 'frame' && m.frame.combat) { frames.push(m.frame.combat); aims.push(m.frame.screen.objectives); }
  });
  (host as unknown as { session: PlaySession }).session = t.session;
  let settled = false;
  const done = (host.handle({ kind: 'perform', command: 'light_item(t__party_1__candle)' }) as Promise<Frame>)
    .finally(() => { settled = true; });
  for (let i = 0; i < 400 && !settled; i++) {
    await host.handle({ kind: 'fight' });
    await new Promise(r => setTimeout(r, 0));
  }
  const last = await done;
  return { frames: [...frames, ...last.combat ? [last.combat] : []], aims, last, t };
};
describe('a fight that falls on the company as another ends', () => {
  it('goes on from its telling: grown at its end, its round never going back', async () => {
    const was = FightRecord.rewritten, { frames, aims, last, t } = await fought();
    // An aim is held through a fight, and not told as taken up again at its end (GR-12).
    expect([...new Set(aims.map(a => a.join(' ')))]).toEqual(['Find the king\'s crown in the high chamber.']);
    expect(last.leaf.exchange?.lines.map(l => l.text).join(' ')).not.toContain('crown');
    expect(t.campaign.history.at(-1)!.combat.filter(e => e.type === 'end')).toHaveLength(2);
    const onset = t.campaign.history.at(-1)!.prelude!.onsets![0]!.told;
    expect(onset).toEqual(['The barrow-thane comes at you.']);
    const log = frames.at(-1)!.exchanges.map(e => e.text);
    const at = log.indexOf(onset[0]!);
    expect(log.filter(line => line === onset[0])).toHaveLength(1);
    expect(log.slice(0, at).some(line => line.includes('barrow-king'))).toBe(true);
    expect(log.slice(at + 1).some(line => line.includes('barrow-thane'))).toBe(true);
    expect(frames.length).toBeGreaterThan(2);
    frames.reduce((before, now) => {
      expect(now.round).toBeGreaterThanOrEqual(before.round);
      expect(now.exchanges.slice(0, before.exchanges.length).map(e => [e.n, e.text]))
        .toEqual(before.exchanges.map(e => [e.n, e.text]));
      return now;
    });
    expect(FightRecord.rewritten).toBe(was);
    // The thane's fight, its foes the thane's alone, tells the king's fall, and counts its rounds on from his.
    const thane = frames.filter(f => f.foes.every(x => /thane/.test(x.name)));
    const king = frames.filter(f => f.foes.some(x => /king/.test(x.name)));
    expect(thane.length).toBeGreaterThan(0);
    const fell = thane[0]!.exchanges.filter(e => /on the barrow-king|the barrow-king with/.test(e.text));
    expect(fell.some(e => /falls/.test(e.text))).toBe(true);
    expect(thane[0]!.round).toBeGreaterThan(Math.max(...king.map(f => f.round)));
    expect(thane[0]!.head?.title).toBe(RoundsTold.head(thane[0]!.round).title);
  }, 20000);
});
// What a phone says again (RoundsTold.fresh): the company's own act and each answer to it (OR-10872: the act had been
// left out where two foes answered, impatient-presser-v3-4, P15), a round's head between them said too, so
// that two blows a round apart are not read as one round's (impatient-presser-v3-2: "catches Aled Hale, for 3." and
// "misses Aled Hale." under Round two, a round apart).
describe('what a phone says again', () => {
  it('says the company\'s own act first, then each answer, and where a round begins between them', () => {
    const lines = RoundsTold.lines([{ text: 'Aled strikes at the rat and misses.', round: 1, actor: 'aled' },
      { text: 'The rat’s gnawing bite catches Aled Hale, for 3.', round: 1, actor: 'rat' },
      { text: 'The rat’s gnawing bite misses Aled Hale.', round: 2, actor: 'rat' }], new Set(['aled']));
    const fresh = [...RoundsTold.fresh(lines)].sort((a, b) => a - b).map(i => lines[i]!.text);
    expect(fresh).toEqual(['Aled strikes at the rat and misses.', 'The rat’s gnawing bite catches Aled Hale, for 3.', 'Round two',
      'The rat’s gnawing bite misses Aled Hale.']);
  });
});
