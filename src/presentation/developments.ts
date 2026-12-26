import type { Operator } from 'kyr-lang';
import { CreatureSchema, type Attribute, type Creature } from '../creature';
import type { ItemCatalog } from '../item-catalog';
import { Advancement } from '../rules/advancement';
import { CharacterFacts } from '../rules/character-facts';
import { Checks } from '../rules/checks';
import { CharacterSheets, type Development, type DevelopmentOption } from './character-sheet';

// A level's development: what there is to spend of it, each way with what it would change, worked out by doing it to
// a copy; and, once spent, what it made of whoever it was spent on.
export class Developments {
  // A level's development: what is left to spend, and each way of spending it with what it would change; where the
  // engine offers it now, the command that spends it (`offered`: the member's commands, by id), and where it does
  // not, why not (`why`). Only skills the world has a use for are offered (`named`): a cleric was shown "Reading the
  // dead" in a world where nothing reads it, and could not take it.
  static development(catalog: ItemCatalog, c: Creature, at: { ref?: string; offered?: Set<string>;
    opens?: Map<string, string[]>;
    named?: ReadonlySet<string>; why?: string } = {}): Development | undefined {
    const left = c.state.advances?.qualities ?? 0;
    if (!left || c.state.hp === 0) { return undefined; }
    const skills = Advancement.teachable(catalog, c).filter(s => !at.named || at.named.has(s));
    const options = [...CreatureSchema.attributes.map(q => this.quality(catalog, c, q)),
      ...skills.map(s => ({ ...this.skill(catalog, c, s), ...at.opens?.get(s) ? { opens: at.opens.get(s)! } : {} }))];
    return { left, options: options.map(o => {
      const command = `${o.kind === 'quality' ? 'raise_quality' : 'learn_skill'}(${at.ref},${o.id})`;
      return at.ref && at.offered?.has(command) ? { ...o, command } : { ...o, why: at.why ?? 'Not just now' };
    }) };
  }
  private static quality(catalog: ItemCatalog, c: Creature, q: Attribute): DevelopmentOption {
    const after = structuredClone(c);
    after.base[q]++;
    return { kind: 'quality', id: q, name: CharacterSheets.names[q], text: `${c.base[q]} → ${after.base[q]}`,
      changes: this.moved(catalog, c, after, q) };
  }
  // What a point of a quality changes, of one before it and after.
  private static moved(catalog: ItemCatalog, before: Creature, after: Creature, q: Attribute): string[] {
    const changes = CharacterSheets.compare(catalog, before, after);
    // Every check resting on the quality moves together: its modifier, before any training.
    const resting = Object.entries(Checks.qualities).filter(([id, at]) => at === q && CharacterFacts.given.skills()[id])
      .map(([id]) => id);
    const [was, now] = [before.base[q], after.base[q]].map(score => Math.floor((score - 10) / 2));
    if (resting.length && was !== now) {
      changes.push(`Checks on ${CharacterSheets.list(resting.map(id => CharacterFacts.given.skills()[id]!.name.toLowerCase()))}: `
        + `${CharacterSheets.signed(was!)} → ${CharacterSheets.signed(now!)}`);
    }
    return changes.length ? changes : ['Nothing yet: the next point after it will tell'];
  }
  private static skill(catalog: ItemCatalog, c: Creature, id: string): DevelopmentOption {
    const after = structuredClone(c), skill = CharacterFacts.given.skills()[id]!;
    after.state.skills = [...after.state.skills ?? [], id];
    return { kind: 'skill', id, name: skill.name, text: skill.description, changes: this.trained(catalog, c, after, id) };
  }
  private static trained(catalog: ItemCatalog, before: Creature, after: Creature, id: string): string[] {
    return [`A check on it: ${CharacterSheets.signed(Checks.total(catalog, before, id))} → ${CharacterSheets.signed(Checks.total(catalog, after, id))}`];
  }
  // Just spent, what it made of them, till the next thing done (done: the last act, as it was bound), and looked back
  // on. A player raised their strength, and the page it is spent on, which stays open, said nothing of it (OR-11593).
  static made(catalog: ItemCatalog, c: Creature, ref: string | undefined, done?: Pick<Operator, 'schema' | 'bindings'>):
    string | undefined {
    const { schema, bindings } = done ?? {}, what = bindings?.quality ?? bindings?.skill;
    if (!ref || bindings?.member !== ref || !what || !(schema === 'raise_quality' || schema === 'learn_skill')) {
      return undefined;
    }
    const before = structuredClone(c);
    if (schema === 'learn_skill') {
      before.state.skills = (before.state.skills ?? []).filter(s => s !== what);
      return this.told(`${CharacterFacts.given.skills()[what]!.name} taken up`,
        this.trained(catalog, before, c, what));
    }
    const quality = what as Attribute;
    before.base[quality]--;
    return this.told(`${CharacterSheets.names[quality]} is now ${c.base[quality]}`,
      this.moved(catalog, before, c, quality));
  }
  private static told(made: string, changes: string[]): string { return `${[made, ...changes].join('. ')}.`; }
}
