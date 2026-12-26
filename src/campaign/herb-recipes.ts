import { Bestiary } from '../ports/bestiary';
import { type Instance, ModuleWriter } from 'kyr-lang';
import type { ItemCatalog } from '../item-catalog';

// Remedies of what grows (the owner, 6 November: the plants' uses, so that what is gathered can be made into
// something, without a second item system): a herb good for healing laid on with bandages makes a herb poultice; one
// good as medicine, steeped with healing herbs, a minor potion of healing; one that purifies, boiled with healing
// herbs, an antidote. Each a recipe of the making rules (data/rules/making.kyr), a mender's work that can spoil, made
// for every herb a world holds. The authored recipes (steeped willow, dandelion tisane) stand beside them.
export class HerbRecipes {
  static readonly by: [string, string, string, string][] = [
    ['healing', 'bandages', 'herb_poultice', 'laid on with a bandage'],
    ['medicine', 'herbs', 'minor_healing_potion', 'steeped with healing herbs'],
    ['purification', 'herbs', 'antidote', 'boiled down with healing herbs']];
  static declare(instance: Instance, catalog: ItemCatalog) {
    const module = instance.module;
    if (!module.relations.some(r => r.name === 'takes')) { return; }
    const kinds = new Set(module.entities.filter(e => e.type === 'itemkind').map(e => e.id));
    let authored: Set<string> | undefined;
    // What each yields is by its id (the canon's: a plant that yields itself yields <id>_gathered).
    for (const p of Object.values(Bestiary.plants)) {
      const herb = p.yields;
      if (!herb || !kinds.has(herb)) { continue; }
      for (const [use, aid, made, how] of HerbRecipes.by.filter(([u]) => (p.uses ?? []).includes(u))) {
        if ((authored ??= HerbRecipes.pairs(instance)).has(`${herb},${aid}`)) { continue; }
        HerbRecipes.recipe(instance, { herb, name: p.name.toLowerCase(), use, aid, made, how }, catalog);
      }
    }
  }
  // The two kinds an authored recipe already takes (steeped willow: willow bark and herbs), so no second recipe of the
  // same two is offered beside it under the same name.
  private static pairs(instance: Instance): Set<string> {
    const first = HerbRecipes.facts(instance, 'takes'), second = HerbRecipes.facts(instance, 'takesWith');
    return new Set([...first].flatMap(([r, k]) => second.has(r) ? [`${k},${second.get(r)}`] : []));
  }
  private static facts(instance: Instance, name: string): Map<string, string> {
    const facts = new Map<string, string>();
    for (const { kind, call } of instance.module.initial) {
      if (kind === 'assert' && call.name === name) { facts.set(call.args[0]!, call.args[1]!); }
    }
    return facts;
  }
  private static recipe(instance: Instance, r: { herb: string; name: string; use: string; aid: string; made: string;
    how: string }, catalog: ItemCatalog) {
    const module = instance.module, id = `${r.herb}_${r.use}`;
    for (const kind of [r.aid, r.made]) {
      if (!module.entities.some(e => e.id === kind)) {
        module.entities.push({ id: kind, type: 'itemkind', name: catalog.find(kind)?.name ?? kind });
      }
    }
    module.entities.push({ id, type: 'recipe', name: `${r.name} ${r.how}` });
    module.initial.push(...[['takes', id, r.herb], ['takesWith', id, r.aid], ['makes', id, r.made], ['remedy', id]]
      .map(([name, ...args]) => ({ kind: 'assert' as const, call: ModuleWriter.call(name!, ...args) })));
  }
}
