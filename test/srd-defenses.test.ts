import { Battle } from '../src/battle';
import { CreatureFidelity } from '../src/cli/srd-creature-fidelity';
import { DeepBelow } from '../src/world/deep/deep-below';
import { DeepLayouts } from '../src/world/deep/deep-layout';
import { DeepPurposes } from '../src/world/deep/deep-purposes';
import { StatBlockCheck } from '../src/canon/stat-block-check';
import { describe, expect, it } from 'bun:test';
import animals from '../data/catalog/animals.json';
import monsters from '../data/catalog/monsters.json';
import devices from '../data/catalog/devices.json';
import { Defenses, type Defense } from '../src/rules/defenses';
import { Fighting } from '../src/rules/fighting';
import { Canon } from '../src/canon/canon';
import { Content } from '../src/content';
import { Effects, type EffectContext } from '../src/effects';
import { Expressions } from '../src/rules/expressions';
import { ItemCatalog } from '../src/item-catalog';
import { CombatProjection } from '../src/combat-projection';
import type { LocalCatalog } from '../src/rules/module-kinds';
import { KindDefenses } from '../src/kind-defenses';
import { CombatTelling } from '../src/ui/combat-telling';
import type { Modifiers } from '../src/rules/modifiers';
import type { CombatEvent, Fighter } from '../src/model';
import type { Species } from '../src/rules/catalog-schema';

// Typed defenses with bypasses (the SRD adaptation briefing, §3), in their explicit order: immunity, the summed
// fraction, the best flat resistance, the best reduction the blow does not pass; then regeneration at the turn's end,
// unless harm of a kind it cannot mend struck. Each defense is crossed with an attack it holds against and one that
// passes it, and the event names what held or passed.
const physical = Canon.rules.physicalDamage;
const blow = (type: string, tags: string[] = []) => ({ amount: 15, bonus: 0, type, tags: [type, ...tags], physical });
const rows: [string, Defense[], Modifiers, ReturnType<typeof blow>, number, string][] = [
  ['immunity to fire, against fire', [{ kind: 'immunity', to: ['fire'] }], {}, blow('fire'), 0, 'immunity'],
  ['immunity to fire, against a blade', [{ kind: 'immunity', to: ['fire'] }], {}, blow('slashing'), 15, ''],
  ['immunity to fire, against true harm', [{ kind: 'immunity', to: ['all'] }], {}, blow('true'), 15, ''],
  ['fire 10, against fire', [{ kind: 'resistance', to: ['fire'], amount: 10, mode: 'flat' }], {}, blow('fire'), 5,
    'resistance'],
  ['fire 10, against cold', [{ kind: 'resistance', to: ['fire'], amount: 10, mode: 'flat' }], {}, blow('cold'), 15, ''],
  ['fire 10 and 5, the best holds', [{ kind: 'resistance', to: ['fire'], amount: 10, mode: 'flat' },
    { kind: 'resistance', to: ['fire'], amount: 5, mode: 'flat' }], {}, blow('fire'), 5, 'resistance'],
  ['half fire (a fraction), against fire', [], { resistances: { fire: 0.5 } }, blow('fire'), 7, ''],
  ['half fire (a fraction), against a blade', [], { resistances: { fire: 0.5 } }, blow('slashing'), 15, ''],
  ['10/silver, against steel', [{ kind: 'reduction', amount: 10, unless: ['silver'] }], {}, blow('slashing',
    ['manufactured']), 5, 'reduction'],
  ['10/silver, against silver', [{ kind: 'reduction', amount: 10, unless: ['silver'] }], {}, blow('slashing',
    ['silver', 'manufactured']), 15, 'passed:silver'],
  ['10/silver, against fire (a reduction turns blows)', [{ kind: 'reduction', amount: 10, unless: ['silver'] }], {},
    blow('fire'), 15, ''],
  ['10/magic, against a spell', [{ kind: 'reduction', amount: 10, unless: ['magic'] }], {}, blow('bludgeoning',
    ['spell', 'magic']), 15, 'passed:magic'],
  ['5/bludgeoning, against a club', [{ kind: 'reduction', amount: 5, unless: ['bludgeoning'] }], {},
    blow('bludgeoning'), 15, 'passed:bludgeoning'],
  ['5/bludgeoning, against a spear', [{ kind: 'reduction', amount: 5, unless: ['bludgeoning'] }], {},
    blow('piercing'), 10, 'reduction'],
  ['10/silver beside Orsino\'s reduction 3, silver passes the ten, the three holds', [{ kind: 'reduction', amount: 10,
    unless: ['silver'] }], { damageReduction: 3 }, blow('slashing', ['silver']), 12, 'passed:silver'],
];
describe('each defense, against an attack it holds and one that passes it', () => {
  it.each(rows)('%s', (...[, defenses, modifiers, hit, amount, account]) => {
    const m = Defenses.mitigate(hit, modifiers, defenses);
    expect(m.amount).toBe(amount);
    const said = [...(m.guarded ?? []).map(g => g.defense), ...(m.bypassed ?? []).map(b => `passed:${b.by}`)];
    if (account) { expect(said).toContain(account); } else { expect(m.guarded ?? []).toEqual([]); }
  });
});

// The old mitigation, as it was before defenses (Fighting.mitigate at 1733c9e4): the oracle the translated canon must
// agree with, blow for blow, for every creature the catalogs have.
const before = (blow: { amount: number; type: string; bonus: number }, r: Record<string, number>, dr: number) => {
  const { amount, type, bonus } = blow;
  let damage = Math.max(0, amount + bonus);
  if (type === 'true') { return damage; }
  const resistance = (r.all ?? 0) + (r[type] ?? (physical.includes(type) ? r.physical ?? 0 : 0));
  if (resistance > 0) { damage = Math.floor(damage * (1 - Math.min(1, resistance))); }
  else if (resistance < 0) { damage = Math.floor(damage * (1 + Math.abs(resistance))); }
  return Math.max(0, damage - dr);
};
const written = { ...animals.species, ...monsters.species, ...devices.devices } as unknown as Record<string, Species>;
describe('the old resistances, translated to defenses as the canon loads', () => {
  it('give every kind the fractions its record wrote, and no other defense', () => {
    for (const [id, raw] of Object.entries(written)) {
      if (raw.variantOf || raw.defenses) { continue; }
      expect([id, Defenses.fractions(Canon.creature(id).defenses)]).toEqual([id, raw.resistances ?? {}]);
      expect(Canon.creature(id).resistances).toBeUndefined();
    }
  });
  it('mitigate every blow of a table the same as before, for every kind', () => {
    const content = new Content('defenses-before'), types = [...Canon.rules.damageTypes];
    let compared = 0;
    // Every kind but those that state typed defenses of their own (the unicorn), which had none before.
    for (const id of Object.keys(written).filter(id => !Canon.creature(id).requires && Canon.isSpecies(id)
      && !written[id]!.defenses)) {
      const f = content.creature(id, id, 'goblins'), m = Effects.modifiers(f), defenses = KindDefenses.of(f);
      // Its summed fractions are what they were: its kind's, translated, are its record's (above).
      // Compare the legacy oracle on the same element, including both spellings of electricity.
      const old = { ...m.resistances };
      if (old.lightning !== undefined) { old.electric ??= old.lightning; }
      if (old.electric !== undefined) { old.lightning ??= old.electric; }
      for (const type of types) {
        for (const [amount, bonus] of [[0, 0], [1, 0], [7, 2], [15, 0], [40, -3]] as const) {
          const now = Fighting.mitigate(amount, type, { bonus, defender: m, physical, defenses }).amount;
          expect([id, type, amount, now]).toEqual([id, type, amount, before({ amount, type, bonus }, old,
            m.damageReduction ?? 0)]);
          compared++;
        }
      }
    }
    expect(compared).toBeGreaterThan(5000);
  });
});
// Regeneration is a defense read at the end of its holder's turn: it mends unless harm of a kind it cannot mend
// struck it since (a troll and fire). A kind declared for this spec alone, as a module declares its own.
describe('regeneration', () => {
  const catalog = ItemCatalog.of({ species: { t_troll: { ...Canon.creature('wolf'), name: 'Troll',
    defenses: [{ kind: 'regeneration', amount: 5, stoppedBy: ['fire', 'acid'] }], source: { kyr: true } } } } as LocalCatalog);
  const content = new Content('regeneration'), expressions = new Expressions('regeneration');
  const trollOf = (): Fighter => {
    const creature = content.createCreature(catalog, 'troll', { raceId: 't_troll' });
    const troll = CombatProjection.fighter(catalog, creature, 'goblins');
    troll.name = 'the troll'; troll.hp = troll.maxHp = 40;
    return troll;
  };
  const turn = (troll: Fighter): CombatEvent[] => {
    const events: CombatEvent[] = [];
    Effects.turnEnd(troll, { fighters: [troll], turn: 1, events, content, abilities: [], retreat: false,
      location: null, expressions } as EffectContext);
    return events;
  };
  it('mends a blade\'s harm and not fire\'s, and the telling says what stopped it', () => {
    const troll = trollOf();
    const context = { fighters: [troll], turn: 1, events: [] as CombatEvent[], content, abilities: [], retreat: false,
      location: null, expressions, source: { id: 'trap', kind: 'trap' } } as EffectContext;
    Effects.damage(troll, { amount: 12, type: 'slashing' }, context);
    const hurt = troll.hp;
    expect(turn(troll).some(e => e.type === 'heal' && e.amount === 5)).toBe(true);
    expect(troll.hp).toBe(Math.min(troll.maxHp, hurt + 5));
    Effects.damage(troll, { amount: 6, type: 'fire' }, context);
    // It may burn besides (fire's own condition, at its turn's end); it does not mend.
    const burned = troll.hp, stopped = turn(troll);
    expect(troll.hp).toBeLessThanOrEqual(burned);
    expect(stopped.filter(e => e.type === 'heal')).toEqual([expect.objectContaining({ amount: 0, stoppedBy: 'fire' })]);
    const told = CombatTelling.exchanges(stopped, { combatants: [troll], turn: 1, actor: '', outcome: null });
    expect(told.map(t => t.text).join(' ')).toContain('The fire stops the troll\'s mending.');
    // While it burns, its burning is fire at each turn's end, and it does not mend; put out, it mends again.
    expect(turn(troll).filter(e => e.type === 'heal')).toEqual([expect.objectContaining({ stoppedBy: 'fire' })]);
    troll.statuses = [];
    expect(turn(troll).some(e => e.type === 'heal' && e.amount === 5)).toBe(true);
  });
});

describe('the telling names what passed a guard', () => {
  it('says silver passed it, and what a flat resistance turned', () => {
    const state = { combatants: [{ id: 'u', name: 'the unicorn', team: 'goblins' } as Fighter], turn: 1, actor: '',
      outcome: null };
    const hit = (modifiers: object): CombatEvent => ({ type: 'damage', turn: 1, actor: 'x', target: 'u', rolled: 9,
      amount: 9, hp: 30, damageType: 'slashing', modifiers: { bonus: 0, resistance: 0, reduction: 0, ...modifiers } });
    const passed = CombatTelling.exchanges([hit({ bypassed: [{ defense: 'reduction', amount: 10, by: 'silver' }] })], state);
    expect(passed[0]!.text).toContain('Silver passes the unicorn\'s guard.');
    const turned = CombatTelling.exchanges([hit({ guarded: [{ defense: 'resistance', amount: 10, to: 'cold' }] })], state);
    expect(turned[0]!.text).toContain('The unicorn turns 10 of the slashing.');
  });
});

describe('hydras', () => {
  const content = new Content('flooded halls');
  it('heals before acting and rolls one bite per head at any rank', () => {
    const names = ['five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
    for (const [i, name] of names.entries()) {
      const heads = i + 5, kind = 'chimera/' + name + '_headed_hydra';
      for (const rank of [1, 17]) {
        const hydra = content.creature(kind, 'hydra', 'goblins', rank);
        expect(CreatureFidelity.row(kind, hydra).grades).toEqual({
          structural: 'pass', resolution: 'pass', identity: 'proved' });
        const hero = content.character('warrior', 'hero', 'fighters');
        hero.hp = hero.maxHp = 999;
        hydra.hp = 5;
        const b = new Battle({ id: 'pool', combatants: [hydra, hero], abilities: Content.abilities }, kind);
        if (b.state.actor === 'hero') { b.step(b.legalCommands().find(c => c.ability === 'wait')!); }
        expect(b.state.actor).toBe('hydra');
        expect(b.events.filter(e => e.type === 'heal')).toMatchObject([
          { actor: 'hydra', target: 'hydra', amount: heads + 10, hp: heads + 15 }]);
        b.step(b.legalCommands().find(c => c.ability === 'melee')!);
        expect(b.events.filter(e => e.type === 'attack' && e.actor === 'hydra')).toHaveLength(heads);
      }
    }
  });
  it('caps healing at full health and leaves a fallen hydra down', () => {
    const actor = content.creature('chimera/five_headed_hydra', 'hydra', 'goblins');
    const context: EffectContext = { actor, fighters: [actor], turn: 1, events: [], content,
      abilities: [], retreat: false, location: null };
    actor.hp -= 2;
    KindDefenses.fastHeal(actor, context);
    expect(actor.hp).toBe(actor.maxHp);
    KindDefenses.fastHeal(actor, context);
    actor.hp = 0;
    KindDefenses.fastHeal(actor, context);
    expect(actor.hp).toBe(0);
    expect(context.events).toMatchObject([{ type: 'heal', amount: 2 }]);
    expect(StatBlockCheck.validDefenseAmount({ kind: 'fastHealing', amount: 0 })).toBe(false);
  });
  it('keeps printed hit points separate from rolling seven Hit Dice', () => {
    const raceId = 'chimera/seven_headed_hydra';
    expect(content.creature(raceId, 'seven', 'goblins').maxHp).toBe(77);
    const rolls = Array.from({ length: 6 }, (_, i) =>
      content.createCreature(ItemCatalog.canon, 'h' + i, { raceId, hitPoints: 'rolled' }).base.maxHp);
    expect(new Set(rolls).size).toBeGreaterThan(1);
    expect(rolls.every(n => n >= 45 && n <= 108)).toBe(true);
    expect(StatBlockCheck.refused({ listedHp: 77 })).toHaveLength(1);
  });
  it('draws the five-headed hydra as a warden in the flooded halls', () => {
    const key = 'pool-13', purpose = DeepBelow.extend(DeepPurposes.of(DeepPurposes.order[0]!)!, key);
    const layout = DeepLayouts.make(purpose, 'bd', key);
    const keeper = DeepBelow.wardens(purpose, layout, key).find(k => k.warden.species === 'chimera/five_headed_hydra');
    expect(keeper?.warden.count).toBe(1);
    expect(DeepBelow.lines(purpose, layout, key).join('\n')).toContain('the five-headed hydra');
  });
});
