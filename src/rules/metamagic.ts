import { SummonChoices } from './summon-choices';
import { SpellModes } from './spell-modes';
import { Caches, type Amount, type ArenaAbility, type Effect } from 'kyr-lang';
import type { Creature } from '../creature';
import type { Fighter } from '../model';
import { AbilityIndex } from './ability-index';
import { Repertoire } from './repertoire';
import { Amounts } from './amounts';

const feats = {
  extend_spell: { prefix: 'Extended', extra: 1, rule: 'Double the spell’s duration.' },
  empower_spell: { prefix: 'Empowered', extra: 2, rule: 'Increase rolled damage and healing by half, rounding down.' },
  maximize_spell: { prefix: 'Maximized', extra: 3, rule: 'Take the highest roll for damage and healing.' },
};
type Feat = keyof typeof feats;
type Spell = { id?: string; spell?: { level: number } };
type Form = { original: string; feat: Feat };
type Bearer = Pick<Fighter, 'traits' | 'abilities' | 'innate' | 'stock' | 'abilitySources'>;

// One choice for this cast. The name of the command survives replay. The book, save, turning and caster level
// still see the original spell. Only the slot, the affected amounts and the words for this casting change.
export class Metamagic {
  static readonly feats: readonly string[] = Object.keys(feats);
  private static feat(id: string): id is Feat { return Object.hasOwn(feats, id); }
  // What a form's id says, asked several times of everything one could do at every look at it: it never changes.
  private static weigh(id: string): number { return 2 * Caches.text(id) + 64; }
  private static readonly read = Caches.make<string, { form?: Form; original: string }>({ name: 'forms of spells read',
    layer: 'runtime', scope: 'process', weigh: Metamagic.weigh, most: 4096 });
  private static of(id: string): { form?: Form; original: string } {
    let had = this.read.get(id);
    if (!had) {
      const at = id.indexOf('__'), feat = id.slice(0, at);
      const form = at > 0 && this.feat(feat) ? { feat, original: id.slice(at + 2) } : undefined;
      this.read.set(id, had = { form, original: form?.original ?? SpellModes.base(id) ?? id });
    }
    return had;
  }
  static form(id?: string): Form | undefined { return id && id.indexOf('__') > 0 ? this.of(id).form : undefined; }
  static verify(id: string, actor?: Bearer, free?: boolean) {
    if ((this.form(id) || SpellModes.base(id)) && (!actor || free || !this.choices(actor).includes(id))) {
      throw new Error('Only a learned spell and a held feat can be combined');
    }
  }
  static slot(a: Spell): number {
    const form = a.spell && this.form(a.id);
    return (a.spell?.level ?? 0) + (form ? feats[form.feat].extra : 0);
  }
  static original(id: string): string { return id.indexOf('__') > 0 ? this.of(id).original : id; }
  // Only one's own spells. Books and creatures never learn a second copy, even after a fight.
  static choices(f: Bearer): string[] {
    const ids = SpellModes.choices(f.abilities).filter(id => {
      const base = SpellModes.base(id)!;
      return !f.innate?.includes(base) && !f.stock?.[base] && !f.abilitySources?.[base];
    });
    for (const feat of f.traits ?? []) {
      if (!this.feat(feat)) { continue; }
      for (const id of f.abilities) {
        if (!f.innate?.includes(id) && !f.stock?.[id] && !f.abilitySources?.[id]) { ids.push(feat + '__' + id); }
      }
    }
    return ids;
  }
  static repertoire(base: ArenaAbility[], fighters: readonly Fighter[]): ArenaAbility[] {
    if (!fighters.some(f => f.traits?.some(t => this.feat(t)) || f.abilities.some(SpellModes.has))) { return base; }
    const wanted = new Set(fighters.flatMap(f => this.choices(f))), key = [...wanted].join(' ');
    const kept = AbilityIndex.of(base).repertoires, had = kept.get(key);
    if (had) { return had; }
    const forms: ArenaAbility[] = [];
    for (const id of wanted) {
      const cast = this.find(base, id);
      if (cast && !AbilityIndex.find(base, id)) { forms.push(cast); }
    }
    const list = forms.length ? [...base, ...forms] : base;
    if (kept.size >= this.most) { kept.clear(); }
    kept.set(key, list); AbilityIndex.of(list).shared = true;
    return list;
  }
  private static readonly most = 64;
  static find(all: readonly ArenaAbility[], id: string): ArenaAbility | undefined {
    const form = this.form(id), index = AbilityIndex.of(all);
    if (index.castings.has(id)) { return index.castings.get(id); }
    if (!form) {
      const mode = SpellModes.find(all, id);
      if (mode) { index.castings.set(id, mode); }
      return mode;
    }
    const a = index.byId.get(form.original)?.a;
    if (!a?.spell) { return; }
    const cast = this.make(a, form.feat);
    index.castings.set(id, cast);
    return cast;
  }
  // A level's choice may come when the slots are spent. Count those ready after rest.
  static offers(id: string, c: Creature): boolean {
    if (!this.feat(id)) { return true; }
    const slots = c.base.maxSlots ?? [], known = [...c.base.abilities, ...c.state.learnedAbilities ?? []];
    return known.some(spell => {
      const cast = this.find(Repertoire.given.abilities(), id + '__' + spell);
      return cast && slots.slice(this.slot(cast) - 1).some(n => n > 0);
    });
  }
  private static make(a: ArenaAbility, feat: Feat): ArenaAbility | undefined {
    if (!a.spell || a.world || a.uses !== undefined
      || (SpellModes.has(a.id) && a.id !== 'polymorph' && !SummonChoices.has(a.id)
        && !a.effects.some(e => e.count && e.target === 'enemy'))
      || a.spell.sustain || a.spell.zoneDuration
      || this.form(a.id) || a.spell.level + feats[feat].extra > 9) { return; }
    // A stun or burn left behind by an instant of harm is no duration for Extend.
    if (feat === 'extend_spell' && (a.spell.concentrate || a.spell.instantaneous || Repertoire.given.extendable?.(a.id) === false
      || a.effects.some(e => !['apply', 'remove', 'summon'].includes(e.kind)))) { return; }
    const effects = a.effects.map(e => this.changed(e, feat));
    if (effects.every((e, i) => a.effects[i] === e)) { return; }
    return { ...a, id: feat + '__' + a.id, name: feats[feat].prefix + ' ' + a.name, effects,
      description: [a.description, feats[feat].rule].filter(Boolean).join(' ') };
  }
  private static changed(e: Effect, feat: Feat): Effect {
    if (feat === 'extend_spell') {
      if (e.kind === 'apply' && e.clock === 'until-removed') { return e; }
      if ((e.kind !== 'apply' && e.kind !== 'summon') || e.duration === undefined) { return e; }
      const d = e.duration;
      const duration = typeof d === 'number' ? 2 * d : Amounts.of('2 * (' + Amounts.text(d) + ')');
      return { ...e, duration };
    }
    if (e.kind === 'random' || e.kind === 'cycle') {
      const effects = e.effects.map(part => this.changed(part, feat));
      return effects.some((part, i) => e.effects[i] !== part) ? { ...e, effects } : e;
    }
    if (e.kind !== 'damage' && e.kind !== 'heal' && e.kind !== 'drain') { return e; }
    const amount = this.adjust(e.amount, feat);
    if (e.kind === 'damage' && e.against) {
      const other = this.adjust(e.against.amount, feat);
      if (other !== e.against.amount) { return { ...e, amount, against: { ...e.against, amount: other } }; }
    }
    return amount === e.amount ? e : { ...e, amount };
  }
  private static adjust(n: Amount, feat: Feat): Amount {
    const maximum = Amounts.maximum(n);
    if (maximum === n || feat === 'maximize_spell') { return maximum; }
    return Amounts.of('floor((' + Amounts.text(n) + ') * 3 / 2)');
  }
}
