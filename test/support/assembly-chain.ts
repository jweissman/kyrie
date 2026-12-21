import { readdirSync, readFileSync } from 'fs';
import { Draw } from '../../src/world/land/draw';
import { KyrTemplates, type KyrTemplate, type KyrSection } from '../../src/world/kyr-template';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../../src/campaign/overlay-bundle-source';

// A prototype of organic assembly (the owner, 28 December, moves (c) and (d); test/small/story-shapes-chain.test.ts):
// a generative chain read from a Kyr template whose groups are kinds of element
// (test/fixtures/story-shapes/chain.kyrt), and a table of picayunes whose groups are the same kinds and whose rows
// are stagings of library situations (picayunes.kyrt). Every draw is keyed by the element's own id, which is its
// parent's and its kind's: so a spawn, a row or a kind added anywhere moves no other element's draws. Test-only: what
// the findings (doc/architecture/mission-22/beta/story-shapes-findings.md) ask the world assembler to own.
export interface Element { id: string; kind: string; option: string; section: KyrSection; column: number;
  values: Record<string, string>; parent?: Element }

export class AssemblyChain {
  static readonly dir = 'test/fixtures/story-shapes';
  // Names drawn for elements of a kind; a world would draw them by its people's tongue (TongueNames, CommonNames),
  // which no template can ask for today.
  static readonly names: Record<string, string[]> = {
    lake: ['Cold Mere', 'Hobb Water', 'the Long Tarn', 'Sallow Mere'],
    fisherman: ['Abel Rook', 'Nan Petch', 'Joss Wherry', 'Ida Crane', 'Wat Scully', 'Meg Tull'] };
  constructor(readonly chain: KyrTemplate, readonly picayunes: KyrTemplate) {}
  static text(file: string): string { return readFileSync(`${this.dir}/${file}`, 'utf8'); }
  // The fixtures' chain and table, or the texts given in their place (a kind, a spawn or a row added).
  static read(chain = this.text('chain.kyrt'), picayunes = this.text('picayunes.kyrt')): AssemblyChain {
    return new AssemblyChain(KyrTemplates.parse(chain), KyrTemplates.parse(picayunes));
  }
  // The library the picayunes stage, laid over the shared source where a staging looks for a situation
  // (StagedSituations.path: data/situations/<id>, the one place it looks).
  static library(...situations: string[]): OverlayBundleSource {
    return new OverlayBundleSource(NodeBundleSource.shared, Object.fromEntries(situations.flatMap(s =>
      readdirSync(`${this.dir}/situations/${s}`).map(f => [`data/situations/${s}/${f}`,
        readFileSync(`${this.dir}/situations/${s}/${f}`, 'utf8')]))));
  }
  // The elements grown from a root of a kind, by a world's seed: the root, then what each spawns, depth first.
  grow(seed: string, kind: string, id = kind): Element[] {
    const grown: Element[] = [];
    const visit = (kind: string, id: string, parent?: Element) => {
      const element = this.drawn(seed, { kind, id, column: grown.length }, parent);
      if (!element) { return; }
      grown.push(element);
      for (const said of element.section.said) {
        const spawn = /^spawns\s+(\w+)\s+(\d+)$/.exec(said);
        if (spawn && new Draw(`${seed}:${id}:spawns:${spawn[1]}`).chance(Number(spawn[2]) / 100)) {
          visit(spawn[1]!, `${id}_${spawn[1]}`, element);
        }
      }
    };
    visit(kind, id);
    return grown;
  }
  // The module the elements write, with each picayune drawn for them; a company at the root.
  kyr(seed: string, grown: Element[]): string {
    const lines = grown.flatMap(e => [...KyrTemplates.fill(e.section.lines, e.values), ...this.story(seed, e)]);
    return [...lines, `Company party "You" of 1 at ${grown[0]!.id}.`].join('\n');
  }
  // The picayune drawn for an element, if its kind draws one: its row's staging, its roles filled from the element.
  story(seed: string, e: Element): string[] {
    if (!e.section.said.includes('picayunes')) { return []; }
    const row = this.row(seed, e);
    return row ? KyrTemplates.fill(row.lines, e.values) : [];
  }
  row(seed: string, e: Element): KyrSection | undefined {
    const rows = this.picayunes.sections.filter(s => s.group === e.kind);
    return rows.length ? new Draw(`${seed}:${e.id}:picayune`).weighted(rows.map(r => [r, r.weight] as const)) : undefined;
  }
  private drawn(seed: string, { kind, id, column }: { kind: string; id: string; column: number }, parent?: Element):
    Element | undefined {
    const options = this.chain.sections.filter(s => s.group === kind);
    if (!options.length) { return undefined; }
    const draw = new Draw(`${seed}:${id}`);
    const section = options.length === 1 ? options[0]! : draw.weighted(options.map(o => [o, o.weight] as const));
    const name = this.name(seed, kind, id) ?? parent?.values.name ?? kind;
    const she = new Draw(`${seed}:${id}:pronoun`).chance(0.5);
    const values: Record<string, string> = { ...parent?.values, [kind]: id, e: id, x: String(column), name,
      he: she ? 'she' : 'he' };
    return { id, kind, option: section.option, section, column, values, ...parent ? { parent } : {} };
  }
  private name(seed: string, kind: string, id: string): string | undefined {
    const names = AssemblyChain.names[kind];
    return names && new Draw(`${seed}:${id}:name`).pick(names);
  }
}
