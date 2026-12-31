import { ModuleWriter } from 'kyr-lang';
import { KyrTemplates } from '../../src/world/kyr-template';
import { Village } from '../../src/world/village';
import { Pursuit } from '../../src/session/pursuit';
import { Tiny } from './tiny';

// The village's three stories over one set of people (OR-13623; doc/design/2026-12-30-three-stories-one-cast.md), in a
// fragment: Aiden the priest, Finnan the healer, Osgar the trader and Pernel the smith; the bell found under the stones
// (missing-bell), the founder's bushel out of the crypt (founders-bushel) and the room of glass in the last field
// (growing-room). What Pernel promised Finnan is the village's own Kyr (village.kyrt's promise), and the way to the fen
// is the first lead of the town's (notice.kyrt's returnlead). 'three' stages the three as they were before, each with
// nobody bound to its new part, and the promise never made.
export class OneCast {
  static readonly people = { priest: 't__v_priest', healer: 't__v_innkeeper', trader: 't__v_merchant', smith: 't__v_smith' };
  static readonly word = 't__v_word';
  static kyr(cast: 'one' | 'three', more = ''): string {
    const one = cast === 'one', part = (words: string) => one ? words : '';
    return `Place v "Ley" is settlement.
  Place v_green "the green" is room within v outdoors.
  Place v_shrine "the church" is room within v.
  Place v_shop "the gate" is room within v outdoors.
  Place v_taproom "Finnan's house" is room within v.
  Place v_smithy "the smithy" is room within v outdoors.
  Place v_wood "the wood" is site.
  Place v_wood_edge "the edge of the wood" is room within v_wood outdoors.
  Place v_wood_stones "the fallen stones" is room within v_wood outdoors.
  Place v_way "the way to the fen" is room within v_wood outdoors.
  Place v_crypt_bones "the bone-house" is room within v underground 1 down.
  Place v_ud "the stair foot" is room underground 1 down.
  Passage v_shrine_door "the church door" is path between v_green and v_shrine taking 1 minutes.
  Passage v_shop_door "the lane to the gate" is path between v_green and v_shop taking 1 minutes.
  Passage v_inn_door "Finnan's door" is path between v_green and v_taproom taking 1 minutes.
  Passage v_smithy_door "the path to the smithy" is path between v_green and v_smithy taking 1 minutes.
  Passage v_crypt_stair "the steps down" is stair between v_shrine and v_crypt_bones.
  Passage v_field "the field path" is path between v_green and v_wood_edge taking 10 minutes.
  Passage v_ride "the ride" is path between v_wood_edge and v_wood_stones taking 30 minutes.
  Passage v_way_track "the east track" is path between v_wood_edge and v_way taking 30 minutes hidden until v_way_known.
  Passage v_wood_down "the dark slot" is stair between v_wood_stones and v_ud.
  Person v_priest "Aiden" at v_shrine { Role "a priest". Peaceable. Pronouns he. }
  Person v_innkeeper "Finnan" at v_taproom { Role "a healer". Peaceable. Pronouns she. }
  Person v_merchant "Osgar" at v_shop { Role "a trader". Peaceable. Pronouns he. }
  Person v_smith "Pernel" at v_smithy { Role "a smith". Peaceable. Pronouns she. }
  Kind bell_kind "the shrine's bell" is gear worth 6 weighing 1 described "A bronze hand-bell.".
  Item v_bell "a bronze hand-bell" is bell_kind nowhere.
  Initially Assert probeable(v_bell). Initially Assert suits(v_bell, looking).
  Kind tub_kind "a silver corn-measure" is treasure worth 54 weighing 12 described "A silver tub.".
  Item v_tub "a silver corn-measure" is tub_kind nowhere.
  Rule given_bell when at(party, v_ud) once { Give v_bell to party. }
  Rule given_tub when at(party, v_crypt_bones) once { Give v_tub to party. }
  Entity v_way_known: fact "A track goes east from {v_wood_edge}, toward the fen.".
  Relation v_fen_lead_led(group).
  Objective v_fen_lead_aim when (v_fen_lead_led(party)${one ? ' or knows(party, v_answered)' : ''}) and not been(party, v_way) toward v_way "Take the east track from {v_wood_edge} toward the fen.".
  ${one ? KyrTemplates.group(Village.template, 'homes', { t: 'v', w: 'v_ud' }, 'one cast').join('\n  ') : ''}
  ${one ? KyrTemplates.group(Village.template, 'promise', { t: 'v', w: 'v_ud', id: 'v_fen_lead', way: 'v_way',
    track: '"A track goes east from {v_wood_edge}, toward the fen."' }, 'one cast').join('\n  ') : ''}
  Stage v_missing "the missing bell" of missing-bell at v_shrine when carries(party, v_bell) {
    room bound to v_taproom. keeper bound to v_priest. teller bound to v_innkeeper. trader bound to v_merchant. bell bound to v_bell. ${part('friend bound to v_smith.')}
  }
  Stage v_bushel "the founder's bushel" of founders-bushel at v_shrine when carries(party, v_tub) {
    shop bound to v_shop. keeper bound to v_priest. trader bound to v_merchant. bushel bound to v_tub. ${part('ninth bound to v_smith. forge bound to v_smithy.')}
  }
  Stage v_grows "the room in the barley" of growing-room at v_wood_edge {
    wood bound to v_wood. deep bound to v_ud. buyer bound to v_innkeeper. ${part('farm bound to v_smith.')}
  }
  ${more}
  Company party "You" of 1 at v_green.`;
  }
  static start(cast: 'one' | 'three' = 'one', more = ''): Promise<Tiny> {
    return Tiny.start(this.kyr(cast, more), { seed: 'one-cast', party: [{ name: 'Wren', raceId: 'human', classId: 'warrior' }],
      horizon: ['bonds', 'belief', 'dominion', 'services', 'inhabitants', 'belongings', 'conflict', 'probing'] });
  }
  // Down and home again, by the crypt, and then by the stones.
  static readonly once = ['>t__v_shrine', '>t__v_crypt_bones', '>t__v_shrine', '>t__v_green'];
  static readonly again = ['>t__v_wood_stones', '>t__v_ud', '>t__v_wood_stones', '>t__v_green'];
  static get twice(): string[] { return [...this.once, ...this.again]; }
  // The tub brought up, found short by the trader, and the keeper told so.
  static readonly short = [...this.once, '>t__v_shop', '>t__v_shrine', '^Tell Aiden the founder', '^Take your leave'];
  static readonly night = ['Wait until dark', 'Wait until first light'];
  static async said(t: Tiny, ...steps: string[]): Promise<string> {
    const from = t.journey.taken.length;
    await t.play(...steps);
    return t.journey.taken.slice(from).map(x => x.told ?? '').join(' ');
  }
  static follow(t: Tiny, aim: string): void { Pursuit.follow(t.campaign, aim); t.look(); }
  static offers(t: Tiny): string[] { return t.journey.choices().map(c => c.label); }
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.test(ModuleWriter.call(name, ...args));
  }
  static coin(t: Tiny): number { return t.world.number(ModuleWriter.call('quantity', 'party', 'gold')); }
  static owes(t: Tiny): boolean { return this.holds(t, 'owesWord', this.people.smith, this.people.healer); }
}
