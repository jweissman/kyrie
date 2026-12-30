import type { Campaign } from './campaign';
import type { BundleRequest } from './module-bundle';
import { QueryIndex, ModuleWriter } from 'kyr-lang';
import { Expressions } from '../rules/expressions';
import { RandomStreams } from '../rules/random-streams';
import { ModuleInstallations } from './module-installations';
import { RoleRequirements } from './role-requirements';

// Who or what fills the roles of a story that waits, where its author left them to be found (guest bound to ?who, of a
// Stage … when at(?who, hall) and owes(?who, party); OR-10640): its Query asked of each (Stagings.asked), and of all
// that answer, one chosen by the staging's identity and theirs, so that the choice is the same however the world came
// to list them, and one more who might have been chosen changes it only by being chosen. Each is of its role's type,
// and meets what the story asks of whoever fills it (meets: OR-13152); and no one takes two parts: never the company,
// nor what another role of the staging is. Nor whoever has joined it, but where the condition itself asks for one who
// has (travelsWith(?who, party)), and then only one of the people of the module that stages it: a favour they ask
// (OR-11135), never put in the mouth of an adventure's own companion.
export class FoundRoles {
  // Whether what it waits for is so at all, of whomever.
  static holds({ world }: Campaign, { awaits }: BundleRequest): boolean {
    return world.test(ModuleWriter.call(awaits!, ...(QueryIndex.of(world.module, awaits!)?.parameters ?? []).map(p => `?${p.name}`)));
  }
  // The request with each found role filled, once what it waits for is so; or nothing, while it is not, or no one fits.
  static begun(campaign: Campaign, request: BundleRequest): BundleRequest | undefined {
    const { found, meets = [], ...rest } = request, { world } = campaign;
    const roles = Object.keys(found ?? {}), named = this.named(campaign, request, roles);
    const asked = ModuleWriter.call(request.awaits!, ...named.map(r => `?${r}`));
    if (!found) { return world.test(asked) ? request : undefined; }
    // Who may take a part is worked out only where somebody answers: what waits is asked after every act, and mostly
    // nobody does.
    const answers = [...world.solve(asked, {})];
    if (!answers.length) { return undefined; }
    const fits = new Map<string, string[]>(), { current } = campaign.tickState;
    const who = { taken: this.taken(campaign, request), along: this.along(campaign, request, roles),
      others: new Set(Object.keys(current.enlisted ?? {}).filter(id => this.another(campaign, request, id))),
      joined: new Set(Object.keys(current.enlisted ?? {})) };
    for (const b of answers) {
      const ids = roles.map(role => b[`?${role}`]!);
      const fit = ids.every((id, i) => !this.barred(id, roles[i]!, who) && ids.indexOf(id) === i
        && this.typed(campaign, id, found[roles[i]!]!)) && RoleRequirements.met(world, meets,
        Object.fromEntries(roles.map((r, i) => [r, ids[i]!])));
      if (fit) { fits.set(ids.join(' '), ids); }
    }
    const chosen = [...fits.values()].map(ids => ({ ids, drawn: this.drawn(campaign, request, ids) }))
      .sort((a, b) => a.drawn - b.drawn)[0];
    return chosen && { ...rest, filled: Object.fromEntries(roles.map((r, i) => [r, chosen.ids[i]!])) };
  }
  // Whether one may have no part in it: another role's already, or gone with the company, where it asks for none such
  // or they are no one of the module's own.
  private static barred(id: string, role: string, { taken, joined, others, along }:
    Record<'taken' | 'joined' | 'others' | 'along', Set<string>>): boolean {
    return taken.has(id) || others.has(id) || (joined.has(id) && !along.has(role));
  }
  // One who has joined the company and is no one of the people of the module that stages it: its own companion, never
  // put into a story of another's (TableDraws).
  static another({ tickState: { current, definition: { installations = [] } } }: Campaign, request: BundleRequest,
    id: string): boolean {
    return !!current.enlisted?.[id] && RandomStreams.owner(installations, id)?.id !== request.stagedBy;
  }
  private static typed(campaign: Campaign, id: string, type: string): boolean {
    const entity = ModuleInstallations.entity(campaign.world.module, id);
    return !!entity && (type === 'entity' || entity.type === type);
  }
  static drawn(campaign: Campaign, request: BundleRequest, ids: string[]): number {
    const { current: { seed }, definition: { installations = [] } } = campaign.tickState;
    return new Expressions(RandomStreams.key(seed, 'found', request.randomIdentity ?? request.id,
      ...ids.map(id => RandomStreams.identity(installations, id)))).number('1d1000000000');
  }
  // Which role each parameter of its Query is, by the name the staging gave it (Stagings.asked), its place the first of
  // those left to be found: one drawn from a table has its roles in an order of its own, and none, it may be, for
  // something its condition finds (the town's favour, whose green had been taken for whoever asks: OR-11135).
  private static named({ world: { module } }: Campaign, request: BundleRequest, roles: string[]): string[] {
    return (QueryIndex.of(module, request.awaits!)?.parameters ?? []).map(p => {
      const role = p.name.replace(/^found_/, '');
      return role === 'at' ? roles[0]! : role;
    });
  }
  // Which of the roles the condition asks for among those who go with the company.
  private static along(campaign: Campaign, request: BundleRequest, roles: string[]): Set<string> {
    const query = QueryIndex.of(campaign.world.module, request.awaits!), asked = new Set<string>();
    if (!query) { return asked; }
    ModuleWriter.conditionCalls(query.body, c => {
      if (c.name === 'travelsWith') { asked.add(c.args[0]!); }
      return c;
    });
    const named = this.named(campaign, request, roles);
    return new Set(query.parameters.flatMap((p, i) => asked.has(p.name) ? [named[i]!] : []));
  }
  // The company, and what the staging's other roles are bound to, by their exports.
  private static taken(campaign: Campaign, request: BundleRequest): Set<string> {
    const { definition: { installations = [] } } = campaign.tickState;
    const bound = Object.values(request.imports ?? {}).flatMap(reference => {
      const [owner, exported] = reference.split('.');
      return installations.find(m => m.id === owner)?.exports[exported ?? ''] ?? [];
    });
    return new Set([campaign.playerActor!, ...bound]);
  }
}
