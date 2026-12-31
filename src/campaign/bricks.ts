import { SceneSockets, StagingRoles, type Module, type StagingSpec } from 'kyr-lang';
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
// A row that may be drawn as the story comes in: how often against the rest, and the roles its own conditions find.
export interface Candidate {
  spec: StagingSpec; weight: number; path: string; manifest: BundleManifest; sought: string[];
}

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
    const fits: { spec: StagingSpec; drawn: number }[] = [], unfit: string[] = [];
    for (const { brick: id, weight } of (await this.rows(spec.any!, at.source)).filter(r => r.stands)) {
      const { manifest } = await this.held(id, at.source);
      const named = StagingRoles.named(at.module, spec, id, StagedSituations.roles(manifest));
      if (typeof named === 'string') { unfit.push(`${id} wants ${named}`); continue; }
      fits.push({ spec: named, drawn: this.drawn(at, id, weight) });
    }
    return fits.sort((a, b) => a.drawn - b.drawn)[0]?.spec ?? this.none(spec, unfit);
  }
  private static none({ any }: StagingSpec, unfit: string[]): string {
    const { order, about, on } = any!;
    return `asks for any ${order}${about ? ` about ${about}` : ''}${on ? ` on ${on}` : ''}, and none fits`
      + (unfit.length ? ` (${unfit.join('; ')})` : ` (${this.table} has none)`);
  }
  // Those a staging that waits may be, one of which is drawn as it comes in (TableDraws): each that stands on its
  // ground and whose every role it binds, or the row's own conditions may find in the world then; or why there is none.
  static async among(spec: StagingSpec, at: Pick<Asking, 'module' | 'source'>): Promise<Candidate[] | string> {
    const fits: Candidate[] = [], unfit: string[] = [];
    for (const { brick: id, weight } of (await this.rows(spec.any!, at.source)).filter(r => r.stands)) {
      const { path, manifest } = await this.held(id, at.source), roles = StagedSituations.roles(manifest);
      const own = Object.keys(manifest.roles ?? {}).filter(r => manifest.roles![r]!.conditions?.length);
      const named = StagingRoles.named(at.module, spec, id, { ...roles, optional: [...roles.optional ?? [], ...own] });
      if (typeof named === 'string') { unfit.push(`${id} wants ${named}`); continue; }
      const filled = { ...StagingRoles.bindings(named, roles), ...StagingRoles.found(named, roles) };
      fits.push({ spec: named, weight, path, manifest, sought: own.filter(r => !filled[r]) });
    }
    return fits.length ? fits : this.none(spec, unfit);
  }
  // The rows of an order, for what is at stake or for anything, and whether each stands on the ground asked for.
  static async rows({ order, about, on }: NonNullable<StagingSpec['any']>, source: BundleSource):
    Promise<{ brick: string; weight: number; on?: string[]; stands: boolean }[]> {
    const groups = (await this.tables(source))[order]?.groups ?? {};
    const rows = (about ? groups[about] ?? [] : Object.values(groups).flat())
      .map((r): Exclude<Row, string> => typeof r === 'string' ? { brick: r } : r)
      .map(r => ({ brick: r.brick, weight: r.__weight ?? 1, ...r.on ? { on: r.on } : {},
        stands: !r.on || (!!on && r.on.includes(on)) }));
    // One in two groups is one row, and stands where either says it does.
    const last = [...rows].sort((a, b) => Number(a.stands) - Number(b.stands));
    return [...new Map(last.map(r => [r.brick, r])).values()];
  }
  // A brick the table names: one it names and the library has not is the table's own fault.
  private static async held(id: string, source: BundleSource): Promise<{ path: string; manifest: BundleManifest }> {
    const found = await StagedSituations.manifest(id, source);
    if (!found) { throw new Error(`${this.table}: ${id} is no situation of the library`); }
    return found;
  }
  private static async tables(source: BundleSource): Promise<Tables> {
    return JSON.parse(await source.read(source.resolve(this.table))) as Tables;
  }
  // What a row draws in the race, the least of them winning: by the asking's identity and its own id alone.
  static drawn({ seed, identity }: Pick<Asking, 'seed' | 'identity'>, id: string, weight: number): number {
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
