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
    const t = await Tiny.start(this.world(...more), {
      horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants', 'people'],
      party: ['Wenna', 'Thea'].map(name => ({ name, raceId: 'human', classId: 'warrior' })) });
    await t.play('aquamarine: Take', 'garnet: Take', '^To the green|^To Ley|^Enter Ley');
    return this.hurt(t, share).follow('far');
  }
  static hurt(t: Tiny, share: number, who = 1): Tiny {
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...t.campaign.readout.partyIds]), { state } = lease.creatures[who]!;
    try { state.hp = Math.floor(state.hp * share); lease.commit(lease.creatures); } finally { lease.release(); }
    t.campaign.refreshProjection();
    return t.look();
  }
}
