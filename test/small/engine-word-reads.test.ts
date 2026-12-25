import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { VoiceContext } from '../../src/narrative/voice-context';
import { EngineWordReads } from '../../scripts/engine-word-reads';
import { EngineWordFamilies } from '../../scripts/engine-word-families';
import { Ratchets } from '../../scripts/ratchet-ledger';
import { Content } from '../../src/content';
import { MechanicsText } from '../../src/presentation/mechanics-text';
import { SpellLines } from '../../src/presentation/spell-lines';
import { ChoiceWording } from '../../src/presentation/choice-wording';
import { ChoiceFight } from '../../src/ui/choice-fight';
import { WaresStacked } from '../../src/ui/wares-stacked';
import type { Odds } from '../../src/rules/checks';
import type { Amount } from 'kyr-lang';
import { TradeModel } from '../../src/presentation/trade-model';
import { SceneModel } from '../../src/presentation/scene';
import type { TargetRow } from '../../src/presentation/screen-types';

// The engine's reads of meaning from words (OR-9547; doc/architecture/mission-22/beta/engine-word-reads.md): every
// read the page's census's patterns catch in EngineWordReads.folders is classed (semantic
// inference, formatting, diagnostics, a catalog's own words; and, named outside them, the engine's own protocol and
// what is no read of words at all), each by its file and its own text with its family and why. The semantic reads only
// fall (ratchets.json), family by family, each moved to a field the layer that knows it sets.
describe('the engine\'s reads of words', () => {
  it('are each classed, and every class names a read still there', () => {
    const reads = EngineWordReads.reads();
    expect(reads.filter(r => !r.class).map(r => `${r.at}: ${r.line}`)).toEqual([]);
    const stale = EngineWordFamilies.reads.filter(([file, read, family]) =>
      !reads.some(r => r.at.startsWith(`${file}:`) && read.test(r.line) && r.family === family));
    expect(stale.map(([file, read]) => `${file} ${String(read)}`)).toEqual([]);
    for (const family of new Set(EngineWordFamilies.reads.map(r => r[2]))) {
      expect(EngineWordFamilies.families[family]).toBeDefined();
    }
  });
  it('infer no more of play from words than they did', () => {
    const now = EngineWordReads.limits();
    const kept = Ratchets.group('engine-word-reads');
    expect(Object.entries(now).filter(([family, n]) => n > (kept[family] ?? 0))).toEqual([]);
    expect(now.semantic + now.escaped + now.wide).toBe(EngineWordReads.count().semantic);
  });
  it('recognizes a fellow by the member before and after joining the company', async () => {
    const t = await Tiny.start(`
      Place inn "The inn" is room.
      Company party "You" of 1 at inn.
      Person wat "Wat" at inn { Peaceable. }
      Person false_traveller "Gil, the miller" at inn { Peaceable. }
      Initially Assert fellow(member_wat_person). Initially Assert willing(wat, party).
      Goal false.`, { horizon: ['inhabitants'] });
    const bond = (who: string) => VoiceContext.bond(t.campaign, who, 'party');
    expect(bond('t__false_traveller')).toBe('stranger');
    expect(bond('t__wat')).toBe('fellow');
    await t.play('Ask Wat to join');
    expect(t.world.one('joinedAs', 't__member_wat_person')).toBe('t__wat');
    expect(bond('t__wat')).toBe('fellow');
  });
  it('folds only actual purchases into the merchant who offers them, even with misleading words', () => {
    const buy = { key: 'b', label: 'For Nesta', does: 'buy_item', binds: { merchant: 'wat', find: 'rope' } };
    const merchant: TargetRow = { id: 'wat', name: 'Wat', kind: 'person',
      acts: [{ key: 'goods', label: 'Wares', children: [buy] }] };
    const rope: TargetRow = { id: 'rope', name: 'Rope', kind: 'thing',
      acts: [{ key: 'stock', label: 'For sale', children: [buy] }] };
    const use = { key: 'u', label: 'Buy from Wat', does: 'use_item' };
    expect([...TradeModel.laid({ people: [merchant], things: [rope] })]).toEqual(['rope']);
    expect(TradeModel.laid({ people: [merchant], things: [{ ...rope, acts: [...rope.acts, use] }] }).size).toBe(0);
    expect(TradeModel.laid({ people: [{ ...merchant, id: 'dai' }], things: [rope] }).size).toBe(0);
    expect(SceneModel.waiting('wait_for_light')).toBe(true);
    expect(SceneModel.waiting('waiter_serves')).toBe(false);
  });
  it('catch escaped command patterns in both tests and captures', () => {
    for (const line of ['/^go\\([^,]+,([^)]+)\\)$/.exec(r.does)', '/^attack\\(/.test(r.choice.id)']) {
      expect(EngineWordReads.caught(line)).toBe(true);
      expect(EngineWordReads.escaped.test(line)).toBe(true);
    }
    expect(EngineWordReads.escaped.test('/^sell_/.test(command)')).toBe(false);
  });
  it('catch a read by its form, whatever it is a read of', () => {
    for (const line of ['if (below && /sing/.test(along)) { return \'hall\'; }', 'what.startsWith(\'level \') ? 1 : 0',
      'return !!id && [...id.matchAll(/([A-Za-z0-9]+)__/g)].some(m => charge.has(m[1]!));', 'a.name.replace(/^.*__/, \'\')',
      'return [`${foe}__arrives`, `${foe}_wanders`].includes(p);', 'i.chapter && aim.startsWith(`${i.id}__`)']) {
      expect(EngineWordReads.caught(line)).toBe(true);
    }
    expect(EngineWordReads.caught('return list.includes(id) && world.test(when);')).toBe(false);
  });
  it('still catch a read of words, of each class, where one is written', () => {
    for (const line of ['SpeechTurns.spans(line).some(s => s.quoted)', 'text.matchAll(quote)', 'if (/inn\\b|tavern/.test(words)) {', 'return a.command?.startsWith(\'take_pile(\');',
      'return /[.!?]$/.test(said) ? said : `${said}.`;', 'c.id.startsWith(\'travel:\')']) {
      expect(EngineWordReads.caught(line)).toBe(true);
    }
  });
});

// The sample family moved (24 December): a value read back from words the engine made, each now the value itself. The
// deleted readings are kept here as the oracle the fields are held equal to.
describe('a value the engine made, read as the value, never back from its words', () => {
  it('says a harm that grows with the caster\'s level, by its amount (every ability\'s, as its words had said)', () => {
    const amounts = Content.abilities.flatMap(a => a.effects.flatMap(e => e.kind === 'damage'
      ? [(e as { amount?: Amount }).amount] : [])).filter((x): x is Amount => !!x);
    expect(amounts.length).toBeGreaterThan(50);
    const worded = (a: Amount) => /per|to /.test(MechanicsText.amount(a, SpellLines.actor).replace(/ \([^()]*\)$/, ''));
    expect(amounts.filter(a => MechanicsText.scales(a) !== worded(a)).map(a => a.kind === 'literal' ? a.value
      : a.expression)).toEqual([]);
    expect(amounts.some(a => MechanicsText.scales(a))).toBe(true);
  });
  it('leads a check whose failure is a fight only where its odds are sure or likely, by the odds', () => {
    const odds: (Odds | undefined)[] = ['sure', 'likely', 'even', 'unlikely', 'beyond', undefined];
    for (const failed of [true, false]) {
      for (const o of odds) {
        const name = `Talk them round${o ? ` · ${ChoiceWording.chances[o]}` : ''} · one try`;
        const r = { failed, danger: 'grave', text: '' } as Parameters<typeof ChoiceFight.risky>[0];
        expect(ChoiceFight.risky(r, o)).toBe(!failed || !/ · (sure|likely)\b/.test(name));
      }
    }
  });
  it('hears a hard fight as likely won only where the same fight met would be said so (OR-10431)', () => {
    const heard = (odds: [number, number]) => ChoiceFight.of({ id: 'draw_out', schema: 'draw_out' } as never,
      { foe: 'band' }, () => ({ danger: 'hard', text: 'as met', odds }))?.text;
    expect(heard([0.75, 1])).toBe('By the sound of it, you would likely beat what is in there, but you could fall.');
    expect(heard([0.6, 0.75])).toBe('By the sound of it, you could beat what is in there, but it could go against you.');
  });
  // A band's word failed sets it on the company, which is no kinder a fight than striking first (OR-11176: a stope's
  // goblins could be lost to on the word, and were more than could be taken on the attack beside it).
  it('reckons a failed word\'s fight no kinder than the same band struck at', () => {
    const said = (on: string, struck: string) => ChoiceFight.of({ id: 'talk_round', schema: 'talk_round' } as never,
      { failing: { band: 'band', now: true } }, (_, assault) => ({ danger: assault ? on : struck, text: '' }) as never)?.danger;
    expect([said('grave', 'deadly'), said('deadly', 'grave'), said('fair', 'grave'), said('fair', 'hard')])
      .toEqual(['deadly', 'deadly', 'grave', undefined]);
  });
  it('counts identical wares on a shelf as they are stacked', () => {
    const ware = (name: string, note?: string) => ({ id: name, name, kind: 'thing', ...note ? { note } : {} }) as
      unknown as TargetRow;
    const rows = WaresStacked.of([ware('a torch', 'for sale'), ware('a rope', 'for sale'), ware('a torch', 'for sale'),
      ware('a torch'), ware('a torch', 'for sale')]);
    expect(rows.map(r => [r.name, r.note])).toEqual([['a torch', 'for sale ×3'], ['a rope', 'for sale'],
      ['a torch', undefined]]);
  });
});
