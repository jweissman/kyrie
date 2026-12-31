import { StructureStood, type StandAsked, type Structure } from 'kyr-cartographer';
import { TextHash } from 'kyr-lang';
import type { GraphWay, PlaceGraph } from './place-graph';
import type { Tables, Templates } from './place-inheriting';
import { PlaceTemplates, type PlaceMaking } from './place-templates';
import type { TraditionTable } from './place-traditions';
import { PropBook, type PropTable } from './prop-book';
import { StoodPlaces, type StandTable } from './stood-places';

// How a kind of building is laid (data/structures/laid): the pattern that draws it, and the word a module has for the
// first room of a role (or, where the draw may have one or another, of the first of several that it has), whatever the
// draw called it. open: how a way was drawn to open that stands open here, as a bridge that is let down by day.
export interface Laying extends Pick<StandAsked, 'id' | 'kind' | 'principle' | 'land' | 'theme' | 'wall' | 'thick' | 'foot'> {
  laid: { patterns: string; place: string; called: Readonly<Record<string, string | readonly string[]>>;
    // And its word for the first way of a kind.
    ways?: Readonly<Record<string, GraphWay['kind']>>; open?: readonly NonNullable<GraphWay['opens']>[] };
}
interface Patterns { tables: Tables; templates: Templates; traditions: string; goings?: PlaceMaking['goings'] }
// A file of the setting's, by its path from the root.
export type SettingFile = (path: string) => Promise<string>;

// A building that no file has (OR-13879): one of a kind, drawn by a key from the patterns of great places and stood up
// as the building it is. The same key lays the same one.
export class LaidRecords {
  // How many keys are tried before it is the pattern that is wrong.
  private static readonly tries = 8;
  static readonly stands = 'data/generation/stands.json';
  // The patterns read last, for the next of the kind: they are the dearest part of laying one.
  private static read?: { texts: string; places: PlaceTemplates };
  static async of(laying: Laying, key: string, file: SettingFile): Promise<Structure> {
    const { laid, ...as } = laying, { patterns, place } = laid, { kind } = as;
    const places = await this.places(patterns, file);
    const roles = StoodPlaces.roles(JSON.parse(await file(this.stands)) as StandTable, kind);
    const book = new PropBook(JSON.parse(await file('data/generation/prop-patterns.json')) as PropTable);
    for (let i = 0; i < this.tries; i++) {
      const own = i ? `${key}:again:${i}` : key, { drawn } = places.tried(own, place, {});
      const stood = drawn && StructureStood.of(StoodPlaces.asked(this.called(drawn.graph, laid), roles,
        { ...this.stand(as), seed: this.seed(own) }, book));
      if (stood) { return stood; }
    }
    throw new Error(`No ${kind} can be laid by ${key}`);
  }
  private static stand({ id, kind, principle, land, theme, wall, thick, foot }: Omit<Laying, 'laid'>): Omit<Laying, 'laid'> {
    return { id, kind, principle, land, theme, ...wall !== undefined && { wall }, ...thick !== undefined && { thick },
      ...foot !== undefined && { foot } };
  }
  private static async places(path: string, file: SettingFile): Promise<PlaceTemplates> {
    const text = await file(path), { tables, templates, traditions, goings } = JSON.parse(text) as Patterns;
    const table = await file(`${path.slice(0, path.lastIndexOf('/'))}/${traditions}`), texts = `${text}\n${table}`;
    if (this.read?.texts !== texts) {
      this.read = { texts, places: new PlaceTemplates(tables, templates,
        { goings, laid: false, traditions: JSON.parse(table) as TraditionTable }) };
    }
    return this.read.places;
  }
  // The place with the module's own word for the first room of each role it names, and the first way of each kind.
  // A room of another role that was drawn under one of those words gives it up.
  private static called(graph: PlaceGraph, { called, ways: named = {}, open = [] }: Laying['laid']): PlaceGraph {
    const word = new Map(Object.entries(called).map(([own, role]) => {
      const room = [role].flat().map(r => graph.places.find(p => p.role === r)).find(p => p !== undefined);
      if (!room) { throw new Error(`Nothing drawn is a ${[role].flat().join(' or a ')}, to be called ${own}`); }
      return [room.id, own] as const;
    }));
    for (const own of Object.keys(called)) { if (!word.has(own)) { word.set(own, `${own}_drawn`); } }
    const way = new Map(Object.entries(named).map(([own, kind]) => {
      const first = graph.ways.find(w => w.kind === kind);
      if (!first) { throw new Error(`No way drawn is a ${kind}, to be called ${own}`); }
      return [first.id, own] as const;
    }));
    return { entry: this.word(word, graph.entry), places: graph.places.map(p => ({ ...p, id: this.word(word, p.id) })),
      ways: graph.ways.map(({ opens, ...w }) => ({ ...w, id: this.word(way, w.id), a: this.word(word, w.a),
        b: this.word(word, w.b), ...opens && !open.includes(opens) && { opens } })) };
  }
  private static word(called: ReadonlyMap<string, string>, id: string): string { return called.get(id) ?? id; }
  private static seed(key: string): number { return parseInt(TextHash.of(key), 36) % 1_000_003; }
}
