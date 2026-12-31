import { ModuleWriter } from 'kyr-lang';
import { PlayerView } from '../../src/presentation/player-view';
import { Tiny } from './tiny';

// A town with a trouble that somebody of it knows of (data/rules/bonds.kyr: bringsUp), and the places it leads to:
// test/small/trouble-brought-up and test/trouble-again.
export class Troubled {
  // A green with a shrine off it, a mill and a hut on the road; the priest knows of the mill, the seller of the hut.
  static start(more = '', at = 'road'): Promise<Tiny> {
    return Tiny.start(`Place ley "Ley" is settlement. Place green "the green" is room within ley outdoors.
  Place shrine "the shrine" is room within ley.
  Place road "the road" is room outdoors.
  Place mill "the mill" is room outdoors. Place hut "the hut" is room outdoors.
  Passage door "the shrine door" is path between green and shrine taking 1 minutes.
  Passage lane "the lane" is path between green and road taking 5 minutes.
  Passage beck "the beck path" is path between road and mill taking 5 minutes.
  Passage shore "the shore path" is path between mill and hut taking 5 minutes.
  Person ned "Ned" at shrine { Role "a priest". Peaceable. Pronouns he. }
  Entity mill_told: fact "Nobody grinds at the mill.". Entity hut_told: fact "The lamp is gone from the hut.".
  Initially Assert leadsTo(mill_told, mill). Initially Assert leadsTo(hut_told, hut).
  Initially Assert bringsUp(ned, mill_told).
  Rule mill_said when bringingUp(?who, mill_told) says "'Nobody grinds at the mill,' says {?who}." teaches mill_told { Assert toldBy(party, ?who, mill_told). Retract bringingUp(?who, mill_told). }
  Rule hut_said when bringingUp(?who, hut_told) says "'The lamp is gone from the hut,' says {?who}." teaches hut_told { Assert toldBy(party, ?who, hut_told). Retract bringingUp(?who, hut_told). }
  Rule mill_again when remindingOf(?who, mill_told) says "'It is idle yet,' says {?who}. 'I told you of the mill.'" { Retract remindingOf(?who, mill_told). }
  Objective mill_go when knows(party, mill_told) and not been(party, mill) toward mill "Go out to the mill about the grinding.".
  Objective hut_go when knows(party, hut_told) and not been(party, hut) toward hut "Go out to the hut about the lamp.".
  ${more}
  Company party "You" of 1 at ${at}.`, { horizon: ['bonds'], seed: 'troubled' });
  }
  static readonly both = 'Initially Assert bringsUp(ned, hut_told).';
  static knows(t: Tiny): string[] {
    return ['mill', 'hut'].filter(x => t.campaign.world.related('knows', 'party').some(r => r.args[1] === `t__${x}_told`));
  }
  static lit(t: Tiny): Promise<Tiny> {
    return t.perform(PlayerView.choices(t.campaign).find(c => c.choice.name === 'Light the post')!.choice.id);
  }
  // As if a day had gone by since the last trouble was brought up, with none of it waited.
  static later(t: Tiny): Tiny {
    t.campaign.commitWorld(t.world.apply([{ kind: 'set', call: ModuleWriter.call('broughtUpNext', 'clock'),
      value: { kind: 'number', value: 0 } }]));
    return t;
  }
  static rows(t: Tiny): string[] { return t.glance.acts.map(a => a.label); }
}
