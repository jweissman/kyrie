import tongues from 'languages';
import data from '../../../data/generation/history/arts.json';
import { Draw } from '../land/draw';
import { DeepPurposes } from '../deep/deep-purposes';
import { Terrain } from '../land/terrain';
import { RegionLand } from '../region-land';
import { Atlases, type Atlas } from '../land/atlas';
import type { Naming } from '../land/land-names';
import { WorkPlans, type WorkPlan } from './work-plans';
import { Wearing } from './wearing';

interface Art {
  epithet: string; self: [string, string][]; terrains: Record<string, number>; plans: string[]; craft: string;
  belief: string; fates: string[]; said: string[]; modifiers: string[];
  // What its works hold for whoever finds it: Orsino's treasure, common and rich.
  treasure: { common: string[]; rich: string[]; great?: string[] };
}
// The people who first made things in a region: by what art, what they held true, and how they ended.
export interface Makers { art: string; epithet: string; self: Naming; craft: string; belief: string; fate: string;
  said: string[] }
// The kingdom that came after them and made use of what they left, and how it fell.
export interface Successors { name: string; gloss: string; kind: string; were: string; made: string; fall: string;
  fallen: string }
// What a later kingdom built, and what it left: the plan its works follow, the words its names are made of, and
// its treasure.
interface Kind { id: string; were: string; made: string; plans: string[]; modifiers: string[];
  treasure: { common: string[]; rich: string[]; great?: string[] } }
// One of the makers' works, or the later kingdom's: its plan, where it stands, the name cut over it (the makers' in
// the old tongue, the kingdom's in the folk's), and the name the folk have worn it down to.
export interface Work { id: string; plan: string; art: string; cell: number; zone?: string; part?: number;
  old: Naming; worn: string; later?: boolean; great?: boolean; deep?: boolean; imperial?: boolean }
export interface History { makers: Makers[]; successors: Successors; works: Work[] }

// A region's past, as far as it shows in the land: the makers whose works stand in it, placed where their art would
// put them (a cistern under a hill by a river, towers on the heights, barrows along the bounds), the kingdom that came
// after them, and what the folk say now. The first makers are the region's own, drawn by its terrain; a second
// people left a work or two of their own.
export class Histories {
  static readonly arts = data.arts as unknown as Record<string, Art>;
  static readonly kinds = data.successors.kinds as unknown as Kind[];
  private static readonly plans = new Map<string, WorkPlan>();
  static add(plan: WorkPlan): WorkPlan {
    this.plans.set(plan.id, plan);
    return plan;
  }
  static register(text: string): WorkPlan {
    const plan = WorkPlans.parse(text);
    this.plans.set(plan.id, plan);
    return plan;
  }
  static plan(id: string): WorkPlan {
    const plan = this.plans.get(id);
    if (!plan) { throw new Error(`No work plan ${id}`); }
    return plan;
  }
  // Which makers' works a region holds is its own, by its land; what each people called themselves and how they
  // ended, and the kingdom that came after them, are its world's (drawn from `world`), the same in every region. Its
  // works are not called what works elsewhere in the world already are (`taken`).
  // The makers' arts are drawn by the kind of country, or given (a country of the strategic atlas: see StrategicAtlas).
  static make(key: string, terrain: string, atlas: Atlas,
    at: { world?: string; taken?: string[]; arts?: string[] } = {}): History {
    const draw = new Draw(`${key}:history`), names: string[] = [], world = at.world ?? key;
    const first = at.arts?.[0] ?? this.art(draw, terrain);
    const second = at.arts ? at.arts[1] : this.art(draw, terrain, first);
    const makers = [first, ...second ? [second] : []]
      .map(art => this.makers(art, new Draw(`${world}:history:${art}`), names));
    const successors = this.successors(new Draw(`${world}:history:successors`)), works: Work[] = [];
    const taken: number[] = [];
    names.push(successors.name, ...at.taken ?? []);
    for (const [i, maker] of makers.entries()) {
      const plans = this.arts[maker.art]!.plans.filter(p => this.plans.has(p) && !this.plans.get(p)!.great);
      for (const id of i === 0 ? plans : plans.slice(0, 1)) {
        for (let n = 0; n < (i === 0 ? this.plan(id).count ?? 1 : Math.min(2, this.plan(id).count ?? 1)); n++) {
          const same = works.filter(w => w.plan === id).map(w => w.cell);
          const work = this.work(atlas, { plan: this.plan(id), key: `${key}:work:${works.length}`, taken, names, same });
          if (work) { works.push({ ...work, id: `w${works.length + 1}` }); }
        }
      }
    }
    // What the kingdom after them built here, and left when it fell: two of the kinds of work it made, its own kind
    // the likelier.
    const kind = this.kinds.find(k => k.id === successors.kind);
    const plans = (kind?.plans ?? []).filter(p => this.plans.has(p)).map((p, i) => [p, i ? 1 : 2] as const);
    for (let n = 0; n < 2 && plans.length; n++) {
      const id = draw.weighted(plans), same = works.filter(w => w.plan === id).map(w => w.cell);
      plans.splice(plans.findIndex(([p]) => p === id), 1);
      const work = this.work(atlas, { plan: this.plan(id), key: `${key}:work:${works.length}`, taken, names, same });
      if (work) { works.push({ ...work, id: `w${works.length + 1}`, later: true }); }
    }
    // The greatest of the first makers' works here, deep in the wild country, where the folk do not go.
    const great = [...this.plans.values()].find(p => p.great && p.art === makers[0]!.art);
    const work = great && this.work(atlas, { plan: great, key: `${key}:work:great`, taken, names, same: [] });
    if (work) { works.push({ ...work, id: `w${works.length + 1}`, great: true }); }
    // The deep site of the first of its makers whose art goes down (a mine, a waterworks): near enough a settlement
    // to be talked of there, far enough that nobody goes.
    const deepPlan = DeepPurposes.order.filter(art => makers.some(m => m.art === art))
      .map(art => [...this.plans.values()].find(p => p.deep && p.art === art)).find(p => p);
    const deep = deepPlan && this.work(atlas, { plan: deepPlan, key: `${key}:work:deep`, taken, names, same: [] });
    if (deep) { works.push({ ...deep, id: `w${works.length + 1}`, deep: true }); }
    // What the Empire left in every country (arts.json, imperial): drawn last, so that nothing drawn before moves.
    // Numbered apart (e1, e2…) so that the ids of what a scenario generates after the works do not move, and drawn
    // against copies of the cells and names taken so far, so that no town, road or work is named or placed anew.
    for (const [n, id] of data.imperial.plans.filter(p => this.plans.has(p)).entries()) {
      const work = this.work(atlas, { plan: this.plan(id), key: `${key}:work:imperial:${id}`, taken: [...taken], names: [...names],
        same: [] });
      if (work) { works.push({ ...work, id: `e${n + 1}`, imperial: true }); }
    }
    return { makers, successors, works };
  }
  // The art of a region's makers, weighed by its terrain; another than one already drawn.
  private static art(draw: Draw, terrain: string, not?: string): string {
    const entries = Object.entries(this.arts).filter(([id, art]) => id !== not && (art.terrains[terrain] ?? 0) > 0)
      .map(([id, art]) => [id, art.terrains[terrain]!] as const);
    return draw.weighted(entries);
  }
  // Who made what is of an art: the country's own makers of it, or, of an art its history has not (what lies under its
  // old woods: FirstDeep), a people named as they are, by no name its history has. Their halls had been told as made by
  // the first of the country's makers: stone sung whole by the Stone-Singers, and dressed by the Water-Wardens on the
  // marks at its door (the impatient presser's v3-11, P59 and P130; OR-13438).
  static of(history: History, art: string, world: string): Makers {
    return history.makers.find(m => m.art === art) ?? this.makers(art, new Draw(`${world}:history:${art}`),
      [history.successors.name, ...history.makers.map(m => m.self.name), ...history.works.map(w => w.old.name)]);
  }
  // What a country tells of makers of its own, each a fact of its history: what they did and held, and how they ended.
  static told({ art, epithet, craft, belief, fate }: Makers, first = false): { id: string; text: string }[] {
    return [{ id: `history_${art}`, text: `${first ? `Before the folk came, ${epithet} held this country.`
      : `${epithet.replace(/^t/, 'T')} made things in this country too, before the folk.`} ${craft} ${belief}` },
    { id: `history_${art}_fate`, text: `How ${epithet} ended: ${fate}` }];
  }
  private static makers(art: string, draw: Draw, names: string[]): Makers {
    const a = this.arts[art]!, self = this.old(draw.shuffle(a.self), names);
    return { art, epithet: a.epithet, self, craft: a.craft, belief: a.belief, fate: draw.pick(a.fates),
      said: a.said };
  }
  private static successors(draw: Draw): Successors {
    const s = data.successors, kind = draw.pick(s.kinds), [a, b] = draw.pick(s.names) as [string, string];
    const name = tongues.getDictionary('westron').translate(a as never, b as never).trim(), fall = draw.pick(s.falls);
    return { name, gloss: `${a} ${b}`, kind: kind.id, were: kind.were, made: kind.made, fall: fall.text,
      fallen: fall.id };
  }
  // A name from the first pair of words that names nothing else in the region: in the old tongue for the makers'
  // works, in the folk's for the kingdom's.
  private static old(pairs: [string, string][], names: string[], tongue = 'aenean'): Naming {
    const dictionary = tongues.getDictionary(tongue as 'aenean');
    const named = pairs.flatMap(([m, w]) => {
      try { return [{ modifier: m, word: w, name: dictionary.translate(m as never, w as never).trim() }]; }
      catch { return []; }
    });
    // A short name before a long one: the folk wear long ones down to nothing. If every name is like another, one
    // that is at least not the same (d4's two singing halls were both Carmencollis).
    const free = named.filter(n => this.forms(n.name).every(f => names.every(t => !RegionLand.confusable(f, t))));
    const chosen = free.find(n => n.name.length <= 13) ?? free[0]
      ?? named.find(n => this.forms(n.name).every(f => !names.includes(f))) ?? named[0]!;
    names.push(chosen.name);
    // "eagle spire", not "eagles spire" (play 11), as a landmark's gloss reads (see RegionLand.glossed).
    return { name: chosen.name, gloss: `${RegionLand.glossed[chosen.modifier] ?? chosen.modifier} ${chosen.word}`, tongue: dictionary.name,
      modifier: chosen.modifier, word: chosen.word };
  }
  // A name as it is cut and as the folk say it: works elsewhere in the world are known by what the folk say.
  private static forms(name: string): string[] { return [name, Wearing.wear(name)]; }
  // A work where its plan can stand, named in the old tongue and worn down by the folk; none if nowhere suits it.
  private static work(atlas: Atlas, at: { plan: WorkPlan; key: string; taken: number[]; names: string[];
    same: number[] }): Omit<Work, 'id'> | undefined {
    const { plan, key, taken } = at, draw = new Draw(key), land = atlas.land;
    const blocked = [...atlas.seats.map(s => s.cell), ...taken];
    // Works of a kind stand well apart: two towers in sight of each other, not side by side.
    const open = land.cover.map((cover, c) => ({ c, rank: this.rank(plan, cover) }))
      .filter(({ c, rank }) => rank >= 0 && blocked.every(b => Terrain.distance(land, b, c) >= 2)
        && at.same.every(b => Terrain.distance(land, b, c) >= 4) && Atlases.clear(atlas, c))
      .map(({ c, rank }) => ({ c, score: -2 * rank + this.suits(atlas, plan, { c, taken }) + draw.next() * 1.5 }))
      .sort((a, b) => b.score - a.score || a.c - b.c);
    const cell = open[0]?.c;
    if (cell === undefined) { return undefined; }
    taken.push(cell);
    const kind = this.kinds.find(k => k.id === plan.art), words = kind?.modifiers ?? this.arts[plan.art]?.modifiers ?? ['old'];
    const pairs = plan.names.flatMap(n => n.includes('/') ? [n.split('/') as [string, string]]
      : words.map(m => [m, n] as [string, string]));
    const zone = atlas.zones.find(z => z.cells.includes(cell));
    const old = this.old(draw.shuffle(pairs), at.names, kind ? 'westron' : 'aenean');
    const part = zone?.parts.findIndex(p => p.includes(cell));
    // The folk still say the kingdom's names much as it did; the makers' they have worn down.
    return { plan: plan.id, art: plan.art, cell, ...zone ? { zone: zone.id, part } : {},
      old, worn: kind ? old.name : Wearing.wear(old.name) };
  }
  // How far down its plan's list of ground a cover is (-1: it cannot stand there). A great work stands somewhere
  // whatever the land: on its own ground if any is free, else on any dry ground.
  private static rank(plan: WorkPlan, cover: string): number {
    const i = plan.ground.indexOf(cover as WorkPlan['ground'][number]);
    return i >= 0 ? i : (plan.great || plan.deep) && !['sea', 'lake'].includes(cover) ? plan.ground.length + 1 : -1;
  }
  // A deep work is a day or so out from a town, not on its doorstep; best out from the first town, where a wanderer
  // comes in and hears of it.
  private static below(atlas: Atlas, at: { c: number; town: number }): number {
    const home = atlas.seats[0] ? Terrain.distance(atlas.land, atlas.seats[0].cell, at.c) : 99;
    return (at.town >= 2 && at.town <= 4 ? 8 : -4) + (home >= 2 && home <= 4 ? 6 : 0);
  }
  // How well a cell suits a plan: by a river if it wants one, high if it is a tower, near the region's bounds if it
  // is a barrow; deeper in wild country; away from other works of the same kind.
  private static suits(atlas: Atlas, plan: WorkPlan, at: { c: number; taken: number[] }): number {
    const land = atlas.land, c = at.c, x = Terrain.x(land, c), y = Terrain.y(land, c);
    const river = atlas.rivers.some(r => r.cells.some(n => Terrain.distance(land, n, c) <= 1));
    const edge = Math.min(x, y, land.width - 1 - x, land.height - 1 - y);
    const zone = atlas.zones.find(z => z.cells.includes(c)), part = zone?.parts.findIndex(p => p.includes(c)) ?? -1;
    const crowd = at.taken.filter(t => zone?.cells.includes(t)).length;
    const road = plan.near === 'road' && atlas.ways.some(r => r.cells.some(n => Terrain.distance(land, n, c) <= 1));
    const heart = !!zone && part > 0 && part === zone.parts.length - 1;
    const town = Math.min(99, ...atlas.seats.map(s => Terrain.distance(land, s.cell, c)));
    return (plan.deep ? this.below(atlas, { c, town }) : 0)
      + (plan.near === 'river' && river ? 3 : 0) + (road ? 3 : 0) + (plan.kind === 'tower' ? 4 * land.heights[c]! : 0)
      + (plan.great ? (heart ? 6 : zone ? 2 : 0) : 0)
      + (plan.kind === 'barrow' ? Math.max(0, 3 - edge) : 0) + Math.min(2, part + 0.5) - 1.5 * crowd;
  }
}
