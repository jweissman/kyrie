import type { Campaign } from './campaign';
import type { BundleRequest } from './module-bundle';
import { ModuleWriter } from 'kyr-lang';
import { Expressions } from '../rules/expressions';
import { RandomStreams } from '../rules/random-streams';
import { ModuleInstallations } from './module-installations';

// Who or what fills the roles of a story that waits, where its author left them to be found (guest bound to ?who, of a
// Stage … when at(?who, hall) and owes(?who, party); OR-10640): its Query asked of each (Stagings.asked), and of all
// that answer, one chosen by the staging's identity and theirs, so that the choice is the same however the world came
// to list them, and one more who might have been chosen changes it only by being chosen. Each is of its role's type;
// and no one takes two parts: never the company, nor what another role of the staging is. Nor whoever has joined it,
// but where the condition itself asks for one who has (travelsWith(?who, party)): a favour they ask (OR-11135).
export class FoundRoles {
  // The request with each found role filled, once what it waits for is so; or nothing, while it is not, or no one fits.
  static begun(campaign: Campaign, request: BundleRequest): BundleRequest | undefined {
    const { found, ...rest } = request, { world } = campaign;
    const roles = Object.keys(found ?? {}), asked = ModuleWriter.call(request.awaits!, ...roles.map(r => `?${r}`));
    if (!found) { return world.test(asked) ? request : undefined; }
    const taken = this.taken(campaign, request), fits = new Map<string, string[]>();
    const joined = new Set(Object.keys(campaign.tickState.current.enlisted ?? {}));
    const along = this.along(campaign, request);
    for (const b of world.solve(asked, {})) {
      const ids = roles.map(role => b[`?${role}`]!);
      const fit = ids.every((id, i) => !taken.has(id) && (!joined.has(id) || along.has(i)) && ids.indexOf(id) === i
        && this.typed(campaign, id, found[roles[i]!]!));
      if (fit) { fits.set(ids.join(' '), ids); }
    }
    const chosen = [...fits.values()].map(ids => ({ ids, drawn: this.drawn(campaign, request, ids) }))
      .sort((a, b) => a.drawn - b.drawn)[0];
    return chosen && { ...rest, filled: Object.fromEntries(roles.map((r, i) => [r, chosen.ids[i]!])) };
  }
  private static typed(campaign: Campaign, id: string, type: string): boolean {
    const entity = ModuleInstallations.entity(campaign.world.module, id);
    return !!entity && (type === 'entity' || entity.type === type);
  }
  private static drawn(campaign: Campaign, request: BundleRequest, ids: string[]): number {
    const { current: { seed }, definition: { installations = [] } } = campaign.tickState;
    return new Expressions(RandomStreams.key(seed, 'found', request.randomIdentity ?? request.id,
      ...ids.map(id => RandomStreams.identity(installations, id)))).number('1d1000000000');
  }
  // Which of the roles, by their order, the condition asks for among those who go with the company.
  private static along({ world: { module } }: Campaign, request: BundleRequest): Set<number> {
    const query = module.queries.find(q => q.name === request.awaits), asked = new Set<string>();
    if (!query) { return new Set(); }
    ModuleWriter.conditionCalls(query.body, c => {
      if (c.name === 'travelsWith') { asked.add(c.args[0]!); }
      return c;
    });
    return new Set(query.parameters.flatMap((p, i) => asked.has(p.name) ? [i] : []));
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
