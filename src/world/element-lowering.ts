import { ModuleParser, ModuleSource, StagingRoles, TemplatedPredicates, type DeclaredField, type Module } from 'kyr-lang';
import lamp from '../../data/situations/lent-lamp/module.json';
import bell from '../../data/situations/cats-bell/module.json';
import lines from '../../data/situations/crossed-lines/module.json';
import type { BundleManifest } from '../campaign/module-bundle';
import { StagedSituations } from '../campaign/staged-situations';
import { ElementDeclarations, type Being, type ElementDeclaration, type HoledLine, type Numeral,
  type StagingDeclared, type Values, type Written } from './element-declarations';
import { HoledKyr, type HoledField } from './holed-kyr';

// What the parser's fields for the chain's constructs say, each where its own field has it.
interface Fielded { id: string; name: string; space: { parent: string; grid: [Numeral, Numeral] };
  sides: [string, string]; minutes: Numeral; place: string; aspect: string; text: string; role: string; raceId: string;
  backgroundId: string; manner?: { text: string }[]; speaker: string; report: string; title: string; of: string;
  at: string; bindings: Record<string, string> }

// The one place an element's declarations meet the language: its author's Kyr read into them (read), and each made
// into the field of today's Module that the parser makes of the same Kyr (field), which a country's files carry as a
// value (line). Whatever a declaration would lose of what was written is refused at its line, so that the two never
// differ: a construct here is only as wide as the chain uses it.
export class ElementLowering {
  // The situations an element's story may stage: a story of another adds its manifest here.
  private static readonly situations = { 'lent-lamp': lamp, 'cats-bell': bell, 'crossed-lines': lines } as unknown as
    Readonly<Record<string, BundleManifest>>;

  static read(file: string, written: readonly HoledLine[]): Written[] {
    return HoledKyr.read(file, written).map(f => {
      const says = this.raised(f), whole = says && Object.values(says).every(x => x !== undefined);
      if (!whole || JSON.stringify(this.field(says)) !== JSON.stringify({ field: f.field, value: f.value })) {
        throw ElementDeclarations.fault(file, f.line, `${says ? `more is said of this ${says.is} than an element's has`
          : 'no element declares this'}: ${this.shapes}`);
      }
      return { line: f.line, says, lines: f.lines, holes: f.holes };
    });
  }
  private static readonly shapes = 'a Place (a room within, at, outdoors), a Passage (a path, taking minutes), an '
    + 'Observe (when true), a Person (Role, Ancestry, Background, Peaceable, Pronouns, Manner), a Topic (when true, '
    + 'once, that Says) or a Stage';

  // A country's line for a declaration of an element's, its holes filled: its value, with the Kyr it stands for.
  static line(kind: string, w: Written, values: Values): string[] {
    const kyr = w.lines.map(l => l.text.replace(HoledKyr.token, (whole, _raw, name?: string) =>
      name && name in l.holes ? ElementDeclarations.value(values, name).replace(/["\\]/g, '\\$&') : whole)).join('\n');
    return ModuleSource.asText ? kyr.split('\n') : [ModuleSource.field(
      this.field(ElementDeclarations.filled(w, values)), kyr, { generator: `elements ${kind}`, construct: 'template' })];
  }

  // What a declaration is in a Module, as the parser makes it.
  static field(d: ElementDeclaration): DeclaredField {
    const [field, value] = this.lowered(d);
    return { field, value } as DeclaredField;
  }
  private static lowered(d: ElementDeclaration): [string, object] {
    switch (d.is) {
      case 'place': return ['place', { id: d.id, name: d.name, type: 'place',
        space: { kind: 'room', parent: d.within, grid: d.at, shelter: 'outdoors' } }];
      case 'way': return ['passage', { id: d.id, name: d.name, sides: d.between, oneWay: false, kind: 'path',
        ticks: Math.max(1, Math.ceil(Number(d.minutes) / 10)), minutes: d.minutes }];
      case 'sight': return ['observation', { id: d.id, place: d.place, when: { kind: 'boolean', value: true },
        text: d.text, aspect: d.as }];
      case 'person': return ['person', { id: d.id, name: d.name, place: d.at, raceId: d.folk, classId: 'commoner',
        level: 1, actions: [], role: d.role, backgroundId: d.background, peaceable: true,
        authored: ['raceId', 'backgroundId'],
        spec: { id: d.id, name: d.name, type: 'group', states: [], changes: [] },
        manner: [{ kind: 'Pronouns', text: `pron_${d.pronouns}` }, { kind: 'Manner', text: `manner_${d.manner}` }] }];
      case 'answer': return ['action', { id: d.id, name: d.asked, description: '', speaker: d.of, topic: true,
        report: d.says, once: true, parameters: [{ name: 'actor', type: 'group' }, { name: 'site', type: 'place' }],
        requires: { kind: 'and', left: TemplatedPredicates.topic(d.of, false, ModuleParser.predicate),
          right: { kind: 'boolean', value: true } }, success: [], failure: [], cost: 1, time: 0 }];
      case 'staging': return ['stage', { id: d.id, title: d.title, of: d.situation, at: d.at, bindings: d.roles,
        given: {} }];
    }
  }
  // The declaration a field is, by its own words; what it does not say is found out by lowering it again (read).
  private static raised({ field, value }: HoledField): ElementDeclaration | undefined {
    const v = value as Fielded, { id, name } = v;
    const [pronouns, manner] = (v.manner ?? []).map(m => m.text.replace(/^\w+?_/, '')) as [string, string];
    switch (field) {
      case 'place': return { is: 'place', id, name, within: v.space.parent, at: v.space.grid };
      case 'passage': return { is: 'way', id, name, between: v.sides, minutes: v.minutes };
      case 'observation': return { is: 'sight', id, place: v.place, as: v.aspect, text: v.text };
      case 'person': return { is: 'person', id, name, at: v.place, role: v.role, folk: v.raceId,
        background: v.backgroundId, pronouns, manner };
      case 'action': return { is: 'answer', id, of: v.speaker, asked: name, says: v.report };
      case 'stage': return { is: 'staging', id, title: v.title, situation: v.of, at: v.at, roles: v.bindings };
      default: return undefined;
    }
  }

  // The first thing wrong with a story's staging, among elements that are what they are (known, by their holes), and
  // the role it is about: a situation no story may stage, a role it has not, one left unbound or bound to another
  // kind of thing (StagingRoles).
  static wrong(d: StagingDeclared, known: ReadonlyMap<string, Being>): { said: string; role?: string } | undefined {
    const manifest = this.situations[d.situation];
    if (!manifest) {
      return { said: `Stage ${d.id} stages ${d.situation}, which no element's story may: `
        + Object.keys(this.situations).join(', ') };
    }
    const entities = [{ id: 'party', type: 'group' }, ...[...known].map(([id, is]) =>
      ({ id, type: is === 'person' ? 'group' : 'place' }))];
    const said = StagingRoles.wrong({ entities, relations: [], measures: [] } as unknown as Module,
      { id: d.id, title: d.title, of: d.situation, at: d.at, bindings: { ...d.roles }, given: {} },
      StagedSituations.roles(manifest));
    const role = said && / binds (\w+)/.exec(said)?.[1];
    return said ? { said, ...role ? { role } : {} } : undefined;
  }
}
