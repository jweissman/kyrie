import { Earned } from 'kyr-lang';
import type { Frame } from '../creation/protocol';
import type { LookbookRowSet } from '../../web/lookbook/lookbook-app';
import { EngineHost } from '../../web/engine/engine-host';
import { SingleModule } from '../campaign/single-module';
import { PlaySession } from '../session/play-session';
import { LookbookRows } from './lookbook-rows';

// The frames the classical look is drawn from (OR-14112, DR-682): a place, a talk in it, and a hall of the survival
// game, each a fragment of Kyr played by the engine as the lookbook's other rows are.
export class LookbookClassical {
  static readonly inn = `
  Place common "the inn" is room indoors.
  Observe common_scene at common when true "The common room is long and low, and smells of peat and wet wool. Rain runs on the shutters. Nobody has taken the settle by the fire.".
  Place yard "the yard" is room outdoors.
  Place loft "the loft" is room indoors.
  Passage door "the yard door" is doorway between common and yard.
  Passage stair "the loft stair" is stair between common and loft.
  Company party "You" of 1 at common.
  Relation fed(group).
  Initially Set quantity(party, gold) to 12.
  Action supper "Eat a supper by the fire" at common {
    Requires not fed(actor) and quantity(actor, gold) >= 3.
    Time 20 minutes.
    On success { Decrease quantity(actor, gold) by 3. Assert fed(actor). }
  }
  Person warryn "Warryn" at common { Role "the innkeeper". Ancestry human. Peaceable. Pronouns she. }
  Topic road with warryn "Ask Warryn about the road" when true {
    Says "'It goes on over the moss,' says Warryn. 'The carters took it until the lights began. Now they go round by the ford, and lose a day.'".
  }
  Topic lights with warryn "Ask Warryn about the lights" when true {
    Says "'Two of them, low down,' says Warryn. 'They wait for whoever is last.'".
  }
  Topic bed with warryn "Ask Warryn for a bed" when true { Says "'The loft is dry,' says Warryn.". }
  Goal false.`;
  // A hall between two onsets, its charms on the floor (DR-683).
  static readonly hall = `
  Place hall "the keep's great hall" is room indoors.
  Place below "the next hall" is room indoors.
  Passage steps "the steps down" is steps between hall and below.
  Observe hall_scene at hall when true "The hall is quiet for a breath. Two charms lie on the stone where the last one fell, and more of them are on the far steps.".
  Company party "You" of 1 at hall.
  Relation charmed(group).
  Action fork "Take the charm of the fork" at hall { Requires not charmed(actor). Time 1 minute. On success { Assert charmed(actor). } }
  Action echo "Take the charm of the echo" at hall { Requires not charmed(actor). Time 1 minute. On success { Assert charmed(actor). } }
  Action sell "Sell both for 9 coin" at hall { Requires not charmed(actor). Time 1 minute.
    On success { Increase quantity(actor, gold) by 9. Assert charmed(actor). } }
  Goal false.`;
  static async frames(): Promise<LookbookRowSet['classical']> {
    const inn = await LookbookClassical.begun(LookbookClassical.inn, 'warrior');
    await LookbookRows.perform(inn.host, 'talk_to(t__warryn)');
    const talk = await LookbookRows.perform(inn.host, 't__road');
    return { place: inn.frame, talk, hall: (await LookbookClassical.begun(LookbookClassical.hall, 'mage')).frame };
  }
  private static async begun(fragment: string, classId: string): Promise<{ host: EngineHost; frame: Frame }> {
    const { source, campaign } = SingleModule.source(fragment,
      { party: [{ name: 'Wenna', raceId: 'human', classId, level: 4 }] });
    const session = await PlaySession.start(campaign, 'lookbook', source);
    Earned.grant(session.campaign);
    const host = new EngineHost(LookbookClassical.unheard);
    return { host, frame: LookbookRows.kept(host.adopt(session)) };
  }
  private static unheard(): void { /* the host's messages are no row of the lookbook */ }
}
