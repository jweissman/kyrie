import { describe, expect, it } from 'bun:test';
import { RowPerson } from '../../src/presentation/row-person';
import { ChoiceList, type Choice } from '../../src/presentation/choice-list';
import { PlayerView } from '../../src/presentation/player-view';
import type { CombatScreen } from '../../src/presentation/screen-types';
import { CombatModel } from '../../src/ui/combat-model';
import { PlaySession } from '../../src/session/play-session';
import type { Battle } from '../../src/battle';
import { QuestionMenu } from '../../src/frame/question-menu';
import { Glanced } from '../support/glanced';
import { Tiny } from '../support/tiny';

const you = 'me', gareth = 'g';
const company = (template: string, b: Record<string, string>) => RowPerson.words(template, b, { you, lone: false });
const alone = (template: string, b: Record<string, string>) => RowPerson.words(template, b, { you, lone: true });
// An act's own words said of the one who plays, by who stands in each of its places (OR-10997), its other places still
// unfilled: no name is read.
describe('a row of the one who plays', () => {
  it('leaves them out of what is their own', () => {
    for (const said of [company, alone]) {
      expect(said('Collect {find} for {recipient}', { recipient: you })).toBe('Collect {find}');
      expect(said('Gather up what lies here, for {recipient}', { recipient: you })).toBe('Gather up what lies here');
      expect(said('Have {reader} read the book\'s page of fire', { reader: you })).toBe('Read the book\'s page of fire');
      expect(said('{mk_maker}: make {mk_made} of {a} and {b}', { mk_maker: you })).toBe('Make {mk_made} of {a} and {b}');
      expect(said('Equip {tool} on {wearer}', { wearer: you })).toBe('Equip {tool}');
      expect(said('Train {student} in {lesson}', { student: you })).toBe('Train in {lesson}');
      expect(said('Stare at the gate with {m} until the brass bar lets go', { m: you }))
        .toBe('Stare at the gate until the brass bar lets go');
      expect(said('Take {cargo} from {carrier} for {recipient}', { carrier: gareth, recipient: you }))
        .toBe('Take {cargo} from {carrier}');
    }
  });
  it('says a companion\'s by name, whom it is for and who does it', () => {
    expect(company('Collect {find} for {recipient}', { recipient: gareth })).toBe('Collect {find} for {recipient}');
    expect(company('Give {cargo} to {recipient}', { carrier: you, recipient: gareth })).toBe('Give {cargo} to {recipient}');
  });
  it('says what a companion has is taken from them', () => {
    expect(company('Give {cargo} to {recipient}', { carrier: gareth, recipient: you })).toBe('Take {cargo} from {carrier}');
  });
  it('says "you" and "yourself" where they cannot be left out, by who does it to whom', () => {
    const spell = 'Have {caster} use {technique} on {recipient}';
    expect(company(spell, { caster: you, recipient: you })).toBe('Use {technique} on yourself');
    expect(company(spell, { caster: gareth, recipient: you })).toBe('Have {caster} use {technique} on you');
    expect(company(spell, { caster: you, recipient: gareth })).toBe('Use {technique} on {recipient}');
    expect(alone(spell, { caster: you, recipient: you })).toBe('Use {technique}');
    expect(company('Use {dose} on {recipient}', { carrier: you, recipient: you })).toBe('Use {dose} on yourself');
    expect(company('Use {dose} on {recipient}', { carrier: gareth, recipient: you })).toBe('Use {dose} on you');
    expect(company('Bind {fallen_one}\'s wounds', { fallen_one: you })).toBe('Bind your wounds');
    expect(company('Set {card} in {bearer}\'s {tier}', { bearer: you })).toBe('Set {card} in your {tier}');
  });
  it('says who goes first or takes the weight only where there is another to', () => {
    expect(company('Risk {trap}; {victim} goes first', { victim: you })).toBe('Risk {trap}; you go first');
    expect(alone('Risk {trap}; {victim} goes first', { victim: you })).toBe('Risk {trap}');
    expect(company('Lift {rack} clear; {lifter} takes the weight', { lifter: you }))
      .toBe('Lift {rack} clear; you take the weight');
  });
  it('says an author\'s sentence of them whole', () => {
    expect(company('Tell {c} that {w} is right, and go to the foreman', { c: gareth, w: you }))
      .toBe('Tell {c} that you are right, and go to the foreman');
    expect(company('Tell {c} that {w} is right, and go to the foreman', { c: you, w: gareth }))
      .toBe('Agree that {w} is right, and go to the foreman');
    expect(company('Have {r} speak to the bear, low, from where {r} stands', { r: you }))
      .toBe('Speak to the bear, low, from where you stand');
    expect(company('Accept the face the Concord offers, and let {who} wear it', { who: you }))
      .toBe('Accept the face the Concord offers, and wear it');
    expect(company('Bind Ithmar tighter, {binder} giving the binding their own moment', { binder: you }))
      .toBe('Bind Ithmar tighter, giving the binding your own moment');
    expect(company('Ask Father Isbister to teach {pupil} the rite', { pupil: you }))
      .toBe('Ask Father Isbister to teach you the rite');
  });
});

const yard = (n: number) => `
  Place yard "the yard" is room outdoors.
  Company party "You" of ${n} at yard.
  Kind pin_kind "a cloak pin" is treasure worth 2 weighing 1.
  Item pin "your sister's cloak pin" is pin_kind at yard.
  Goal false.`;
class Rows {
  static readonly sibyl = { name: 'Sibyl', raceId: 'human', classId: 'cleric' };
  static readonly bran = { name: 'Bran', raceId: 'human', classId: 'warrior' };
  static async start(...party: { name: string; raceId: string; classId: string }[]) {
    return Tiny.start(yard(party.length), { horizon: ['belongings', 'care'], party });
  }
  private static all(choices: readonly Choice[]): Choice[] {
    return choices.flatMap(c => [c, ...this.all(c.children ?? [])]);
  }
  static of(t: Tiny): Choice[] {
    return this.all([...ChoiceList.explore(t.screen), ...ChoiceList.pack(t.screen)].flatMap(s => s.choices));
  }
  static said(t: Tiny, command: string): string[] {
    return this.of(t).filter(c => c.command?.startsWith(command)).map(c => c.label);
  }
}
describe('the rows of a page', () => {
  it('name nobody who has come alone', async () => {
    const t = await Rows.start(Rows.sibyl), all = Rows.of(t);
    expect(all.length).toBeGreaterThan(5);
    expect(all.filter(c => /Sibyl|\b(for|to) you(rself)?\b/.test(`${c.label} ${c.note ?? ''} ${c.alone ?? ''}`))).toEqual([]);
    expect(PlayerView.choices(t.campaign).filter(r => /Sibyl/.test(r.choice.name))).toEqual([]);
  });
  it('say a companion by name and the one who plays by none, their ids and commands as they were', async () => {
    const t = await Rows.start(Rows.sibyl, Rows.bran), rows = PlayerView.choices(t.campaign).map(r => r.choice);
    const named = (id: string) => rows.find(r => r.id === id)?.name;
    expect(['1', '2'].map(n => named(`take_item(t__pin,t__member_party_${n})`))).toEqual(
      ["Collect your sister's cloak pin", "Collect your sister's cloak pin for Bran"]);
    const given = Rows.of(t).filter(c => c.command?.startsWith('transfer_item('));
    expect(given.filter(c => c.label === 'Give to Bran').length).toBeGreaterThan(0);
    const taken = given.filter(c => c.label === 'Take it from Bran');
    expect(taken.length).toBeGreaterThan(0);
    // The id of a row is made of its words before anyone is "you" in them, so that a record of play finds it still.
    expect(taken.every(c => c.id.endsWith('/0:Give to Sibyl'))).toBe(true);
    expect(Rows.of(t).filter(c => /Sibyl/.test(`${c.label} ${c.note ?? ''}`))).toEqual([]);
  });
  // The row to prepare other spells opened the caster's page and did nothing, and was one of the place's verbs at every
  // place (OR-12934): the page it opened has it, first of all that waits there.
  it('are named so on the page\'s own menu too, and the spells to prepare are the caster\'s own page\'s', async () => {
    const t = await Rows.start(Rows.sibyl, { ...Rows.sibyl, name: 'Bran' });
    const frame = Glanced.of(t.session).frame(), menu = QuestionMenu.drawn(frame, 'here', []);
    const rows = ChoiceList.all(menu.sections), labels = rows.map(c => c.label);
    expect([labels.filter(l => /spells/i.test(l)), rows.filter(c => /#prepare/.test(c.command ?? ''))]).toEqual([[], []]);
    for (const { id } of frame.screen.party) {
      const first = QuestionMenu.drawn(frame, 'company', [], { member: id });
      expect(ChoiceList.all(first.sections).filter(c => c.label === 'Prepare another spell').length).toBe(1);
      const opened = QuestionMenu.drawn(frame, 'company', [], { member: id, page: 'prepare' });
      expect([opened.page?.of, opened.page?.study]).toEqual(['prepare', 'abilities']);
    }
    expect(labels.filter(l => /Sibyl/.test(l))).toEqual([]);
  });
  it('light a torch in the dark: the player\'s own said as it is, a companion\'s by who carries it', async () => {
    const dark = yard(2).replace('is room outdoors.', 'is room underground.\n  Initially Assert unlit(yard).');
    const t = await Tiny.start(dark, { horizon: ['belongings', 'care'], party: [Rows.sibyl, Rows.bran] });
    const lights = Rows.of(t).filter(c => c.id.startsWith('light:') && !c.command?.startsWith('field_spell('))
      .map(c => c.label);
    // The brighter first, whoever carries it (Kindling).
    expect(lights).toEqual(['Bran: light a torch', 'Light a candle']);
  });
  it('and the tallies of a fight say "you" of the one who plays, a card alone called by its name (OR-10998)', async () => {
    const t = await Tiny.start(`
      Place yard "the yard" is room outdoors.
      Company party "You" of 2 at yard.
      Person goblins "the goblins" at yard { Role "raiders". Species goblin. Numbers 5. Level 1. Temperament territorial. Lair yard. }
      Goal false.`, { horizon: ['inhabitants'], party: [Rows.sibyl, Rows.bran].map(m => ({ ...m, level: 3 })) });
    const seen: CombatScreen[] = [];
    let last: Battle | undefined;
    await t.journey.fight('^Attack', b => { last = b; seen.push(CombatModel.build(b)); return PlaySession.auto(b); });
    seen.push(CombatModel.ended(last!, last!.events));
    expect([...new Set(seen.map(s => s.whose))].sort()).toEqual(expect.arrayContaining(["Bran's turn", 'Your turn']));
    expect(seen[0]!.order).toEqual(expect.arrayContaining(['You', 'Bran']));
    expect(seen.at(-1)!.cost!.join(' ')).toMatch(/^You (unhurt|hurt|badly hurt|near death|down)/);
    expect(seen.flatMap(s => [s.whose, ...s.order, ...s.cost ?? [], ...s.foes.map(f => f.intent ?? '')])
      .filter(x => /Sibyl/.test(x ?? ''))).toEqual([]);
    expect(seen[0]!.allies.map(f => f.name)).toEqual(['Sibyl', 'Bran']);
    const whom = ChoiceList.all(ChoiceList.combat(seen.find(s => s.whose === 'Your turn')!)).filter(c => c.targets?.length);
    expect(whom.filter(c => /Sibyl/.test(c.label))).toEqual([]);
  }, 30000);
});
