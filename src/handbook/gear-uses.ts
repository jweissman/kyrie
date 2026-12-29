import { parseAbility, type ArenaAbility } from 'kyr-lang';
import { Canon } from '../canon/canon';
import { Conditions } from '../ports/conditions';
import { EffectShadows } from '../ports/effects';
import { MechanicsText } from '../presentation/mechanics-text';
import type { ItemKind } from '../rules/catalog-schema';
import { Checks } from '../rules/checks';
import { OutsideFight } from '../rules/outside-fight';
import { RegionSights } from '../world/region-sights';
import type { CanonItemReader } from './catalog';
import { GearAsks, type GearAsk } from './gear-asks';
import { HandbookText } from './text';

// One use of a kind of thing: what a player does with it, what limits it, and what does it (a field of its record and
// the rule that reads the field, or the file that asks for it by name).
export interface GearUse { by: string; use: string; limits: string[]; rule: string }

// What a kind of thing is for, and what governs it, as its entry in the encyclopedia tells them (the owner, 29
// December: "they should each have some use in the game, and some rules or limitations that govern them (which should
// be spelled out and readable in the encyclopedia)"; OR-13536). Each use is a capability, told by one line of words for
// every kind that has it, with its numbers read from the record and the rules that do it: nothing is written of a thing
// beside them, so that an entry cannot say more than the game does. A limit is short, one sentence each
// (scripts/book-repetition counts a clause of five words told by three entries or more).
export class GearUses {
  // How a line of a use begins, none of which is a bare property (a pack's six more): what heads an entry's rules as
  // its use (EncyclopediaEntry.rulesNamed).
  static readonly said = new RegExp('^(?:Used|Lit|Filled|Burns|Enough for|Helps|Strikes|Serves|A ration|With it|Some|One'
    + '|Eaten|From a height|Carried, it shows)\\b');
  static of(id: string, i: ItemKind, items: CanonItemReader): GearUse[] {
    const used = this.effect(i);
    return [...this.lit(id, i, used, items), ...this.burns(i, items), ...this.aids(id, i), ...this.tool(i),
      ...this.serves(i, items), ...this.carries(i), ...this.worn(i),
      ...this.shows(id, i), ...this.used(i, used), ...this.tries(id),
      ...this.asked(id)];
  }
  // The lines of them, as an entry sets them: a use and its limits, one paragraph each.
  static lines(uses: readonly GearUse[]): string[] { return uses.map(u => [u.use, ...u.limits].join(' ')); }
  private static effect(i: ItemKind): ArenaAbility | undefined {
    if (!i.use) { return undefined; }
    try { return parseAbility('use', 'Use', i.use, EffectShadows.verb()); } catch { return undefined; }
  }
  // How long a light laid by a use burns, if it lays one; read from the condition, which brings light.
  private static light(used: ArenaAbility | undefined): string | undefined {
    const e = used?.effects.find(e => e.kind === 'apply' && !!Conditions.of(e.status)?.grants?.includes('light'));
    return e?.kind === 'apply' ? MechanicsText.duration(e.duration, e.clock) : undefined;
  }
  // A light burned by itself (a torch, a candle), or in a lamp (oil: what some kind's `fuel` names).
  private static lit(id: string, i: ItemKind, used: ArenaAbility | undefined, items: CanonItemReader): GearUse[] {
    const lasts = this.light(used);
    if (!lasts) { return []; }
    const lamps = items.ids.filter(k => items.definition(k)?.fuel === id).map(k => items.definition(k)!.name);
    const rule = `the catalog's use (${i.use}); belongings.kyr's ${lamps.length ? 'light_lamp' : 'light_item'}`;
    return lamps.length ? [{ by: 'light', use: `Burns ${lasts} in a ${this.either(lamps)}.`,
      limits: ['Then it is spent.', 'By itself it lights nothing.'], rule }]
      : [{ by: 'light', use: `Lit, it gives light and a flame for ${lasts}.`,
        limits: ['Then it is spent.', 'Put out early, what is left is lost.'], rule }];
  }
  private static burns(i: ItemKind, items: CanonItemReader): GearUse[] {
    const fuel = i.fuel ? items.definition(i.fuel) : undefined, lasts = fuel && this.light(this.effect(fuel));
    return fuel ? [{ by: 'light', use: `Filled and lit, it gives light and a flame for ${lasts}.`,
      limits: [`Each filling spends a ${fuel.name.toLowerCase()}, and without one it is dark.`],
      rule: 'the catalog\'s fuel; belongings.kyr\'s light_lamp' }] : [];
  }
  // An ordinary thing's direct use, for anyone. What must be worn to help is so by its slot (PartyCapabilities.ready).
  private static aids(id: string, i: ItemKind): GearUse[] {
    if (!i.aids?.length) { return []; }
    const rope = i.aids.includes('climbing') && !i.serves?.includes('rope') && GearAsks.all.alone('rope');
    return [{ by: `aids ${i.aids.join(', ')}`,
      use: `Enough for ${this.named(i.aids)} wherever that is asked, with +${Checks.toolBonus} to the check.`,
      limits: ['It needs no training.', ...i.slot ? ['It helps only while worn.'] : [], ...rope ? ['It is no rope.'] : []],
      rule: 'the catalog\'s aids; PartyCapabilities.aid, Checks.bonus' }];
  }
  // A professional's tool.
  private static tool(i: ItemKind): GearUse[] {
    return i.tool?.length ? [{ by: `a tool of ${i.tool.join(', ')}`,
      use: `Helps one trained in ${this.named(i.tool)} (+${Checks.toolBonus} to the check).`,
      limits: ['The untrained gain nothing.'], rule: 'the catalog\'s tool; PartyCapabilities.tool, Checks.bonus' }] : [];
  }
  // What it does the work of, where that is asked for by name (passages.kyr's meets); a pot by the meal's own rule.
  private static serves(i: ItemKind, items: CanonItemReader): GearUse[] {
    return (i.serves ?? []).map(need => this.service(need, items.definition(need)));
  }
  private static service(need: string, kind: ItemKind | undefined): GearUse {
    if (need === 'cooking') {
      return { by: 'cooking', use: `A ration cooked in it lasts the company ${GearAsks.all.cooked} hours longer.`,
        limits: ['A second adds nothing.'], rule: 'needs.kyr\'s meal, care.kyr\'s rest_meal' };
    }
    const rule = 'the catalog\'s serves; passages.kyr\'s meets';
    return kind ? { by: `serves as ${need}`, use: `Serves wherever ${MechanicsText.an(kind.name.toLowerCase().replace(/s$/, ''))} is asked for.`,
      limits: ['It is kept.'], rule }
      : { by: `serves for ${need}`, use: `Strikes the ${need.replaceAll('_', ' ')} that a thing to be lit wants.`,
        limits: ['It gives no light.'], rule };
  }
  private static carries(i: ItemKind): GearUse[] {
    return i.carries ? [{ by: 'carries', use: `Its bearer carries ${i.carries} more before the weight slows them.`,
      limits: ['A second adds nothing.'], rule: 'the catalog\'s carries; Burden.capacity' }] : [];
  }
  // A garment, by what it does for its wearer (a cloak against the cold); a thing of power says its own (item).
  private static worn(i: ItemKind): GearUse[] {
    const does = i.slot && ['gear', 'tool'].includes(i.category) ? MechanicsText.modifiers(i.modifiers ?? {}) : [];
    return does.length ? [{ by: 'worn', use: `Worn, ${does.join(', ')}.`, limits: ['In the pack it does nothing.'],
      rule: 'the catalog\'s modifiers; Items.expose' }] : [];
  }
  // A map, which charts the hex it is carried in; and the glass, which sees farther from a height in clear weather.
  private static shows(id: string, i: ItemKind): GearUse[] {
    const haze = RegionSights.haze;
    return [...i.charts ? [{ by: 'charts', use: 'Carried, it shows the places and the ways of the land you are in.',
      limits: ['It shows no other.'], rule: 'the catalog\'s charts; HexView' }] : [],
    ...id === RegionSights.glass ? [{ by: 'far sight', use: 'From a height you have climbed, it shows what lies past the edge of sight.',
      limits: [`Not in ${haze.slice(0, -1).join(', ')} or ${haze.at(-1)} weather.`], rule: 'RegionSights.lines' }] : []];
  }
  // Any other use: thrown at a foe, swallowed, laid on a wound; for a fight alone where it relieves nobody out of one.
  private static used(i: ItemKind, used: ArenaAbility | undefined): GearUse[] {
    if (!i.use || this.light(used)) { return []; }
    if (i.food) {
      return [{ by: 'food', use: 'Eaten, it is the company\'s meal for a day, and no ration is spent.',
        limits: ['Spent in one use.'], rule: 'the catalog\'s food; belongings.kyr\'s eat_item' }];
    }
    const times = i.charges ?? 1, relief = OutsideFight.relief(used);
    return [{ by: relief ? 'used' : 'used in a fight', use: `Used: ${HandbookText.use(i.use)}.`,
      limits: [...relief || !used ? [] : ['Only in a fight.'], times > 1 ? `It holds ${times} uses.` : 'Spent in one use.'],
      rule: `the catalog's use (${i.use.replace(/\.$/, '')})` }];
  }
  // What it is tried with (a bar to pry with, a pole to prod with): each try's own words, and what its act refuses.
  private static tries(id: string): GearUse[] {
    return GearAsks.all.tries(id).map(t => ({ by: t.verb, use: `With it you can ${t.does.toLowerCase()}.`,
      limits: [`${[t.once ? 'Once to each' : '', t.light ? 'never in the dark' : ''].filter(Boolean).join(', ')}.`],
      rule: `probing.kyr's needs(${t.verb}, ${id})` }));
  }
  // Asked for by name: by the ways and the things of the country, or by a story a life may meet.
  private static asked(id: string): GearUse[] {
    const all = GearAsks.all.of(id), here = all.filter(a => !a.tale), told = all.some(a => a.tale);
    const ways = here.filter(a => a.by === 'way'), done = here.filter(a => a.by === 'change' || (a.by === 'act' && a.as));
    return [...ways.length ? [{ by: 'a way', use: `${this.kinds(ways)} for one.`, limits: ['It is kept.'],
      rule: this.files(ways) }] : [],
    ...done.length ? [{ by: 'a change', use: this.changes(id, done), rule: this.files(done),
      limits: [done.some(a => a.spent) ? 'It is spent there.' : 'It is kept.'] }] : [],
    ...told && !here.length ? [{ by: 'a story', use: 'Some tales want one.', limits: ['Nothing else does.'],
      rule: this.files(all) }] : []];
  }
  private static files(of: GearAsk[]): string { return [...new Set(of.map(a => a.file))].slice(0, 3).join(', '); }
  // One of the changes or acts that want it, in its own words, with no name in them to be filled: one that says the
  // thing's own name before one that does not, and then the shortest.
  private static changes(id: string, of: GearAsk[]): string {
    const name = id.split('_').pop()!.replace(/s$/, '');
    const whole = [...new Set(of.map(a => a.as!))].filter(a => !/[{}]/.test(a))
      .sort((a, b) => a.length - b.length || a.localeCompare(b));
    const said = whole.find(a => a.toLowerCase().includes(name)) ?? whole[0];
    return said ? `Some things want one: ‘${said}’.` : 'Some things want one.';
  }
  // The ways that want it, by the two kinds most often met: "Some climbs and shafts ask".
  private static kinds(ways: GearAsk[]): string {
    const count = new Map<string, number>();
    for (const w of ways) { count.set(w.as!, (count.get(w.as!) ?? 0) + 1); }
    if (ways.length === 1) { return `One ${ways[0]!.as} asks`; }
    return `Some ${[...count].sort(([a, m], [b, n]) => n - m || a.localeCompare(b)).slice(0, 2)
      .map(([k]) => /s$/.test(k) ? k : `${k}s`).join(' and ')} ask`;
  }
  private static either(names: string[]): string { return names.map(n => n.toLowerCase()).join(' or a '); }
  private static named(skills: string[]): string {
    return skills.map(k => Canon.skills[k]?.name.toLowerCase() ?? k).join(' and ');
  }
}
