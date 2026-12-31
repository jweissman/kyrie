import { ModuleWriter } from 'kyr-lang';
import type { Campaign } from './campaign';
import type { BundleRequest } from './module-bundle';
import { Bricks } from './bricks';
import { FoundRoles } from './found-roles';
import { ModuleInstallations } from './module-installations';
import { RoleRequirements } from './role-requirements';

// A row of the table a staging asked, as the module that stages it was installed: the situation it is, with its request
// (what the staging binds of its roles, and what that leaves to be found); how often it is drawn against the rest; the
// roles its own conditions find, each with its type (sought); every condition of its roles (asks); and the role that is
// the thread it carries on.
export interface TableRow extends Pick<BundleRequest, 'bundle' | 'imports' | 'context' | 'found' | 'meets'> {
  of: string; weight: number; sought?: Record<string, string>; asks?: string[]; carries?: string;
}
// What one staging was drawn: which row, when, and why each other row was not.
export interface Drawn { id: string; of: string; at: number; why: Record<string, string> }
// What is true of a row where the world stands: with everything it needs, what it would be installed as; or why not.
export interface Weighed { of: string; row: TableRow; drawn: number; carries?: string; request?: BundleRequest;
  why?: string }

// A situation drawn from a table as it comes in (Stage … of any situation on grave at vault when …; OR-13789, OR-13790;
// DR-628). Any that fits is a value until then: its row, what it needs of the world and what it would bring to it
// (ScenarioValues), and nothing of it is there. When what the staging waits for is so, each row is weighed by the world
// as it stands: out where it is in the world already, where nothing answers one of its roles, or where the thread it
// carries on is one the company has not met (DR-650); of those left, the ones that carry a thread on go before the
// rest, and among equals the same race decides as for every brick (Bricks.drawn), so that a row added moves no draw but
// the ones it wins. Why each was kept or left out is kept with the game.
export class TableDraws {
  static drawn(campaign: Campaign): readonly Drawn[] { return campaign.tickState.current.drawn ?? []; }
  // What a staging is as it comes in now, with why; or nothing, while it waits or no row of its table fits. besides:
  // what others coming in with it have drawn.
  static begun(campaign: Campaign, request: BundleRequest, besides: readonly string[] = []):
    { request: BundleRequest; drawn: Drawn } | undefined {
    if (!FoundRoles.holds(campaign, request)) { return undefined; }
    const weighed = this.weighed(campaign, request, { besides }), [best] = weighed;
    if (!best?.request) { return undefined; }
    return { request: best.request, drawn: { id: request.id, of: best.of, at: campaign.tickState.current.elapsed,
      why: Object.fromEntries(weighed.slice(1).map(w => [w.of, w.why ?? this.outdone(w, best)])) } };
  }
  static keep(campaign: Campaign, drawn: Drawn): void {
    const { current } = campaign.tickState;
    current.drawn = [...current.drawn ?? [], drawn];
  }
  // Every row, those that fit first and in the order they would be drawn, each other with why it does not.
  // early: whether or not what the staging waits for is so.
  static weighed(campaign: Campaign, request: BundleRequest, at: { besides?: readonly string[]; early?: true } = {}):
    Weighed[] {
    const had = new Set([...this.drawn(campaign).map(d => d.of), ...at.besides ?? []]);
    const { seed } = campaign.tickState.current, identity = request.randomIdentity ?? request.id;
    return (request.among ?? []).map((row): Weighed => {
      const of = { of: row.of, row, drawn: Bricks.drawn({ seed, identity }, row.of, row.weight) };
      return { ...of, ...had.has(row.of) ? { why: 'it is in the world already' } : this.fit(campaign, request, row, at) };
    }).sort((a, b) => Number(!!b.request) - Number(!!a.request) || Number(!!b.carries) - Number(!!a.carries)
      || a.drawn - b.drawn);
  }
  // The one it would most likely be, to be read ahead of its coming in.
  static likely(campaign: Campaign, request: BundleRequest): string | undefined {
    const [best] = this.weighed(campaign, request, { early: true });
    return best?.request?.bundle;
  }
  private static outdone(w: Weighed, best: Weighed): string {
    return best.carries && !w.carries ? `${best.of} carries on a thread the company has met`
      : `${best.of} was drawn before it`;
  }
  // A row with everybody and everything it needs, or what it has not.
  private static fit(campaign: Campaign, request: BundleRequest, row: TableRow, { early }: { early?: true }):
    Pick<Weighed, 'request' | 'why' | 'carries'> {
    const { sought, asks, carries } = row, own = this.asking(request, row);
    const placed = early && !own.found ? own : FoundRoles.begun(campaign, own);
    if (!placed) { return { why: 'nobody answers what the staging asks for' }; }
    const roles = { party: campaign.playerActor!, ...this.bound(campaign, row.imports), ...placed.filled };
    const missing = Object.keys(sought ?? {}), fits = this.answers(campaign, { request, roles, sought, asks });
    if (!fits.length) { return { why: this.unmet(campaign, { request, roles, sought, asks }) }; }
    const met = carries ? fits.filter(f => this.knows(campaign, f[carries]!)) : fits;
    if (!met.length) { return { why: `the company has not met the thread it carries on (${carries})` }; }
    const [chosen] = met.map(f => ({ f, drawn: FoundRoles.drawn(campaign, placed, missing.map(r => f[r]!)) }))
      .sort((a, b) => a.drawn - b.drawn);
    const filled = { ...placed.filled, ...Object.fromEntries(missing.map(r => [r, chosen!.f[r]!])) };
    return { request: { ...placed, ...missing.length ? { filled } : {} },
      ...carries ? { carries: chosen!.f[carries]! } : {} };
  }
  // What a staging would ask for, if it were this row and no table.
  static asking(request: BundleRequest, { bundle, imports, context, found, meets }: TableRow): BundleRequest {
    const asking = { ...request, bundle, ...imports ? { imports } : {}, ...context ? { context } : {},
      ...found ? { found } : {}, ...meets ? { meets } : {} };
    delete asking.among; delete asking.asks;
    return asking;
  }
  private static knows({ world, playerActor }: Campaign, fact: string): boolean {
    return world.test(ModuleWriter.call('knows', playerActor!, fact));
  }
  // Every way its roles may be filled, by all its conditions together: each of its type, and no one in two parts.
  private static answers(campaign: Campaign, { request, roles, sought = {}, asks = [] }: { request: BundleRequest;
    roles: Record<string, string> } & Pick<TableRow, 'sought' | 'asks'>): Record<string, string>[] {
    const missing = Object.keys(sought), taken = new Set(Object.values(roles));
    const asked = RoleRequirements.asked(asks, { ...roles, ...Object.fromEntries(missing.map(r => [r, `?${r}`])) });
    if (!asked) { return missing.length ? [] : [roles]; }
    const fits = new Map<string, Record<string, string>>(), { module } = campaign.world;
    for (const b of campaign.world.solve(asked, {})) {
      const ids = missing.map(r => b[`?${r}`] ?? '');
      const fit = ids.every((id, i) => ids.indexOf(id) === i && !taken.has(id)
        && ModuleInstallations.entity(module, id)?.type === sought[missing[i]!]
        && !FoundRoles.another(campaign, request, id));
      if (fit) { fits.set(ids.join(' '), { ...roles, ...Object.fromEntries(missing.map((r, i) => [r, ids[i]!])) }); }
      if (!missing.length) { break; }
    }
    return [...fits.values()];
  }
  // The first of its conditions that nothing answers, asked with those before it.
  private static unmet(campaign: Campaign, at: Parameters<typeof TableDraws.answers>[1]): string {
    const asks = at.asks ?? [], n = asks.findIndex((_, i) => {
      const { sought = {} } = at, asked = RoleRequirements.asked(asks.slice(0, i + 1),
        { ...at.roles, ...Object.fromEntries(Object.keys(sought).map(r => [r, `?${r}`])) })!;
      return !campaign.world.test(asked);
    });
    return n < 0 ? 'nobody is left to fill its roles' : `it needs ${asks[n]!}, and nothing here is so`;
  }
  // What each role the staging binds is, by the exports of the module that stages it.
  static bound(campaign: Campaign, imports: Record<string, string> = {}): Record<string, string> {
    const { definition: { installations = [] } } = campaign.tickState;
    return Object.fromEntries(Object.entries(imports).flatMap(([role, reference]) => {
      const [owner, exported] = reference.split('.');
      const id = installations.find(m => m.id === owner)?.exports[exported ?? ''];
      return id ? [[role, id]] : [];
    }));
  }
}
