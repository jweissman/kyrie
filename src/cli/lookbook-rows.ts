import { SingleModule } from '../campaign/single-module';
import { PlaySession } from '../session/play-session';
import { Earned } from '../lang/index';
import { EngineHost } from '../../web/engine/engine-host';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import type { Catalog, Frame, Setting } from '../creation/protocol';
import type { LookbookRowSet } from '../../web/lookbook/lookbook-app';
import making from '../../data/origins/making.json';

// The lookbook's rows (OR-543): one fixed fragment of Kyr played by the engine's own host as the page's worker plays
// it, and the frames it answers kept as they come; and a life being made by the engine's own making, on a fixed
// setting. Every specimen of the lookbook is drawn from these by the game's own components, so that what it shows is
// what the engine says and the page draws, never a picture of it. A tiny world: it draws no country, so it starts in
// a fraction of a second and changes only where the engine's rows or the page's components do.
export class LookbookRows {
  static readonly file = 'web/lookbook/rows.generated.json';
  static readonly fragment = `
  Place green "the green" is room at 0, 0 outdoors.
  Place smithy "the smithy" is room at 1, 0 indoors.
  Place barrow "the barrow" is room at 0, 1 outdoors.
  Passage door "the smithy door" is doorway between green and smithy.
  Passage lane "the north lane" is path between green and barrow.
  Company party "You" of 1 at green.
  Objective barrow_seen when not been(party, barrow) toward barrow "Go up to the barrow on the hill.".
  Thing well "the well" at green {
    State full "The well's bucket is down.".
    State drawn "The bucket is up, full of black water.".
    Change draw "Draw up the bucket" from full to drawn.
  }
  Person wenna "Wenna" at green { Role "the smith's daughter". Ancestry human. Peaceable. Pronouns she. }
  Topic road with wenna "Ask Wenna about the road" when true {
    Says "'The road north goes up past the barrow,' says Wenna. 'Nobody takes it after dark. The carters go round by the ford, and lose a day. My father says the barrow is only a hill. He has never been up it.'".
  }
  Topic smithy with wenna "Ask Wenna about the smithy" when true {
    Says "'The forge has been cold a week,' says Wenna.".
  }
  Goal false.`;
  static async make(): Promise<LookbookRowSet> {
    return { frames: await LookbookRows.frames(), making: LookbookRows.making() };
  }
  // The scene at rest; its aim followed; Wenna turned to; and asked about the road, a turn of hers owed.
  static async frames(): Promise<LookbookRowSet['frames']> {
    const { source, campaign } = SingleModule.source(LookbookRows.fragment,
      { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 4 }] });
    const session = await PlaySession.start(campaign, 'lookbook', source);
    Earned.grant(session.campaign);
    const host = new EngineHost(LookbookRows.unheard), scene = LookbookRows.kept(host.adopt(session));
    const followed = await LookbookRows.perform(host, 'follow:t__barrow_seen');
    const met = await LookbookRows.perform(host, 'talk_to(t__wenna)');
    return { scene, followed, met, told: await LookbookRows.perform(host, 't__road') };
  }
  static async perform(host: EngineHost, command: string): Promise<Frame> {
    return LookbookRows.kept(await host.handle({ kind: 'perform', command }) as Frame);
  }
  // A life made in a fixed setting (the making's own offers), at the sign and at the calling.
  static making(): LookbookRowSet['making'] {
    const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
    const setting: Setting = { title: 'The green', generated: true, pitch: { heading: '', text: '' }, names,
      party: [Creation.protagonist('human', 'lookbook', names)],
      offers: { ancestries: making.ancestries, callings: making.callings, perks: making.perks,
        unasked: ['before', 'trade'] } };
    const e = new EngineCreation();
    e.begun(setting, { campaign: 'generated', seed: 'lookbook' });
    e.choose('presenting', 'she');
    const people = e.state();
    e.choose('sign', 'sign_fox');
    return { setting, catalog: LookbookRows.catalog(), steps: { people, calling: e.state() } };
  }
  // The catalog as the making's page reads it, its callings and lives by name alone (their rules are the handbooks').
  static catalog(): Catalog {
    const c = Creation.catalog();
    return { ...c, campaigns: [],
      callings: c.callings.map(k => ({ ...k, entry: undefined, skills: [], weapons: [], braces: [],
        specializations: k.specializations.map(s => ({ ...s, first: [] })) })),
      backgrounds: c.backgrounds.map(b => ({ id: b.id, name: b.name, kind: b.kind })) } as unknown as Catalog;
  }
  // As the page has it, without what differs from one run or one machine to the next: how long it took, and where the
  // fragment's campaign was written (its transcript's scenario, a path of this checkout's).
  static kept(frame: Frame): Frame {
    const kept: Partial<Frame> = { ...frame, transcript: { ...frame.transcript, scenario: 'lookbook' } };
    delete kept.timing;
    return kept as Frame;
  }
  private static unheard(): void { /* the host's messages (kept games, progress) are no row of the lookbook */ }
  static text(rows: LookbookRowSet): string { return `${JSON.stringify(rows, null, 1)}\n`; }
}
