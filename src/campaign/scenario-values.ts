import { ActionSchemas } from './action-schemas';
import type { BundleSource } from './bundle-source';
import { BundleManifests } from './bundle-manifests';
import { Bricks } from './bricks';
import type { Campaign } from './campaign';
import { ModuleBundle, type BundleRequest } from './module-bundle';
import { TableDraws, type Weighed } from './table-draws';

// Somebody or something a scenario would bring, by its id as it would be installed and its name.
export interface Brought { id: string; name: string }
// A scenario as a value (OR-13789, DR-628): a row of a table, what it is about, the grounds it is of, who or what each
// role it needs would be (none, where nothing answers), the thread it would carry on, and the people, places, things
// and facts it would bring. why: what keeps it out, or what comes before it; none of the one that would be drawn.
export interface ScenarioValue {
  of: string; about?: string; on: string[]; needs: Record<string, string | undefined>; carries?: string;
  brings: { people: Brought[]; places: Brought[]; things: Brought[]; facts: Brought[] }; why?: string;
}
// What each row of a staging's table would be, read where the world stands, with nothing of it installed: its module
// is compiled as installing it would compile it, by the same seed and the same names, into a draft that is let go. A
// row with a role nobody answers is read with that role unbound. For its author and the specs, never for play, which
// compiles the one it draws.
export class ScenarioValues {
  static async of(campaign: Campaign, request: BundleRequest, source: BundleSource): Promise<ScenarioValue[]> {
    const grounds = new Map((await Bricks.rows(request.asks!, source)).map(r => [r.brick, r]));
    const weighed = TableDraws.weighed(campaign, request, { early: true });
    const values = await Promise.all(weighed.map((w, i) => this.value(campaign, { w, request, source },
      { on: grounds.get(w.of)?.on ?? [], ...w.request && i ? { why: `${weighed[0]!.of} comes before it` } : {} })));
    // Those of its order that stand on another ground, which were never of this table.
    const elsewhere = [...grounds.values()].filter(r => !r.stands).map(r => ({ of: r.brick, on: r.on ?? [], needs: {},
      brings: this.none(), why: `it stands on ${r.on!.join(', ')} alone` }));
    return [...values, ...elsewhere];
  }
  private static none(): ScenarioValue['brings'] { return { people: [], places: [], things: [], facts: [] }; }
  private static typed(own: readonly (Brought & { type: string })[], ...types: string[]): Brought[] {
    return own.filter(e => types.includes(e.type)).map(({ id, name }) => ({ id, name }));
  }
  private static async value(campaign: Campaign, { w, request, source }: { w: Weighed; request: BundleRequest;
    source: BundleSource }, said: Pick<ScenarioValue, 'on' | 'why'>): Promise<ScenarioValue> {
    const { row } = w, path = source.resolve(row.bundle), manifest = await BundleManifests.read(path, source);
    const as = { ...w.request ?? TableDraws.asking(request, row) };
    delete as.awaits; delete as.found; delete as.meets;
    const { seed, elapsed, canonless } = campaign.tickState.current;
    const draft = await ModuleBundle.load({ ...as, bundle: path }, { seed, elapsed, canonless,
      installed: [...campaign.installations], names: campaign.names, kinds: campaign.module.catalog,
      vocabulary: campaign.vocabulary.fork(), ...w.request ? {} : { unbound: true } }, source);
    const { module } = draft.instance, labels = ActionSchemas.labels({ ...module,
      entities: [...module.entities, ...campaign.module.entities] });
    const own = module.entities.filter(e => !campaign.module.entities.some(x => x.id === e.id))
      .map(e => ({ id: e.id, name: labels.get(e.id) ?? e.name, type: e.type }));
    const bound = { ...TableDraws.bound(campaign, row.imports), ...w.request?.filled };
    const roles = Object.keys(manifest.roles ?? {}).filter(r => r !== 'party');
    const why = w.why ?? said.why;
    return { of: w.of, ...manifest.about ? { about: manifest.about } : {}, on: said.on,
      needs: Object.fromEntries(roles.map(r => [r, bound[r] && (labels.get(bound[r]) ?? bound[r])])),
      ...w.carries ? { carries: labels.get(w.carries) ?? w.carries } : {},
      brings: { people: this.typed(own, 'group'), places: this.typed(own, 'place'),
        things: this.typed(own, 'thing', 'item'), facts: this.typed(own, 'fact') },
      ...why ? { why } : {} };
  }
}
