import { StructureStood, type StandAsked, type Structure } from 'kyr-cartographer';
import { TextHash } from 'kyr-lang';
import type { PlaceGraph } from './place-graph';
import type { Tables, Templates } from './place-inheriting';
import { PlaceTemplates, type PlaceMaking } from './place-templates';
import type { TraditionTable } from './place-traditions';
import { StoodPlaces, type StandTable } from './stood-places';

// How a kind of building is laid (data/structures/laid): the pattern that draws it, and the word a module has for the
// first room of a role, whatever the draw called it.
export interface Laying extends Pick<StandAsked, 'id' | 'kind' | 'principle' | 'land' | 'theme'> {
  laid: { patterns: string; place: string; called: Readonly<Record<string, string>> };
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
    const { laid: { patterns, place, called }, id, kind, principle, land, theme } = laying;
    const places = await this.places(patterns, file);
    const roles = StoodPlaces.roles(JSON.parse(await file(this.stands)) as StandTable, kind);
    for (let i = 0; i < this.tries; i++) {
      const own = i ? `${key}:again:${i}` : key, { drawn } = places.tried(own, place, {});
      const stood = drawn && StructureStood.of(StoodPlaces.asked(this.called(drawn.graph, called), roles,
        { id, kind, principle, land, theme, seed: this.seed(own) }));
      if (stood) { return stood; }
    }
    throw new Error(`No ${kind} can be laid by ${key}`);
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
  // The place with the module's own word for the first room of each role it names.
  private static called(graph: PlaceGraph, called: Laying['laid']['called']): PlaceGraph {
    const word = new Map(Object.entries(called).map(([own, role]) => {
      const room = graph.places.find(p => p.role === role);
      if (!room) { throw new Error(`Nothing drawn is a ${role}, to be called ${own}`); }
      return [room.id, own] as const;
    }));
    return { entry: this.word(word, graph.entry), places: graph.places.map(p => ({ ...p, id: this.word(word, p.id) })),
      ways: graph.ways.map(w => ({ ...w, a: this.word(word, w.a), b: this.word(word, w.b) })) };
  }
  private static word(called: ReadonlyMap<string, string>, id: string): string { return called.get(id) ?? id; }
  private static seed(key: string): number { return parseInt(TextHash.of(key), 36) % 1_000_003; }
}
