import { harbour, Harbour, landscapes, PropPatterns, Street, street, town, Town, Traces, traces,
  traditions, Traditions, type Trace } from 'kyr-cartographer';
import type { Glazing, Hanging, Point, StructureLand, StructureCut, StructureLaid, StructureThing } from 'kyr-cartographer';
import { motifs } from '../../packages/kyr-cartographer/src/relief/motifs';
import patterns from '../../data/generation/prop-patterns.json';
import stands from '../../data/generation/stands.json';
import { PropBook, type PropTable } from '../../src/topology/prop-book';
import type { StandTable } from '../../src/topology/stood-places';
import { Studies } from './studies';
import { CompositionTags, type Composition } from './composition';
import { cycles, drawings, fittings, subjects, wayside, type Subject, type Use } from './tags';

type Group = 'trace' | 'fixture' | 'pattern' | 'setting' | 'cut' | 'profession' | 'ancestry' | 'window' | 'hanging'
  | 'part' | 'motif';
export interface Item {
  id: string; label?: string; detail?: string; group: Group; kind?: StructureThing;
  use: Use; subject: Subject; cycle?: string;
  tags: readonly string[]; rooms: string[]; source: string; value: object; size: Point;
}

export type Selection = Item & Composition & { studies: string[]; contexts: string[] };

const details: Record<Trace, [string, string, ...string[]]> = {
  inkpaws: ['The printer’s cat', 'Seven steps before the ink wears off.', 'paw prints', 'cat', 'ink'],
  unravelling: ['A runaway ball', 'The thread still leads back to the sewing table.', 'yarn', 'wool'],
  clippings: ['The cut ends', 'A few flower heads missed the mortar.', 'herbs', 'stems'],
  moonstudy: ['Five moons', 'Someone has worked out the phases in chalk on the roof.', 'astronomy', 'chalk'],
  petals: ['A shower of petals', 'A few petals travel the length of the aisle on the hems of coats.', 'roses', 'wedding'],
  pinions: ['After the flock', 'Three barred feathers and the last of the grain.', 'pigeons', 'feathers'],
  silvertrail: ['A very slow turn', 'A snail doubles back across its own silver trail.', 'snail', 'garden'],
  hobnails: ['Boots in the ash', 'The heel marks fade first as the smith crosses the floor.', 'soot', 'footprints'],
  hopscotch: ['Last one home', 'Someone has left a pebble two hops short of the sun.', 'chalk', 'street game'],
  shavings: ['Under the trestle', 'The plane leaves curls of pale wood at the wheelwright’s feet.', 'carpentry', 'wood'],
};

const settings = { chart: 'study', letter: 'study', volumes: 'study', game: 'leisure', loaves: 'food',
  proofs: 'study', stitching: 'workshop', remedies: 'workshop',
  roots: 'food', cups: 'food', crocks: 'storage' } satisfies Record<StructureLaid, Subject>;
const names: Partial<Record<StructureThing, string[]>> = {
  logs: ['firewood', 'woodpile', 'log pile'], skep: ['beehive', 'bee hive', 'straw', 'honey'],
  font: ['baptismal font', 'basin'], sundial: ['sun dial', 'gnomon'], manger: ['feed rack', 'hay'],
  sacks: ['grain', 'flour'], hay: ['straw', 'bale'], vestments: ['robes'], kneeler: ['prayer desk'],
};
const sizes: Partial<Record<StructureThing, Point>> = {
  foldingscreen: [3, 1], counter: [2, 1], pilgrimcot: [2, 1], reliquary: [2, 1],
  sofa: [2, 1], statue: [2, 2], tree: [2, 2], fir: [2, 2], figure: [2, 2], table: [2, 1],
  spilt: [2, 1], drain: [2, 1],
  pipe: [3, 1], greatthrone: [2, 2], sunthrone: [3, 3], greatfire: [3, 3], basin: [2, 2], billiard: [3, 2],
  piano: [2, 2], turbine: [2, 2], machine: [2, 2], cage: [2, 2], idol: [2, 2], bell: [2, 2], coffin: [1, 2],
  crystal: [2, 2], iceform: [2, 2], coldoven: [2, 2], bier: [1, 2], willow: [2, 2], highaltar: [3, 1],
};

// Read the actual cycles and the rooms asking for them. A possible choice is different from a placed fixture.
export class Inventory {
  private static readonly table = patterns as unknown as PropTable;
  static readonly book = new PropBook(this.table);
  private static readonly roles = (stands as unknown as StandTable).roles;
  private static readonly patterns = 'prop-patterns.json · rooms';
  private static readonly plain = 'stands.json · pieces';
  static all(): Selection[] {
    const base = (Object.keys(fittings) as (keyof typeof fittings)[]).map(id => this.basic(id, fittings[id]));
    const laid = (Object.keys(settings) as StructureLaid[]).map(id =>
      this.basic(id === 'crocks' ? 'shelf' : 'table', settings[id], id));
    const cuts: StructureCut[] = ['spire', 'block', 'blades', 'fan', 'thicket', 'hourglass', 'round', 'lozenge'];
    const gems = cuts.map((id): Item => ({ ...this.entry(id, 'cut', 'jewels'), kind: 'gem',
      source: 'StructureFixture', value: { kind: 'gem', cut: id, at: [0, 0, 1, 1], facing: 1 } }));
    const named = Object.keys(this.table.patterns).map(id => this.named(id));
    return [...base, ...named, ...laid, ...gems, ...this.walls(), ...this.pairs('ancestry'), ...this.pairs('profession'),
      ...this.drawings(), ...this.traces()].map(item => {
      const studies = Studies.forItem(item);
      return { ...item, ...CompositionTags.of(item), studies, contexts: Studies.terms(studies) };
    });
  }
  private static traces(): Item[] {
    return (Object.keys(traces) as Trace[]).map(id => {
      const [label, detail, ...tags] = details[id];
      return { ...this.entry(id, 'trace', 'traces'), label, detail, tags, size: traces[id],
        value: Traces.at(id, 0, 0), source: 'Structure · marks' };
    });
  }
  // Small drawings can be used on a bench, panel or hanging. They are not loose treasure in a room.
  private static drawings(): Item[] {
    return Object.entries(motifs).filter(([, strokes]) => Array.isArray(strokes)).map(([id]) => ({
      ...this.entry(id, 'motif', drawings[id]!), kind: 'find', source: 'prop-patterns.json · patterns', value: [id],
      tags: Object.entries(this.table.classes).filter(([, pair]) => pair.includes(id)).map(([role]) => role),
    }));
  }
  private static entry(id: string, group: Group, subject: Subject): Item {
    const use = (Object.keys(subjects) as Use[]).find(k => (subjects[k] as readonly string[]).includes(subject));
    if (!use) { throw new Error(`Missing use for ${id}`); }
    return { id, group, subject, use, rooms: [], tags: [], value: {}, source: this.plain, size: [1, 1] };
  }
  private static outdoors(kind: StructureThing, subject: Subject): Item | undefined {
    if (kind === 'koi' || kind === 'lily') {
      return { ...this.entry(kind, 'fixture', subject), kind, tags: ['pond', 'water', kind === 'koi' ? 'carp' : 'pad'],
        source: 'StructureFixture · place over a water mark', value: { kind, at: [0, 0, 1, 1], facing: 1 } };
    }
    if (kind === 'windowseat' || kind === 'dropcounter') {
      const seat = kind === 'windowseat', w = seat ? 4 : 3;
      return { ...this.entry(kind, 'fixture', subject), kind, size: [w, 1], cycle: 'built in',
        label: seat ? 'cushioned window seat' : 'folding counter', tags: seat ? ['sill', 'book'] : ['shopfront', 'cloth'],
        source: 'Recesses · StructureFixture', value: { kind, at: [0, 0, w, 1], facing: 1 } };
    }
    if (Street.has(kind)) {
      const [w, h, label, ...words] = street[kind];
      return { ...this.entry(kind, 'fixture', subject), kind, label, size: [w, h], cycle: 'street fittings',
        source: 'Frontages · StructureFixture', tags: ['street', ...words],
        value: { kind, at: [0, 0, w, h], facing: 1 } };
    }
    if (kind === 'jar') {
      return { ...this.entry(kind, 'fixture', subject), kind, label: 'store jar',
        source: 'HarbourBay · StructureFixture', rooms: ['Salt Quay'], tags: ['harbour', 'harbor', 'clay', 'warehouse'],
        value: { kind, at: [0, 0, 1, 1], facing: 1 } };
    }
    if (Harbour.has(kind)) {
      const [w, h, cycle, mount] = harbour[kind];
      return { ...this.entry(kind, 'fixture', subject), kind, cycle, size: [w, h],
        source: 'BasinGoods · StructureFixture', rooms: ['market basin'],
        tags: ['harbour', 'harbor', 'quay', mount, ...mount === 'wall' ? ['bracket', 'hanging'] : []],
        value: { kind, at: [0, 0, w, h], facing: 1 } };
    }
    if (kind === 'handrail') {
      const rooms = Object.keys(this.roles).filter(k => this.roles[k]!.forms?.includes('brook'));
      return { ...this.entry(kind, 'fixture', subject), kind, rooms, size: [3, 1], tags: ['brook', 'bridge'],
        source: 'stands.json · forms', value: { kind, how: 'walls', across: 3, along: 1 } };
    }
    const places = Object.entries(landscapes);
    const rock = places.filter(([, l]) => l.rock === kind);
    const low = places.filter(([, l]) => l.low === kind);
    const bank = kind === 'iris' || kind === 'bulrush';
    if (!rock.length && !low.length && !bank && kind !== 'bamboo') { return; }
    const size = rock.length ? 2 : 1;
    const forms: string[] = [];
    if (rock.length) { forms.push('pass'); }
    if (low.length || kind === landscapes.under.rock) { forms.push('grove'); }
    if (low.length) { forms.push('pass'); }
    if (bank || kind === 'glowcaps') { forms.push('brook'); }
    if (bank) { forms.push('bank'); }
    const rooms = Object.entries(this.roles).filter(([, r]) => r.forms?.some(s => forms.includes(s))
      || r.pieces.some(p => p.kind === kind)).map(([room]) => room);
    const tags = [...rock, ...low].map(([land]) => land);
    return { ...this.entry(kind, 'fixture', subject), kind, size: [size, size], rooms, tags: [...tags, ...forms],
      source: forms.length ? 'landscapes.ts · forms' : this.plain, cycle: rock.length ? 'landforms' : 'wild plants',
      value: { kind, how: 'walls', across: size, along: size } };
  }
  private static basic(kind: StructureThing, subject: Subject, laid?: StructureLaid): Item {
    const id = Traditions.of(kind);
    if (id) {
      const { name, chair, terms } = traditions[id], seat = chair === kind, w = seat ? 1 : 4;
      return { ...this.entry(kind, 'fixture', subject), kind, size: [w, 1], cycle: 'regional traditions',
        label: name + (seat ? ' chair' : ' doorway'), tags: [name, ...terms, seat ? 'chair' : 'portal'],
        source: 'CivicHalls · StructureFixture', value: { kind, at: [0, 0, w, 1], facing: 1 } };
    }
    const outside = this.outdoors(kind, subject);
    if (outside) { return outside; }
    const asks = Object.entries(this.roles).flatMap(([room, role]) =>
      role.pieces.filter(p => p.kind === kind && (!laid || p.laid === laid)).map(piece => ({ room, piece })));
    const cycle = Object.keys(this.table.fixtureCycles).find(k => this.table.fixtureCycles[k]!.kinds.includes(kind));
    const set = cycle && this.table.fixtureCycles[cycle];
    const rooms = asks.map(a => a.room);
    let clear = false;
    if (cycle) {
      for (const [room, picks] of Object.entries(this.table.rooms)) {
        const pick = picks.find(p => p.pick === cycle);
        if (pick) { rooms.push(room); clear ||= !!pick.clear; }
      }
    }
    const tags = kind === 'balance' ? ['harbour', 'harbor', 'quay', 'fish market'] : names[kind] ?? [];
    if (kind === 'balance') { rooms.push('market basin'); }
    if (Town.has(kind)) {
      const [w, h, quarter, label] = town[kind];
      const terms = { schools: 'academic campus', gardens: 'upscale residential', poor: 'shared lane',
        forges: 'craft district', market: 'market district' };
      return { ...this.entry(kind, 'fixture', subject), label, kind, size: [w, h], cycle: cycle ?? quarter,
        tags: ['town', quarter, terms[quarter]], rooms: [...new Set([...rooms, quarter])],
        value: { kind, at: [0, 0, w, h], facing: 1 }, source: 'Town · StructureFixture' };
    }
    const piece = asks[0]?.piece;
    const size: Point = laid ? kind === 'shelf' ? [2, 1] : [5, 2] :
      set ? [set.across, set.along] : sizes[kind] ?? [piece?.across ?? 1, piece?.along ?? 1];
    return { ...this.entry(laid ?? kind, laid ? 'setting' : 'fixture', subject), kind, size,
      tags, cycle, rooms: [...new Set(rooms)], value: { kind, how: piece?.how ?? 'walls', across: size[0],
        along: size[1], ...clear && { clear }, ...laid && { laid } } };
  }
  private static pairs(group: 'ancestry' | 'profession'): Item[] {
    const panel = group === 'ancestry', cycle = panel ? 'ancestries' : 'professions';
    return Object.entries(this.table[cycle]).map(([name, tags]) =>
      this.pick({ ...this.entry(`${group}/${name}`, group, panel ? 'heraldry' : 'trade'),
        kind: panel ? 'inlay' : 'worktable', cycle, tags: panel ? tags : [...tags, PropPatterns.bench(tags)] }));
  }
  private static named(id: string): Item {
    const cycle = Object.keys(this.table.cycles).find(k => this.table.cycles[k]!.includes(id));
    const tags = this.table.patterns[id]!.map(p => p[0]);
    const single: Record<string, [StructureThing, Subject]> = { sentinel: ['effigy', 'sculpture'],
      'bank-willow': ['canopy', 'garden'], 'moon-wheel': ['instrument', 'instruments'], equator: ['instrument', 'instruments'] };
    const type = cycle ? cycles[cycle] ?? ['wayside' as const, wayside[id]!] : single[id];
    if (!type) {
      if (!['furnace', 'pedestal', 'plinth'].includes(id)) { throw new Error(`Unclassified pattern ${id}`); }
      return { ...this.entry(id, 'part', id === 'furnace' ? 'production' : 'architecture'), tags, source: 'prop-patterns.json · patterns', value: [id] };
    }
    const [kind, subject] = type;
    return this.pick({ ...this.entry(id, 'pattern', subject), kind, cycle, tags });
  }
  private static pick(item: Item): Item {
    const { id, kind, cycle } = item;
    const asks = Object.entries(this.table.rooms).flatMap(([room, picks]) => picks
      .filter(p => p.pick === cycle || p.pick === id).map(piece => ({ room, piece })));
    const rooms = asks.map(a => a.room), piece = asks[0]?.piece;
    const size: Point = [piece?.across ?? (kind === 'table' || id === 'equator' ? 2 : 1),
      piece?.along ?? (id === 'equator' ? 2 : 1)];
    if (kind === 'chair' || kind === 'table' || kind === 'wayside') {
      for (const [role, { pieces }] of Object.entries(this.roles)) {
        const land = kind === 'wayside' ? cycle as StructureLand : 'forest';
        if (this.book.pieces(role, pieces, 'inventory', land).some(p => kind === 'wayside' ? p.prop?.name === id : p.kind === kind)) {
          rooms.push(role);
        }
      }
    }
    return { ...item, size, rooms, source: this.patterns, value: { kind, pick: id, how: piece?.how ?? 'walls',
      across: size[0], along: size[1], after: piece?.after ?? 0 } };
  }
  private static walls(): Item[] {
    const glass: Glazing[] = ['astrolabe', 'arbour', 'shutters', 'lattice', 'quarries'];
    const cloth: Hanging['cut'][] = ['banner', 'pennants', 'drape'];
    const rooms = Object.entries(this.roles);
    const windows = glass.map((id): Item => ({ ...this.entry(id, 'window', 'glass'),
      rooms: rooms.filter(([, r]) => r.glazing === id).map(([role]) => role),
      source: 'stands.json · role', value: { glazing: id } }));
    const hangings = cloth.map((id): Item => ({ ...this.entry(id, 'hanging', 'heraldry'),
      rooms: rooms.filter(([role]) => this.book.hanging(role, 'inventory', 'forest')?.cut === id).map(([role]) => role),
      source: 'StructureRoom · hanging', value: { cut: id, colour: [29, 115, 85], devices: ['moon', 'leaf'] } }));
    return [...windows, ...hangings];
  }
}
