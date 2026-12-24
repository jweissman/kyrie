import { SceneSockets, StagingRoles, type Module, type SituationRoles, type StagingSpec } from 'kyr-lang';
import type { BundleSource } from './bundle-source';
import type { BundleManifest } from './module-bundle';
import { StagedSituations } from './staged-situations';
import { Expressions } from '../rules/expressions';
import { RandomStreams } from '../rules/random-streams';

// A row of the table of bricks: one that stands anywhere, by its id; or one with the grounds it stands on, or how
// often it is drawn against the rest.
type Row = string | { brick: string; on?: string[]; __weight?: number };
type Tables = Record<string, { discriminator: string; groups: Record<string, Row[]> }>;
interface Asking { module: Module; seed: string; identity: string; source: BundleSource }

// Which brick fills a socket (OR-11104; DR-396): the one rule, whoever asks. A staging that names none (Stage snag "…"
// of any complication about belonging at home) is offered the rows of its order in the table (data/situations/
// bricks.json, a Deem table by what is at stake), those of its stake, or of every stake where it says none, that
// stand on its ground and whose every role it can fill: with what it binds, or with the asking module's own person,
// place, thing or mark of that name. Each that fits is raced by its weight, keyed by the staging's identity and its
// own id, so that a row added moves no draw but the ones it wins.
export class Bricks {
  static readonly table = 'data/situations/bricks.json';
  // The staging with its brick, and its roles filled; or why none fits.
  static async fill(spec: StagingSpec, at: Asking): Promise<StagingSpec | string> {
    const { order, about, on } = spec.any!, tables = await this.tables(at.source), groups = tables[order]?.groups ?? {};
    const rows = about ? groups[about] ?? [] : Object.values(groups).flat();
    const weights = new Map(rows.map(r => typeof r === 'string' ? { brick: r } : r)
      .filter(r => !r.on || (on && r.on.includes(on))).map(r => [r.brick, r.__weight ?? 1]));
    const fits: { spec: StagingSpec; drawn: number }[] = [], unfit: string[] = [];
    for (const [id, weight] of weights) {
      const named = StagingRoles.named(at.module, spec, id, await this.roles(id, at.source));
      if (typeof named === 'string') { unfit.push(`${id} wants ${named}`); continue; }
      fits.push({ spec: named, drawn: this.drawn(at, id, weight) });
    }
    return fits.sort((a, b) => a.drawn - b.drawn)[0]?.spec ?? `asks for any ${order}${about ? ` about ${about}` : ''}`
      + `${on ? ` on ${on}` : ''}, and none fits${unfit.length ? ` (${unfit.join('; ')})` : ` (${this.table} has none)`}`;
  }
  // The roles of a brick the table names: one it names and the library has not is the table's own fault.
  private static async roles(id: string, source: BundleSource): Promise<SituationRoles> {
    const found = await StagedSituations.manifest(id, source);
    if (!found) { throw new Error(`${this.table}: ${id} is no situation of the library`); }
    return StagedSituations.roles(found.manifest);
  }
  private static async tables(source: BundleSource): Promise<Tables> {
    return JSON.parse(await source.read(source.resolve(this.table))) as Tables;
  }
  private static drawn({ seed, identity }: Asking, id: string, weight: number): number {
    const n = new Expressions(RandomStreams.key(seed, 'brick', identity, id)).number('1d1000000000');
    return -Math.log((n - 0.5) / 1e9) / weight;
  }
  // What is wrong with a brick staged by one that says its own order: only one of a lower order is held.
  static above(spec: StagingSpec, host: BundleManifest, held: BundleManifest): string | undefined {
    if (!host.order || SceneSockets.holds(host.order, held.order)) { return undefined; }
    return `stages ${spec.of}, ${held.order ? `a ${held.order}` : 'which says no order'}: a ${host.order} `
      + 'holds only bricks of a lower order';
  }
}
