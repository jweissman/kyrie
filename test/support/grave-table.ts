import { KyrTemplates } from '../../src/world/kyr-template';
import { Village } from '../../src/world/village';
import { TinyCrypt } from './tiny-crypt';
import type { Tiny } from './tiny';

// A story of the grave table (data/situations/bricks.json) in the crypt under a village, as the author writes the crypt
// (TinyCrypt), its beast gone before the company comes: a smith and a healer above, the smith's promise to her
// (village.kyrt's `promise`) and who heard it; and past the broken wall whoever keeps the way down. Staged by its own
// name, or as any that stands on a grave, as the company comes home the first time or is on the steps again.
export class GraveTable {
  static readonly smith = 't__v_smith';
  static readonly healer = 't__v_innkeeper';
  static readonly leader = 't__v_keeper';
  static readonly kyr = `Place v_smithy "the smithy" is room within v outdoors.
  Passage v_smithy_door "the path to the smithy" is path between v_green and v_smithy taking 1 minutes.
  Place v_taproom "the healer's house" is room within v.
  Passage v_taproom_door "the healer's door" is path between v_green and v_taproom taking 1 minutes.
  Person v_smith "Nan Pell" at v_smithy { Role "the smith". Ancestry human. Peaceable. Pronouns she. }
  Person v_innkeeper "Ede Marl" at v_taproom { Role "the healer". Ancestry human. Peaceable. Pronouns she. }
  Entity v_word: fact "Nan Pell promised Ede Marl to go to the fallen stones with the last keeper.".
  Initially Assert doneBy(v_word, v_smith). Initially Assert doneTo(v_word, v_innkeeper).
  Initially Assert witnessed(v_priest, v_word). Initially Assert owedFor(v_word).
  Person v_keeper "the burned man" at deep { Role "one who will not lie down". Species zombie. Numbers 1. Level 1. Temperament territorial. Lair deep. }
  Relation v_told(group).
  Action v_wait "Wait on the green" at v_green { Requires able(actor). Time 1. Result "You wait.". }
  Action v_hear "Hear what the smith promised" at v_green { Requires not v_told(actor). Time 1 minute.
    On success { Assert v_told(actor). Assert knows(actor, v_word). } Result "You hear it.". }
  Rule v_cleared when at(v_crypt_foe, v_crypt_bones) { Retract at(v_crypt_foe, v_crypt_bones). Assert quit(v_crypt_foe). }`;
  // How often the company has come home from below, as the village counts it.
  private static readonly homes = KyrTemplates.group(Village.template, 'homes', { t: 'v', w: 'deep' }, 'homes').join('\n  ');
  // stage: what is staged, `at …` its place and what it waits for and binds.
  static start(stage: string, { callings = ['warrior'], more = '' }: { callings?: string[]; more?: string } = {}): Promise<Tiny> {
    return TinyCrypt.start({ foe: 'rat' }, callings, `${this.kyr}\n  ${this.homes}\n  ${stage}\n  ${more}`,
      { beyond: ['care', 'dominion', 'services', 'belief', 'needs'] });
  }
  // Down to the founder's vault, and back up to the green, a room at a time.
  static readonly down = ['To the green', 'To the church', 'Down to the crypt', 'bone-house', 'vault'];
  static readonly up = ['bone-house', 'To the crypt', 'church', 'To the green'];
  // The rows the page leads with (four at the most), by their words.
  static rows(t: Tiny): string[] { return t.glance.offer!.primary.map(r => r.label); }
}
