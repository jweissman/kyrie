import { WhyCommand } from '../../src/cli/why-command';
import { PlaySession } from '../../src/session/play-session';
import { Journey } from '../../src/session/journey';
import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleParser, SemanticRecords, Transitions, type TransitionTrace } from 'kyr-lang';
import { JoinOrder } from '../../src/campaign/join-order';
import { CountryCache } from '../../src/campaign/country-cache';
import { StartSnapshots } from '../../src/session/start-snapshots';
import { Tiny } from '../support/tiny';
import { KyrTemplates } from '../../src/world/kyr-template';

// The transition IR's first authoring proof (BRIEF §6: "replace a hand-built riddle … with a clearer authored form,
// preserving intended history and player results"): the shrine-keeper's rite in the first hour's old woods, whose
// private flags were the hardest to read (two relations asserted from five places, read by an again and an aim), is
// now a Riddle (packages/kyr-lang/src/riddles.ts). Its hand-written form is kept as the oracle
// (test/fixtures/riddle/rite-by-hand.kyrt, as data/generation/town/woods.kyrt had it): the two lower to the same
// module, and the same walks through either leave the same history.
const woods = KyrTemplates.whole(readFileSync('data/generation/town/woods.kyrt', 'utf8')).split('\n');
const from = woods.findIndex(l => l.startsWith('  Entity {t}_rite_asks')), to = woods.findIndex(l => /^ {2}Riddle /.test(l));
const riddle = woods.slice(from, woods.indexOf('  }', to) + 1).join('\n');
const hand = readFileSync('test/fixtures/riddle/rite-by-hand.kyrt', 'utf8');
// The aim the shrine-keeper's question sets: as the woods write it now, by the riddle's phase (OR-4917), and as it was
// written by hand, by the riddle's own flags.
const aim = woods.find(l => l.startsWith('  Objective {t}_wood_answer'))!;
const aimByHand = '  Objective {t}_wood_answer when {t}_rite_put(party) and not {t}_rite_doubted(party) and not knows(party, '
  + '{w}_named) until knows(party, {w}_named) toward {t}_priest "x".';
const filled = (t: string) => t.replaceAll('{{t}_priest}', 'Mother Ash').replaceAll('{t}_', '').replaceAll('{w}_', 'barrow_')
  .replaceAll('{site}', 'the barrow');
const world = (rite: string) => `Place shrine "the shrine" is room. Company party "You" of 1 at shrine.
  Person priest "Mother Ash" at shrine { Role "the shrine-keeper". Ancestry human. Peaceable. Pronouns she. }
  Place wood_stones "the fallen stones" is room.
  Entity wood_stones_known: fact "the stones". Entity barrow_named: fact "the barrow". Entity wood_door: fact "a door".
  Entity wood_mark: fact "a mark". Initially Assert established(wood_stones_known).
  Initially Assert knows(party, wood_stones_known).
  ${filled(rite)}`;
const lowered = (rite: string) => SemanticRecords.unwritten(ModuleParser.parse(`Module r "r" {\n${world(rite)}\n  Goal true.\n}`));
const walk = async (rite: string, ...steps: string[]) => {
  const t = await Tiny.start(world(rite), { horizon: [], unread: true });
  await t.play('Talk to Mother Ash', ...steps);
  return t;
};
const history = (t: Tiny) => t.campaign.history.map(e => [e.action, e.result, e.changes]);
describe('a riddle put by someone', () => {
  it('traces the answer after a portable save from the question to the solution', async () => {
    const t = await walk(riddle, 'what lies under the fallen stones');
    const checkpoint = t.session.checkpoint();
    expect(checkpoint.save.module.semantic).toBeUndefined();
    const source = checkpoint.save.module.declarations!.find(d => d.input.kind === 'riddle')!;
    expect(source.input.spec).not.toHaveProperty('transitions');
    expect(source).not.toHaveProperty('phases');
    const resumed = PlaySession.resume(JSON.parse(JSON.stringify(checkpoint)));
    expect(resumed.campaign.module.semantic).toEqual(t.campaign.module.semantic);
    await Journey.of(resumed, true).play('Say a door, drawn shut');
    await t.play('Say a door, drawn shut');
    const lineage = resumed.campaign.history.at(-1)?.lineage;
    expect(lineage).toEqual(t.campaign.history.at(-1)?.lineage);
    const event = resumed.campaign.history.at(-1)!;
    const report = await WhyCommand.report(Journey.of(resumed), event, resumed.campaign.history.length - 1);
    expect(report.find(l => l.includes('advanced: rite'))).toMatch(/put -> solved, written at .+:\d+$/);
    expect(lineage?.advanced).toEqual([{ record: 'riddle:t/rite', from: 'put', to: 'solved' }]);
  });
  it('keeps its source and phases in compiled starts and countries, outside the player save', async () => {
    const t = await Tiny.start(world(riddle), { horizon: [] });
    const files = new Map<string, string>(), store = { content: 'rite',
      read: async (key: string) => files.get(key),
      write: async (key: string, text: string) => { files.set(key, text); } };
    const records = t.campaign.module.semantic;
    expect(records?.some(r => r.kind === 'riddle' && r.phases.length && r.span?.file)).toBe(true);
    expect(t.session.checkpoint().save.module.semantic).toBeUndefined();
    t.campaign.joins.slot('later', 2, JoinOrder.joined(t.campaign));
    await StartSnapshots.keep('shrine', t.session, store);
    const countries = new CountryCache(store);
    countries.keep('shrine', t.campaign);
    await countries.written();
    const opened = await StartSnapshots.take('shrine', store);
    const country = await new CountryCache(store).take('shrine', async () => []);
    for (const campaign of [opened?.campaign, country?.campaign]) {
      expect(campaign).toBeDefined();
      expect(campaign!.module.semantic).toEqual(records);
      expect(campaign!.module.semantic).not.toBe(records);
      expect(campaign!.save().module.semantic).toBeUndefined();
      const was = JoinOrder.joined(campaign!), extra = { ...records![0]!, id: 'riddle:later' };
      const module = { ...was.module, semantic: [...was.module.semantic!, extra] };
      const joined = campaign!.joins.place('later', was, was, { module, campaign: was.definition,
        own: { ...module, semantic: [extra] } });
      expect(joined.module.semantic?.map(r => r.id)).toEqual([...records!.map(r => r.id), extra.id]);
    }
  });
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
  // The aim reads the riddle's phase by name (OR-4917): `{t}_rite(put)`, lowered to the phase its record says (asked,
  // and not yet answered), so that no author names the flags the form keeps for itself; it holds exactly when the
  // hand-written aim over those flags held, asked, answered wrong, and answered right.
  it('is read by its phase in an aim, which holds as the aim over its flags held', async () => {
    expect(aim).toMatch(/when \{t\}_rite\(put\) and not knows\(party, \{w\}_named\) until /);
    expect(aim).not.toMatch(/_rite_put|_rite_doubted/);
    const holds = async (rite: string, objective: string, ...steps: string[]) => {
      const t = await Tiny.start(world(`${rite}\n${filled(objective)}`), { horizon: [] });
      const o = t.world.module.objectives!.find(x => x.id.endsWith('wood_answer'))!;
      const before = t.world.test(o.when, {});
      await t.play('Talk to Mother Ash', ...steps);
      return [before, t.world.test(o.when, {})];
    };
    for (const steps of [['what lies under the fallen stones'],
      ['what lies under the fallen stones', 'Say a sun, rising'],
      ['what lies under the fallen stones', 'Say a door, drawn shut']]) {
      expect(await holds(riddle, aim, ...steps)).toEqual(await holds(hand, aimByHand, ...steps));
    }
    expect(await holds(riddle, aim, 'what lies under the fallen stones')).toEqual([false, true]);
  });
  it('keeps its record: who puts it, and its states in the author\'s words', () => {
    const m = ModuleParser.parse(`Module r "r" {\n${world(riddle)}\n  Goal true.\n}`);
    const r = m.semantic!.find(s => s.kind === 'riddle')!;
    expect([r.name, r.participants, r.phases.map(p => p.said)]).toEqual(['rite', [{ role: 'put by', id: 'priest' }],
      ['not yet asked', 'asked, and not yet answered', 'answered wrong, and sent to look', 'solved']]);
  });
  // Lowered through the IR's own steps (OR-4918): each act a transition of writes, the recall one transition of two
  // means (by its check, or otherwise), kept on the riddle's record; the Operators the host runs are made from them
  // (Transitions.operator), and read back (Transitions.ofOperator) they are the same steps.
  it('lowers its acts to the transition IR\'s own steps, the recall a choice of means', () => {
    const m = ModuleParser.parse(`Module r "r" {\n${world(riddle)}\n  Goal true.\n}`);
    const ts = m.semantic!.find(s => s.kind === 'riddle')!.transitions!;
    expect(ts.map(t => [t.id, t.source.form, t.steps.map(s => s.kind).join(' ')])).toEqual([
      ['rite', 'Riddle', 'write write write write'], ['rite_sun', 'Riddle', 'write write write write'],
      ['rite_door', 'Riddle', 'write write write write write'], ['rite_hand', 'Riddle', 'write write write write'],
      ['rite_recall', 'Riddle', 'choice'], ['rite_again', 'Riddle', 'write write write write write']]);
    const recall = ts.find(t => t.id === 'rite_recall')!.steps[0]!;
    expect(recall.kind === 'choice' && recall.means.map(x => [x.label, x.when.kind === 'call' && x.when.name,
      x.steps.length])).toEqual([['resolved', 'check', 2], ['otherwise', false, 2]]);
    // Read back, the same steps: a topic's latch (asked once, answered) is its transition's own last step (OR-4923),
    // and its declaration adds nothing after it.
    const last = ts.map(t => {
      expect(Transitions.ofOperator(m.actions.find(a => a.id === t.id)!).steps).toEqual(t.steps);
      const step = t.steps.at(-1)!;
      return step.kind === 'write' ? `${step.change.kind} ${step.change.call.name}` : step.kind;
    });
    expect(last).toEqual(['assert receipt', 'assert answered_rite', 'assert answered_rite', 'assert answered_rite',
      'choice', 'assert receipt']);
  });
  it('runs as transitions in the reference: its right answer a write, its recall by the host\'s check either way',
    async () => {
      const m = lowered(riddle), door = Transitions.ofOperator(m.actions.find(a => a.id === 'rite_door')!);
      expect(door.steps.filter(s => s.kind === 'write').map(s => s.kind === 'write' && `${s.change.call.name}(${
        s.change.call.args.join(', ')})`)).toEqual(['knows(actor, wood_door)', 'toldBy(actor, priest, wood_door)',
        'knows(actor, barrow_named)', 'toldBy(actor, priest, barrow_named)', 'answered_rite()']);
      const t = await walk(riddle, 'what lies under the fallen stones');
      const recall = Transitions.ofOperator(t.world.module.actions.find(a => a.id.endsWith('rite_recall'))!);
      const site = t.where()!, args = { actor: 'party', site };
      const [right, wrong] = [true, false].map(ok => Transitions.run(t.world, recall, args, { check: () => ok })
        .trace) as [TransitionTrace, TransitionTrace];
      expect([right.outcome, right.means, wrong.outcome, wrong.means])
        .toEqual(['committed', 'resolved', 'committed', 'otherwise']);
      expect(right.changes.some(c => c.includes('barrow_named'))).toBe(true);
      expect(wrong.changes.some(c => c.includes('rite_doubted'))).toBe(true);
      expect(() => Transitions.run(t.world, recall, args)).toThrow("is the host's to make");
    });
});
