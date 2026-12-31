import { Earned } from 'kyr-lang';
import type { Frame } from '../creation/protocol';
import type { Aspect } from '../presentation/glance-types';
import type { Leaf } from '../presentation/fold';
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
  // The hard cases: a long telling (the drove's own, as a life of it opens at Porthalen), a row whose words wrap and
  // one that is shut, an aim to follow, and someone with much to say.
  static readonly landing = `
  Place landing "the landing" is room outdoors.
  Observe charge at landing as feature when true "For eleven days you have helped Bran ap Ifor walk his cattle down from the fells to sell. The last mile, in the dark, was the worst.".
  Observe arrival at landing as fixture when true "Porthalen came at first light, all salt-houses and masts. The customs-men were waiting at the march-stone with their staves. They counted the cattle, and they took Bran. He went without a word, only throwing his tally-stick down at your feet. The cattle are in the pens behind the customs-house. Your cousin Owain is at your elbow, fourteen and frightened.".
  Place store "the net store" is room indoors.
  Place seabank "the sea-bank" is room outdoors.
  Place stage "the ferry stage" is room outdoors.
  Passage store_door "the store door" is door between landing and store opening when dry(party) "The store is shut until the nets are dry, and Gwil has the key of it.".
  Passage bank_path "the bank path" is path between landing and seabank.
  Passage stage_path "the stage" is path between landing and stage.
  Company party "You" of 1 at landing.
  Relation dry(group). Relation moored(group).
  Objective bank_seen when not been(party, seabank) toward seabank "Go out along the sea-bank before Saturday.".
  Action bail "Bail out the fifth boat and draw her up on the step beside the four others before the tide turns" at landing {
    Requires not moored(actor).
    Time 40 minutes.
    Resolve check(actor, brawn, dc_hard).
    On success { Assert moored(actor). }
  }
  Person gwil "Gwil Pryce" at landing { Role "the boat-wright". Ancestry human. Peaceable. Pronouns he. }
  Topic boat with gwil "Ask Gwil about the fifth boat and who had her out" when true {
    Says "'She was my brother's,' says Gwil. 'He had her out on the night of the high water, when the bank went at the far end and the mere came in over the orchard. There were nine of them on the roof of the chapel, and he made three journeys, and brought off seven. The eighth was a child, and she would not leave go of the ninth. So he went back the fourth time with the lamp gone out. We found the boat on the Sunday, with the oars laid in her as neat as you like. I have not mended her. You may bail her out, if you care to, and see whether she will swim.'".
  }
  Topic notice with gwil "Ask Gwil about the notice" when true { Says "'It is the reeve's word,' says Gwil. 'He has never kept a beast.'". }
  Topic line with gwil "Ask Gwil about the line on the post" when true { Says "'That is where it came to,' says Gwil.". }
  Goal false.`;
  static async frames(): Promise<LookbookRowSet['classical']> {
    const inn = await LookbookClassical.begun(LookbookClassical.inn, 'warrior');
    await LookbookRows.perform(inn.host, 'talk_to(t__warryn)');
    const talk = await LookbookRows.perform(inn.host, 't__road');
    return { place: inn.frame, talk, hall: (await LookbookClassical.begun(LookbookClassical.hall, 'mage')).frame,
      ...await LookbookClassical.hard() };
  }
  private static async hard(): Promise<Pick<LookbookRowSet['classical'], 'long' | 'lead' | 'shut' | 'answer'>> {
    const { host, frame: long } = await LookbookClassical.begun(LookbookClassical.landing, 'warrior');
    const lead = await LookbookRows.perform(host, 'follow:t__bank_seen');
    await LookbookRows.perform(host, 'talk_to(t__gwil)');
    let answer = await LookbookRows.perform(host, 't__boat');
    for (let n = 0; n < 8 && answer.question!.talk!.owed; n++) { answer = await LookbookRows.perform(host, 'focus:on'); }
    return { long: LookbookClassical.told(long), lead: LookbookClassical.toned(lead, ['danger', 'knowledge']), shut: LookbookClassical.closed(long),
      answer: LookbookClassical.toned(answer, ['knowledge', 'danger']) };
  }
  // The page drawn row by row from the question, as the page draws any after a place's first.
  private static asked(frame: Frame): Frame {
    const own = structuredClone(frame), place = own.question!.place;
    if (place) { Object.assign(place, { page: { ...place.page, at: 1 }, controls: [], groups: [] }); }
    return own;
  }
  // All that was to be told there at once, with it the lines the engine keeps for a second look, as an opening
  // tells them.
  private static told(frame: Frame): Frame {
    const own = structuredClone(frame), [arrival, charge] = own.leaf.situation;
    const setting = own.question!.told!.find(t => t.kind === 'setting')!;
    Object.assign(setting, { lines: [charge!, arrival!], held: [] });
    return own;
  }
  // The page's rows after its first bearing these, one to a row, so that colours are seen beside the aim's gold; the
  // rows and the gold are the engine's.
  private static toned(frame: Frame, aspects: readonly Aspect[]): Frame {
    const own = LookbookClassical.asked(frame), { talk, place } = own.question!, asked = talk ?? place!;
    const rows = [...talk?.shown ?? place!.rows].flatMap(r => typeof r === 'string' ? [] : [r.id])
      .filter(id => !asked.marks[id]?.some(l => l.witnesses.some(w => w.aspects.length)));
    aspects.forEach((aspect, i) => {
      const id = rows[i];
      if (id) { asked.marks[id] = [{ id, witnesses: [{ id, aspects: [aspect], reach: { [aspect]: 'now' } }] }] as unknown as Leaf[]; }
    });
    return own;
  }
  // The same place with its shut way among the four, as one stands where nothing better is to be done.
  private static closed(frame: Frame): Frame {
    const own = LookbookClassical.asked(frame), place = own.question!.place!;
    const shut = own.question!.ways?.map(w => w.c).find(c => c.disabled);
    if (!shut) { throw new Error('The landing has no way that is shut'); }
    place.rows = [...place.rows.slice(0, 2), shut, ...place.rows.slice(2, 3)];
    return own;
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
