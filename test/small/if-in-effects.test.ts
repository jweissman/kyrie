import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ModuleCompiler, ModuleParser, ModuleWriter, type Module } from 'kyr-lang';

// `If` beyond an act's consequences (OR-1841, after OR-1333's first slice): a guard on a change in a Rule's changes,
// an Event's `then`, a Promise's effects and a Topic's `On discuss`, read as the rule fires (the event comes, the
// promise is kept or broken, the topic is put), before any of its changes are made; and several changes under one
// condition, `If <condition> { … }`, read once before them all, in any of them and in an act's. It does what the
// ladders the corpus wrote for want of it do (OR-1842: 42 pairs of rules split on one condition and its not): a latch
// set by an act and two rules answering it. Each reaches the same world as its ladder; a guard is bound as its rule
// is; it is written back as it was read; and one that reads what a change above it writes, outside its own block, is
// refused where it is written.
const yard = (lit: boolean, rest: string) => `Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Relation lit(entity). Relation peering(group). Relation heard(group). Measure owls(group).
  Entity lamp: entity "the lamp".
  ${lit ? 'Initially Assert lit(lamp).' : ''}
  Action peer(actor: group) "Peer into the hedge" {
    Requires at(actor, yard) and not peering(actor).
    On success { Assert peering(actor). }
  }
  ${rest}
  Goal false.`;
const ladder = `Rule peer_lit when peering(party) and not heard(party) and lit(lamp) {
    Assert heard(party).
  }
  Rule peer_dark when peering(party) and not heard(party) and not lit(lamp) {
    Assert heard(party). Increase owls(party) by 2. Retract lit(lamp).
  }`;
const guarded = `Rule peer when peering(party) and not heard(party) {
    Assert heard(party).
    If not lit(lamp), Increase owls(party) by 2.
    If not lit(lamp), Retract lit(lamp).
  }`;
const block = `Rule peer when peering(party) and not heard(party) {
    Assert heard(party).
    If not lit(lamp) { Increase owls(party) by 2. Retract lit(lamp). }
  }`;
const event = `Event peer when peering(party) "An owl calls." then {
    If not lit(lamp) { Increase owls(party) by 2. Retract lit(lamp). }
    Assert heard(party).
  }`;
const state = (t: Tiny) => [...t.world.related('t__heard').map(r => `heard ${r.args[0]}`),
  ...t.world.related('t__lit').map(r => `lit ${r.args[0]}`),
  `owls ${t.world.number({ kind: 'call', name: 't__owls', args: ['party'] })}`].sort();
const played = async (lit: boolean, rest: string) => {
  const t = await Tiny.start(yard(lit, rest), { horizon: [], unread: true });
  await t.play('Peer into the hedge');
  return state(t);
};
const read = (body: string): Module => ModuleParser.parse(`Module t "t" { ${body} }`);

describe('If in a rule\'s changes, an event\'s, a promise\'s and a topic\'s', () => {
  for (const lit of [true, false]) {
    it(`reaches what the ladder of two rules reaches, the lamp ${lit ? 'lit' : 'dark'}`, async () => {
      const was = await played(lit, ladder);
      expect(was).toContain(lit ? 'owls 0' : 'owls 2');
      for (const rest of [guarded, block, event]) { expect(await played(lit, rest)).toEqual(was); }
    });
  }
  for (const was of [true, false]) {
    it(`turns a toggle either way, a condition and its not one choice, it ${was ? 'held' : 'did not'}`, async () => {
      const toggle = `Rule turn when peering(party) and not heard(party) {
        Assert heard(party). If lit(lamp), Retract lit(lamp). If not lit(lamp), Assert lit(lamp).
      }`;
      expect(await played(was, toggle)).toEqual(was ? ['heard party', 'owls 0'] : ['heard party', 'lit t__lamp', 'owls 0']);
    });
  }
  it('is bound as its rule is: a guard on the rule\'s variable reads what each binding gives it', async () => {
    const each = `Relation watcher(group). Initially Assert watcher(party).
      Rule peer when peering(?g) and watcher(?g) and not heard(?g) {
        Assert heard(?g). If not lit(lamp), Increase owls(?g) by 2. If heard(?g), Increase owls(?g) by 10.
      }`;
    // The guard on heard(?g) is read before its rule's changes, so the heard written above it is not yet so.
    expect(() => read(yard(false, each))).toThrow(/Rule peer: its guard "If heard\(\?g\)" reads heard/);
    expect(await played(false, each.replace('If heard(?g), Increase owls(?g) by 10.', ''))).toEqual(
      ['heard party', 'owls 2']);
  });
  it('is told by a topic only where its guard holds', async () => {
    const topic = `Person hon "Honoria" at yard { Role "the cook". Ancestry human. Peaceable. Pronouns she. }
      Entity owl_seen: fact "An owl sits in the hedge.".
      Topic hon_owl with hon "Ask Honoria about the hedge" when true {
        Says "'Owls,' says Honoria.".
        On discuss { If not lit(lamp), Assert knows(actor, owl_seen). Assert heard(actor). }
      }`;
    for (const lit of [true, false]) {
      const t = await Tiny.start(yard(lit, topic), { horizon: [],
        party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }], unread: true });
      await t.perform('talk_to(party,t__hon,t__yard)');
      await t.perform(t.campaign.offered().find(a => /^Ask Honoria about the hedge/.test(a.name))!.id);
      const knows = t.world.test({ kind: 'call', name: 'knows', args: ['party', 't__owl_seen'] });
      const told = t.world.test({ kind: 'call', name: 'toldBy', args: ['party', 't__hon', 't__owl_seen'] });
      expect([knows, told]).toEqual([!lit, !lit]);
      expect(state(t)).toContain('heard party');
    }
  });
  it('carries a promise\'s guard into the rules it is kept and broken by', () => {
    const promise = `Entity hon: group "Honoria". Promise lamp_kept "to keep the lamp lit" to hon
      kept when heard(party) { If lit(lamp), Increase owls(party) by 1. }
      broken when owls(party) > 5 "The lamp is out." { If not lit(lamp) { Assert heard(party). Retract peering(party). } }.`;
    const module = read(yard(false, promise));
    const rule = (id: string) => module.rules!.find(r => r.id === id)!.effects.filter(c => c.when);
    expect(rule('lamp_kept_kept').map(c => ModuleWriter.change(c))).toEqual(['If lit(lamp), Increase owls(party) by 1.']);
    expect(rule('lamp_kept_broken').map(c => ModuleWriter.change(c))).toEqual(
      ['If not (lit(lamp)), Assert heard(party).', 'If not (lit(lamp)), Retract peering(party).']);
  });
  it('is written back as it was read', () => {
    for (const rest of [guarded, block, event]) {
      const once = read(yard(false, rest)), written = ModuleWriter.write(once), again = ModuleParser.parse(written);
      expect(once.rules!.some(r => r.effects.some(c => c.when))).toBe(true);
      expect(again.rules).toEqual(once.rules);
      // (A company's place is written twice, as before: Initially at its place and its own.)
      const rules = (text: string) => text.slice(text.indexOf('  Rule'), text.indexOf('  Initially'));
      expect(rules(ModuleWriter.write(again))).toBe(rules(written));
    }
  });
  it('reads a block\'s guard once, before its changes, and refuses one that reads what a change above writes', () => {
    // Under one guard, a change may write what the guard reads: the latch of a block, `If not done { Assert done. … }`.
    const latch = 'Rule r when true { If not heard(party) { Assert heard(party). Increase owls(party) by 1. } }';
    expect(() => read(yard(false, latch))).not.toThrow();
    expect(() => read(yard(false, latch.replace('{ If not', '{ If not heard(party), Assert heard(party). If not')
      .replace('{ Assert heard(party). Increase', '{ Increase')))).not.toThrow();
    // Above it, outside its block, it is refused, at the rule (as in an act's consequences: OR-1333).
    const above = 'Rule r when true { Assert heard(party). If not heard(party) { Increase owls(party) by 1. } }';
    for (const parse of [(t: string) => ModuleParser.whole(t), (t: string) => ModuleParser.parse(t)]) {
      expect(() => parse(`Module t "t" {\n${yard(false, above)} }`))
        .toThrow(/^Line 11, col 3: Rule r: its guard "If not \(heard\(party\)\)" reads heard, which a change above/);
    }
    for (const [what, text] of [['Event e', `Event e when true "Owls." then { ${above.slice(18, -2)} }`],
      ['Topic t', `Topic t with party "Ask" when true { Says "x". On discuss { ${above.slice(18, -2)} } }`],
      ['Promise p', `Promise p "to" to party kept when true broken when false "x." { ${above.slice(18, -2)} }.`]]) {
      expect(() => read(yard(false, text!))).toThrow(new RegExp(`${what}: its guard .* reads heard, which a change above`));
    }
    // A condition and its not, one after the other, are one choice: the toggle each branch of which writes what the
    // other reads (thrume's breath, written as a pair of rules for want of it). Apart, they are refused.
    const toggle = 'Rule r when true { If heard(party), Retract heard(party). If not heard(party), Assert heard(party). }';
    expect(() => read(yard(false, toggle))).not.toThrow();
    expect(() => read(yard(false, toggle.replace('If not heard(party), Assert', 'Assert lit(lamp). If not heard(party), Assert'))))
      .toThrow(/Rule r: its guard "If not \(heard\(party\)\)" reads heard, which a change above/);
    // Read through a query, it is refused as the module is checked, at the query's call.
    const asked = `Module one "One" {
  Kind group. Entity party: group "you". Relation heard(group). Measure owls(group). Query rested(g: group) means heard(g).
  Rule r when true { Assert heard(party). If rested(party), Increase owls(party) by 1. }
  Goal false.
}`;
    expect(() => new ModuleCompiler().validate(ModuleParser.parse(asked.replace('Assert heard(party). ', ''))))
      .not.toThrow();
    for (const module of [ModuleParser.whole(asked), ModuleParser.parse(asked)]) {
      expect(() => new ModuleCompiler().validate(module))
        .toThrow(/^Line 3, col 46: Rule r: its guard "If rested\(party\)" reads heard, which a change above it/);
    }
  });
});
