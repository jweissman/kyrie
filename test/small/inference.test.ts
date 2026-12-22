import { describe, expect, it } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { PlaySession } from '../../src/session/play-session';
import { Tiny } from '../support/tiny';

// What the company puts together out of what it already knows (OR-424; the owner and a cold play, 25 November): one
// act, offered once every fact it rests on is known and never again once drawn; what it teaches drawn as knowledge on
// the row beforehand, and gone after; and its record keeping what the conclusion rests on, through a save.
const label = 'Put the two accounts side by side';
const world = `Place study "the chart-room" is room at 0, 0 indoors. Company party "You" of 1 at study.
  Person mara "Mara" at study { Role "the clerk". Ancestry human. Peaceable. Pronouns she. }
  Discovery clay "The broken jars carry the orchard's green clay.".
  Discovery tide "That clay was seen at the lower quay only on the two low tides.".
  Discovery drain "The jars were carried by the old drain, behind the lower quay.".
  Relation muddied(group).
  Initially Assert knows(party, clay).
  Topic ask_tide with mara "Ask her when the clay was seen" when not knows(actor, tide) {
    Says "'At the two low tides.'". On discuss { Assert knows(actor, tide). } }
  Inference drain from clay and tide "${label}"
    says "Green clay at the quay, and only when the water is out. There is a drain." { Assert muddied(party). }
  Objective find when not knows(party, drain) toward mara "learn how the jars were carried".
  Goal false.`;
const row = (t: Tiny) => t.glance.acts.find(a => a.label === label);
const phase = (t: Tiny) => t.campaign.module.semantic!.find(r => r.kind === 'inference')!.phases
  .filter(p => t.world.test(p.holds)).map(p => p.id);

describe('an inference, drawn from what is known', () => {
  it('is offered once both facts are had, drawn as knowledge, teaches in the one command, and is not offered again',
    async () => {
      const t = await Tiny.start(world, { horizon: [] });
      expect([row(t), phase(t)]).toEqual([undefined, ['short']]);
      await t.play('Talk to Mara', 'Ask her when the clay was seen', 'Take your leave');
      expect([row(t)?.aspects, phase(t)]).toEqual([['knowledge'], ['open']]);
      await t.play(label);
      const last = t.campaign.history.at(-1)!;
      expect([last.response, t.world.test({ kind: 'call', name: 'knows', args: ['party', 't__drain'] }),
        t.world.test({ kind: 'call', name: 't__muddied', args: ['party'] })])
        .toEqual(['Green clay at the quay, and only when the water is out. There is a drain.', true, true]);
      expect([row(t), phase(t), t.campaign.offered().some(o => o.id.startsWith('t__drain_drawn'))])
        .toEqual([undefined, ['drawn'], false]);
    });
  it('keeps what its conclusion rests on, read again after a save', async () => {
    const t = await Tiny.start(world, { horizon: [] });
    const back = PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint())));
    const kept = back.campaign.module.semantic!.find(r => r.kind === 'inference')!;
    expect(kept).toEqual(t.campaign.module.semantic!.find(r => r.kind === 'inference')!);
    expect(kept.participants.map(p => [p.role, p.id])).toEqual([['drawn from', 't__clay'],
      ['drawn from', 't__tide'], ['comes to', 't__drain']]);
  });
  it('refuses one drawn from itself, or from one fact twice, at its line', () => {
    const read = (from: string) => () => ModuleParser.parse(`Module r "r" { Discovery a "A.". Discovery b "B.".
      Inference b from ${from} "Think" says "So.". Goal true. }`);
    expect(read('a and b')).toThrow('Inference b is drawn from itself');
    expect(read('a and a')).toThrow('Inference b names a fact it is drawn from twice');
  });
});
