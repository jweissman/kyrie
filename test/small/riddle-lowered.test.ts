import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleParser, SemanticRecords, Transitions } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The transition IR's first authoring proof (BRIEF §6: "replace a hand-built riddle … with a clearer authored form,
// preserving intended history and player results"): the shrine-keeper's rite in the first hour's old woods, whose
// private flags were the hardest to read (two relations asserted from five places, read by an again and an aim), is
// now a Riddle (packages/kyr-lang/src/riddles.ts). Its hand-written form is kept as the oracle
// (test/fixtures/riddle/rite-by-hand.kyrt, as data/generation/town/woods.kyrt had it): the two lower to the same
// module, and the same walks through either leave the same history.
const woods = readFileSync('data/generation/town/woods.kyrt', 'utf8').split('\n');
const from = woods.findIndex(l => l.startsWith('  Entity {t}_rite_asks')), to = woods.findIndex(l => /^ {2}Riddle /.test(l));
const riddle = woods.slice(from, woods.indexOf('  }', to) + 1).join('\n');
const hand = readFileSync('test/fixtures/riddle/rite-by-hand.kyrt', 'utf8');
const filled = (t: string) => t.replaceAll('{{t}_priest}', 'Mother Ash').replaceAll('{t}_', '').replaceAll('{w}_', 'barrow_')
  .replaceAll('{site}', 'the barrow');
const world = (rite: string) => `Place shrine "the shrine" is room at 0, 0. Company party "You" of 1 at shrine.
  Person priest "Mother Ash" at shrine { Role "the shrine-keeper". Ancestry human. Peaceable. Pronouns she. }
  Place wood_stones "the fallen stones" is room at 5, 0.
  Entity wood_stones_known: fact "the stones". Entity barrow_named: fact "the barrow". Entity wood_door: fact "a door".
  Entity wood_mark: fact "a mark". Initially Assert established(wood_stones_known).
  Initially Assert knows(party, wood_stones_known).
  ${filled(rite)}`;
const lowered = (rite: string) => SemanticRecords.unwritten(ModuleParser.parse(`Module r "r" {\n${world(rite)}\n  Goal true.\n}`));
const walk = async (rite: string, ...steps: string[]) => {
  const t = await Tiny.start(world(rite), { horizon: [] });
  await t.play('Talk to Mother Ash', ...steps);
  return t;
};
const history = (t: Tiny) => t.campaign.history.map(e => [e.action, e.result, e.changes]);
describe('a riddle put by someone', () => {
  it('lowers to the module its hand-written form was', () => {
    expect(lowered(riddle)).toEqual(lowered(hand));
  });
  it('leaves the same history as the hand-written form, answered wrong and then again, or right', async () => {
    const wrong = ['what lies under the fallen stones', 'Say a sun, rising'];
    const [a, b] = [await walk(hand, ...wrong), await walk(riddle, ...wrong)];
    expect(history(b)).toEqual(history(a));
    expect(history(b).map(h => String(h[0]).split('(')[0])).toEqual(expect.arrayContaining(['t__rite', 't__rite_sun']));
    expect(b.journey.offers('a shut door is cut on the stones')).toBe(false);
    b.campaign.commitWorld(b.world.apply([{ kind: 'assert', call: { kind: 'call', name: 'been',
      args: ['party', 't__wood_stones'] } }]));
    await b.play('a shut door is cut on the stones');
    expect(b.journey.holds('knows', 'party', 't__barrow_named')).toBe(true);
    const right = ['what lies under the fallen stones', 'Say a door, drawn shut'];
    expect(history(await walk(riddle, ...right))).toEqual(history(await walk(hand, ...right)));
  });
  it('keeps its record: who puts it, and its states in the author\'s words', () => {
    const m = ModuleParser.parse(`Module r "r" {\n${world(riddle)}\n  Goal true.\n}`);
    const r = m.semantic!.find(s => s.kind === 'riddle')!;
    expect([r.name, r.participants, r.phases.map(p => p.said)]).toEqual(['rite', [{ role: 'put by', id: 'priest' }],
      ['not yet asked', 'asked, and not yet answered', 'answered wrong, and sent to look', 'solved']]);
  });
  it('runs as transitions in the reference: its right answer a write of what solving it gives', () => {
    const m = lowered(riddle), door = Transitions.ofOperator(m.actions.find(a => a.id === 'rite_door')!);
    expect(door.steps.filter(s => s.kind === 'write').map(s => s.kind === 'write' && `${s.change.call.name}(${
      s.change.call.args.join(', ')})`)).toEqual(['knows(actor, wood_door)', 'toldBy(actor, priest, wood_door)',
      'knows(actor, barrow_named)', 'toldBy(actor, priest, barrow_named)', 'answered_rite()']);
  });
});
