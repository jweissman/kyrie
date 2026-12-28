import type { Call, Change, Observation } from './module';
import { World } from './world';
import { Senses } from './senses';
import { ObservationText } from './observation-text';
import { ObservationStands, type ObservationSetting } from './observation-stands';
import { ObservationPlaces } from './observation-places';

export type { ObservationSetting } from './observation-stands';
import { QueryIndex } from './query-index';

// A line the company perceives where it stands: its id (one near a variable, id@entity), its words, what it describes,
// and whether its watch was sure of it.
// sign: written as a sign of what it is about (`as sign`).
export interface KyrSeen { id: string; text: string; about?: string; sure?: true; sign?: true }
// How a line set against a difficulty is noticed: missed, told, or told for sure.
export type Noticing = 'missed' | 'told' | 'sure';

// The reference's reading of a module's Observations (the language lane's brief, lang5-1201 item 2: the interpreter as
// court, review-little-language-1129): which lines a company perceives where it stands, and what they teach it, ruled
// by the language alone and held to the host's reading by a differential (test/small/observations-court). Its
// semantics (packages/kyr-lang/doc/reference/semantics.md):
// - a line reaches the company by its sense (`by smell`, else its aspect's: Senses), and in the dark by every sense but
//   sight;
// - set `against` a difficulty, it is noticed by the company's watch (keenness) against the difficulty's number
//   (toBeat), swung by up to two either way by the line's own identity: missed below it, sure at five or more over;
// - `noticed by` a capability, it is perceived only by a company capable of it (capable);
// - it is perceived where its anchor puts it: `at` its place (only there, and only from `from` where it says), `within`
//   an area (anywhere inside it), `beside` a way (from either of its ends); a line at a variable place is one line for
//   each entity its condition binds that the company stands at, within or beside;
// - its condition (`when`) holds, and what it is `about` is noticed by the company (the module's noticed query, and who
//   is seen only by some);
// - what two lines say alike is said once; a line of the place comes before a line of what is about in it;
// - perceived, a line that `teaches` a fact the company does not know teaches it: known (knows).
// - `near` a thing, it is perceived where the thing is near the company, by the setting's relation (ObservationSetting)
//   and only while the thing is noticed; a reading given no setting does not rule on it (ruled).
// The host reads by this reader alone, with its setting's relation (src/campaign/setting.ts).
export class KyrObservations {
  static readonly sure = 5;
  // Whether the reference rules on a line: every anchor, and near only where a setting says what is near.
  static ruled(o: Pick<Observation, 'anchor'>, setting?: ObservationSetting): boolean {
    return o.anchor !== 'near' || !!setting;
  }
  // The lines the company perceives where it stands, of those the reference rules on.
  static read(world: World, actor: string, dark = false, setting?: ObservationSetting): KyrSeen[] {
    // Where a line is perceived is found first, by the places the company stands at (ObservationPlaces); what reaches
    // the company there after, of those few.
    const here = world.one('at', actor), stands = new ObservationStands(world, actor, here, setting);
    const noticing = new Map<string, Noticing>(), lines = ObservationPlaces.of(world.module.observations ?? []);
    const reading = { world, actor, dark, setting, noticing };
    const placed = lines.standing(stands, here).filter(o => this.reaches(reading, o) && world.test(o.when)
      && this.noticed(world, o.about ?? (o.anchor === 'near' ? o.place : undefined), actor));
    const told: KyrSeen[] = [...placed.filter(o => (o.anchor ?? 'at') === 'at'),
      ...placed.filter(o => (o.anchor ?? 'at') !== 'at')].map(o => ({ id: o.id,
      text: ObservationText.render(o.text, world, true, this.first(world, o)), ...o.about ? { about: o.about } : {},
      ...o.aspect === 'sign' ? { sign: true as const } : {},
      ...noticing.get(o.id) === 'sure' ? { sure: true as const } : {} }));
    for (const o of lines.variable.filter(x => this.reaches(reading, x))) {
      told.push(...this.each(world, actor, o, stands));
    }
    return told.filter((o, i) => told.findIndex(x => x.text === o.text) === i);
  }
  // Whether a line reaches the company at all, wherever it is: ruled, by a sense it has now, not missed by its watch
  // (kept for the line's sureness), and noticed by what it brings.
  private static reaches(r: { world: World; actor: string; dark: boolean; setting?: ObservationSetting;
    noticing: Map<string, Noticing> }, o: Observation): boolean {
    if (!this.ruled(o, r.setting) || !Senses.told(o, r.dark)) { return false; }
    const noticing = this.noticing(r.world, r.actor, o);
    r.noticing.set(o.id, noticing);
    return noticing !== 'missed' && this.capable(r.world, r.actor, o.by);
  }
  // The facts what was perceived teaches the company, that it did not know: each once, in the order perceived.
  static taught(world: World, actor: string, seen: readonly Pick<KyrSeen, 'id'>[]): string[] {
    const ids = new Set(seen.map(s => s.id.split('@')[0]!));
    const facts = (world.module.observations ?? []).filter(o => o.teaches && ids.has(o.id)).map(o => o.teaches!)
      .filter(f => !world.test(this.call('knows', actor, f)));
    return [...new Set(facts)];
  }
  // What learning them changes: each known.
  static learned(actor: string, facts: readonly string[]): Change[] {
    return facts.map(f => ({ kind: 'assert', call: this.call('knows', actor, f) }));
  }
  static noticing(world: World, actor: string, o: Pick<Observation, 'id' | 'against'>): Noticing {
    if (!o.against) { return 'told'; }
    const dc = this.measured(world, 'toBeat', o.against);
    if (dc < 1) { throw new Error(`${o.id} is set against ${o.against}, which is no difficulty the world measures`); }
    const margin = this.measured(world, 'keenness', actor) - (dc + this.swing(o.id));
    return margin < 0 ? 'missed' : margin >= this.sure ? 'sure' : 'told';
  }
  // A line's own swing of its difficulty, from -2 to 2, by its identity.
  static swing(id: string): number { return World.hash(`notice:${id}`) % 5 - 2; }
  private static measured(world: World, measure: string, of: string): number {
    return world.module.measures.some(m => m.name === measure) ? world.number(this.call(measure, of)) : 0;
  }
  // Whether the company brings what it takes to notice a line (the old script, an eye for stone).
  static capable(world: World, actor: string, capability: string | undefined): boolean {
    return !capability || (world.relates('capable') && world.test(this.call('capable', actor, capability)));
  }
  // Whether one stands anywhere inside an area: the city, and not under the sea beneath it.
  static within(world: World, actor: string, area: string): boolean {
    return ObservationStands.within(world, actor, area);
  }
  // Whether something is noticed by the company at all: seen only by some, it is by them alone; and the module's
  // noticed query, where it has one.
  static noticed(world: World, entity: string | undefined, actor: string): boolean {
    if (!entity) { return true; }
    const seen = world.module.seen?.[entity];
    if (seen && !world.test(seen, { '?viewer': actor })) { return false; }
    return !QueryIndex.of(world.module, 'noticed') || world.test(this.call('noticed', entity, actor));
  }
  // A line whose words name a variable: the first binding its condition finds.
  private static first(world: World, o: Observation): Record<string, string> {
    if (!ObservationText.variables(o.text).length) { return {}; }
    for (const b of world.solve(o.when, {})) { return b; }
    return {};
  }
  // A line at a variable place: one for each entity its condition binds that the company stands at, within or beside.
  private static each(world: World, actor: string, o: Observation, stands: ObservationStands): KyrSeen[] {
    const out = new Map<string, string>();
    for (const b of world.solve(o.when, {})) {
      const entity = b[o.place];
      if (!entity || out.has(entity) || !stands.at(entity, o.anchor)
        || (o.anchor === 'near' && !this.noticed(world, entity, actor))) { continue; }
      out.set(entity, ObservationText.render(o.text, world, true, b));
    }
    return [...out].map(([entity, text]) => ({ id: `${o.id}@${entity}`, text }));
  }
  private static call(name: string, ...args: string[]): Call { return { kind: 'call', name, args }; }
}
