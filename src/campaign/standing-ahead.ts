import { EntityIndex, ModuleWriter, type Operator } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import type { Creature } from '../creature';
import type { Battle } from '../battle';
import { CreatureStore } from '../creature-store';
import { FightLease } from '../fight-lease';
import { Environment } from './environment';
import { FieldResolver } from './field-resolver';

// The company as an act offered here would leave it: rested (a bed, a camp, a healer's hour), warded, with a light lit
// in the dark, or with whoever would join it. Every fight a page weighs is another fight for a company that stands
// otherwise, so the page after a night's rest, or after a companion was asked along, had weighed all of a dungeon's
// bands again at the act: 534 fights and 318, more than a second (OR-13131). While the player reads the page that
// offers it, they are played for the company it would leave (ReckonedAhead). A guess at what is worth playing, never
// at what is said: each fight is kept by who stands in it and how, so one guessed wrong is never read.
// lasting: whether a spell is a ward that lasts, as the page leads one (Tending.ward).
export class StandingAhead {
  static of(campaign: CampaignView, lasting: (technique: string) => boolean): CampaignView[] {
    const out = new Map<string, CampaignView>(), { partyIds } = campaign.readout;
    const now = this.key(this.those(campaign, partyIds));
    for (const act of campaign.offered()) {
      const left = this.after(campaign, act, lasting);
      if (!left || this.key(left) === now) { continue; }
      out.set(this.key(left), this.standing(campaign, left, left.map(c => c.id)));
    }
    return [...out.values(), ...this.lit(campaign)];
  }
  // One in the dark, with a light lit: the first thing it is led to there.
  private static lit(campaign: CampaignView): CampaignView[] {
    const { world, playerActor: you } = campaign;
    return !you || !Environment.dark(world, you, [you]).dark ? [] : [Object.create(campaign, { world: {
      value: world.apply([{ kind: 'assert', call: ModuleWriter.call('capable', you, 'light') }]) } }) as CampaignView];
  }
  // As a fight would leave it, won by the next blow: as they stand in it now (FightLease), the last of the foes down.
  // Of sixteen fights of three lives, the blow that ended it left the company as it stood when asked for it in fifteen.
  // None while the foes have more than half the life they came with: no blow ends it, nor do they yet lose heart.
  static won(campaign: CampaignView, battle: Battle): CampaignView | undefined {
    const { catalog, state: { combatants } } = battle, foes = combatants.filter(f => f.team !== 'fighters');
    const came = foes.reduce((sum, f) => sum + (battle.original(f.id)?.state.hp ?? 0), 0);
    if (foes.reduce((sum, f) => sum + f.hp, 0) * 2 > came) { return undefined; }
    const those = combatants.flatMap(f => battle.original(f.id) ?? []), store = new CreatureStore(catalog, those);
    FightLease.commit(store.acquire(those.map(c => c.id)),
      combatants.filter(f => battle.original(f.id)).map(f => foes.includes(f) ? { ...f, hp: 0 } : f));
    return this.standing(campaign, store.live);
  }
  private static key(company: readonly Creature[]): string {
    return JSON.stringify(company.map(c => [c.id, c.state, c.base]));
  }
  private static those({ readout }: CampaignView, ids: readonly string[]): Creature[] {
    return ids.flatMap(id => readout.creatures.filter(c => c.id === id));
  }
  // The company's creatures after an act: by the rule the act itself comes to (FieldResolver), on a copy of them.
  private static after(campaign: CampaignView, act: Operator, lasting: (technique: string) => boolean):
    Creature[] | undefined {
    const { partyIds, inhabitants } = campaign.readout, does = act.resolve?.name;
    if (does === 'enlist') { return this.those(campaign, [...partyIds, ...inhabitants[act.resolve!.args[0]!] ?? []]); }
    if (!this.rests(campaign, act) && !(this.wards(campaign, act) && lasting(act.bindings!.technique ?? ''))) { return undefined; }
    const store = new CreatureStore(campaign.catalog, this.those(campaign, partyIds));
    FieldResolver.resolve(act, { module: campaign.module, creatures: store, world: campaign.world,
      actors: [...campaign.live], seed: 'ahead' });
    return partyIds.map(id => store.get(id));
  }
  private static rests({ playerActor }: CampaignView, { resolve }: Operator): boolean {
    return ['recover', 'rough', 'tend'].includes(resolve?.name ?? '') && resolve!.args[0] === playerActor;
  }
  // A spell laid on the one who plays.
  private static wards({ module, partyIds }: CampaignView, { resolve, bindings: b }: Operator): boolean {
    return resolve?.name === 'invoke' && !!b?.recipient
      && EntityIndex.of(module.entities).byId.get(b.recipient)?.creatureId === partyIds[0];
  }
  // The campaign as it stands, with these creatures so, and the company of these.
  private static standing(campaign: CampaignView, left: readonly Creature[],
    partyIds = campaign.readout.partyIds): CampaignView {
    const was = campaign.readout, creatures = was.creatures.map(c => left.find(x => x.id === c.id) ?? c);
    const readout = Object.create(was, { partyIds: { value: partyIds }, creatures: { value: creatures } }) as unknown;
    return Object.create(campaign, { readout: { value: readout } }) as CampaignView;
  }
}
