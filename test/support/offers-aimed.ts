import { ModuleParser, type Change, type Module, type Predicate } from 'kyr-lang';
import { Content } from '../../src/content';
import { RegionWriter } from '../../src/world/region-writer';
import { WorldAssembler } from '../../src/world/world-assembler';

interface Facts { yes: ReadonlySet<string>; no: ReadonlySet<string> }
interface Offer { id: string; needs: Facts; makes: ReadonlySet<string> }
// Whoever pays the company for a thing asked of it, or says what they would pay for one, and the aim that says so. An
// aim is of an offer where it stands on what the offer has made so or waits on, or is for what the offer pays for:
// the rats killed, the goat home, the purse not yet given. By the Kyr's own facts, never by its words.
export class OffersAimed {
  static region(seed: string): Module {
    const vocabulary = Content.vocabulary(), region = WorldAssembler.region(seed, [0, 0]);
    return ModuleParser.parseWithin(vocabulary.fork(), RegionWriter.source(region, null, {}, vocabulary));
  }
  // Those with no aim, by id.
  static without(module: Module): string[] {
    const aims = (module.objectives ?? []).map(o => ({ on: this.read(o.when), until: this.read(o.until) }));
    return this.offers(module).filter(({ needs, makes }) => !aims.some(({ on, until }) =>
      [...on.yes].some(f => needs.yes.has(f) || needs.no.has(f) || makes.has(f)) || [...on.no].some(f => makes.has(f))
      || [...until.yes].some(f => needs.yes.has(f) || makes.has(f)))).map(o => o.id);
  }
  private static offers(module: Module): Offer[] {
    const said = [
      ...module.actions.filter(a => a.speaker).map(a => ({ id: a.id, when: a.requires, does: a.success ?? [] })),
      ...(module.rules ?? []).filter(r => r.say).map(r => ({ id: r.id, when: r.when, does: r.effects }))];
    return said.filter(s => s.does.some(c => this.pays(c))).map(s => ({ id: s.id, needs: this.read(s.when),
      makes: new Set(s.does.flatMap(c => c.kind === 'assert' ? [this.key(c.call)] : [])) }));
  }
  private static pays(c: Change): boolean {
    return (c.kind === 'increase' || c.kind === 'set') && (c.call.name === 'pays'
      || (c.call.name === 'quantity' && /^(actor|party)$/.test(c.call.args[0]!) && c.call.args[1] === 'gold'));
  }
  // The facts a condition rests on, those it needs so and those it needs not so, but for where the company stands,
  // what it knows and whether it can act.
  private static read(p?: Predicate, yes = new Set<string>(), no = new Set<string>()): Facts {
    if (p?.kind === 'and' || p?.kind === 'or') { this.read(p.left, yes, no); this.read(p.right, yes, no); }
    if (p?.kind === 'not') { this.read(p.value, no, yes); }
    if (p?.kind === 'call' && !['at', 'knows', 'been', 'within'].includes(p.name) && p.args[0] !== 'actor') {
      yes.add(this.key(p));
    }
    return { yes, no };
  }
  private static key({ name, args }: { name: string; args: readonly string[] }): string {
    return `${name}(${args.map(a => a === 'actor' ? 'party' : a).join()})`;
  }
}
