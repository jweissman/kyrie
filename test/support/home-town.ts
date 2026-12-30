import type { CreatureStore } from '../../src/creature-store';
import { Tiny } from './tiny';

// A small town come home to from a den with two finds, an aim beyond it by the road (OR-13283): a trader at the gate
// who buys such things and owes a bounty, and a farmer's bed for a coin. Nobody in it is known by an id of any other
// town: whoever here buys, and whoever here lets a bed.
export class HomeTown {
  static world(...more: string[]): string {
    return `
  Place ley "Ley" is settlement. Place green "the green" is room within ley outdoors.
  Place gate "the gate" is room within ley outdoors. Place house "the long house" is room within ley indoors.
  Place den "the den" is region outdoors. Place mill "the old mill" is region outdoors.
  Passage lane "the lane" is path between green and gate taking 2 minutes.
  Passage door "the house door" is door between green and house.
  Passage track "the track" is path between green and den taking 20 minutes.
  Passage road "the road" is road between green and mill taking 60 minutes.
  Person osk "Osk" at gate { Role "a trader". Ancestry human. Peaceable. Pronouns he. }
  Person ruth "Ruth Coll" at house { Role "a farmer". Ancestry human. Peaceable. Pronouns she.
    Offers lodging "a bed by the fire" for 1 coin. }
  Initially Assert buysValuables(osk). Initially Set quantity(osk, gold) to 500.
  Item gem is aquamarine at den. Item ring is garnet at den.
  Relation paid(group). Relation rats(group).
  Topic bounty with osk "Claim from Osk the bounty on the rats" when rats(actor) and not paid(actor) once { Says "'Fair,' says Osk.".
    On discuss { Assert paid(actor). Increase quantity(actor, gold) by 5. } }
  Company party "You" of 2 at den. Initially Set quantity(party, gold) to 10.
  Objective far when not been(party, mill) toward mill "Go to {mill}.".
  ${more.join('\n  ')}
  Goal false.`;
  }
  static readonly owed = 'Initially Assert rats(party).';
  // Come home with both finds, the second of the company with this share of their hit points.
  static async come(share: number, ...more: string[]): Promise<Tiny> {
    const t = await this.start(this.world(...more));
    await t.play('aquamarine: Take', 'garnet: Take', '^To the green|^To Ley|^Enter Ley');
    return this.hurt(t, share).follow('far');
  }
  // With what brings somebody round (roles) where one of them is cold to the company.
  private static start(world: string): Promise<Tiny> {
    return Tiny.start(world, { horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants', 'people',
      ...world.includes('soured(') ? ['roles'] : []],
      party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })) });
  }
  // On the green at this hour, whole and fed, with nothing to sell and so much coin; about to go to the mill, to a wood
  // on the town's own ground (glade), or down under it (vault).
  static async at(hour: string, { gold = 10, to = 'mill' }: { gold?: number; to?: 'mill' | 'glade' | 'vault' } = {}):
    Promise<Tiny> {
    const world = this.world('Initially Set quantity(party, rations) to 3.',
      'Place wood "the wood" is site within ley outdoors. Place glade "the glade" is room within wood outdoors.',
      'Passage ride "the ride" is path between green and glade taking 15 minutes.',
      'Place vault "the vault" is room within ley underground.',
      'Passage steps "the steps" is stair between green and vault taking 1 minutes.');
    const t = (await this.start(world.replace('of 2 at den', 'of 2 at green').replace('gold) to 10', `gold) to ${gold}`)
      .replace('been(party, mill) toward mill "Go to {mill}."', `been(party, ${to}) toward ${to} "Go to {${to}}."`)))
      .follow('far');
    await t.play(`=${hour}`);
    return t;
  }
  static hurt(t: Tiny, share: number, who = 1): Tiny {
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...t.campaign.readout.partyIds]), { state } = lease.creatures[who]!;
    try { state.hp = Math.floor(state.hp * share); lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
    return t.look();
  }
}
