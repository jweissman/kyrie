import { SingleModule } from '../campaign/single-module';
import { PlaySession } from '../session/play-session';
import { Earned } from 'kyr-lang';
import { EngineHost } from '../../web/engine/engine-host';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import type { Choice } from '../presentation/choice-list';
import type { Catalog, Frame, Setting } from '../creation/protocol';
import type { LookbookRowSet } from '../../web/lookbook/lookbook-app';
import { LookbookClassical } from './lookbook-classical';
import making from '../../data/origins/making.json';

// The lookbook's rows (OR-543): one fixed fragment of Kyr played by the engine's own host as the page's worker plays
// it, and the frames it answers kept as they come; and a life being made by the engine's own making, on a fixed
// setting. Every specimen of the lookbook is drawn from these by the game's own components, so that what it shows is
// what the engine says and the page draws, never a picture of it. A tiny world: it draws no country, so it starts in
// a fraction of a second and changes only where the engine's rows or the page's components do.
export class LookbookRows {
  static readonly file = 'web/lookbook/rows.generated.json';
  static readonly fragment = `
  Place green "the green" is room outdoors.
  Place smithy "the smithy" is room indoors.
  Place barrow "the barrow" is room outdoors.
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
  // A fight, in a world of its own: two of a company against three wolves, one of the company bitten and bleeding, one
  // hidden, and a wolf blinded by the first act.
  static readonly brawl = `
  Place yard "the yard" is room outdoors.
  Place byre "the byre" is room indoors.
  Passage door "the byre door" is doorway between yard and byre.
  Company party "You" of 2 at yard.
  Person wolves "the wolves" at yard { Role "wolves come down from the hill". Species wolf. Numbers 3. Level 1. Lair yard. }
  Goal false.`;
  // A hall whose rows say what a row may say beside its words (OR-14111): what it costs, what it takes and risks, and
  // why it is shut.
  static readonly inn = `
  Place hall "the hall" is room indoors.
  Place cellar "the cellar" is room indoors.
  Place loft "the loft" is room indoors.
  Passage hatch "the cellar hatch" is door between hall and cellar opening when fed(party) "The cellar hatch is barred from below.".
  Passage stair "the loft stair" is stair between hall and loft.
  Company party "You" of 1 at hall.
  Relation fed(group). Relation lifted(group).
  Initially Set quantity(party, gold) to 12.
  Action supper "Eat a supper by the fire" at hall {
    Requires not fed(actor) and quantity(actor, gold) >= 3.
    Time 20 minutes.
    On success { Decrease quantity(actor, gold) by 3. Assert fed(actor). }
  }
  Action lift "Lift the great stone by the door" at hall {
    Requires not lifted(actor).
    Time 2 hours.
    Resolve check(actor, brawn, dc_hard).
    On success { Assert lifted(actor). }
  }
  Goal false.`;
  static async make(): Promise<LookbookRowSet> {
    const frames = { ...await LookbookRows.frames(), fight: await LookbookRows.fight() };
    return { frames, states: await LookbookRows.states(), classical: await LookbookClassical.frames(),
      making: LookbookRows.making() };
  }
  // A row of each kind the hall has, and the depths they are drawn by; the rest of its frame is no row of the lookbook.
  static async states(): Promise<LookbookRowSet['states']> {
    const { source, campaign } = SingleModule.source(LookbookRows.inn,
      { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 4 }] });
    const frame = new EngineHost(LookbookRows.unheard).adopt(await PlaySession.start(campaign, 'lookbook', source));
    const q = frame.question!, place = q.place!, all = [...place.rows, ...q.ways?.map(w => w.c) ?? []];
    const rows = { neutral: LookbookRows.one('a way', all.find(c => c.moves && !c.disabled)),
      aside: LookbookRows.one('a risk', all.find(c => c.looks)), cost: LookbookRows.one('paid for', all.find(c => c.costs)),
      shut: LookbookRows.one('shut', all.find(c => c.disabled)) };
    const depths = Object.fromEntries(Object.values(rows).flatMap(c => {
      const depth = place.depths?.[c.id];
      return depth ? [[c.id, depth]] : [];
    }));
    return { rows, depths };
  }
  private static one(what: string, found: Choice | undefined): Choice {
    if (!found) { throw new Error(`The lookbook's hall has no row that is ${what}`); }
    return found;
  }
  // The scene at rest; its aim followed; Wenna turned to; and asked about the road, a turn of hers owed.
  static async frames(): Promise<Omit<LookbookRowSet['frames'], 'fight'>> {
    const { source, campaign } = SingleModule.source(LookbookRows.fragment,
      { party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 4 }] });
    const session = await PlaySession.start(campaign, 'lookbook', source);
    Earned.grant(session.campaign);
    const host = new EngineHost(LookbookRows.unheard), scene = LookbookRows.kept(host.adopt(session));
    const followed = await LookbookRows.perform(host, 'follow:t__barrow_seen');
    const met = await LookbookRows.perform(host, 'talk_to(t__wenna)');
    return { scene, followed, met, told: await LookbookRows.perform(host, 't__road') };
  }
  // The fight past its threshold, on a turn of the company's: fought on by the company's own tactics, but that whoever
  // can play a trick plays it on the second wolf, until a wolf is under something. A fight's act is answered only when
  // the fight is over, so each of its frames is taken as the page is sent it.
  static async fight(): Promise<Frame> {
    const { source, campaign } = SingleModule.source(LookbookRows.brawl, { party: [
      { name: 'Wenna', raceId: 'human', classId: 'cleric', level: 2 },
      { name: 'Odo', raceId: 'human', classId: 'thief', level: 2 }] });
    const session = await PlaySession.start(campaign, 'lookbook', source), told: Frame[] = [];
    const host = new EngineHost(m => { if (m.kind === 'frame') { told.push(m.frame); } });
    host.adopt(session);
    void host.handle({ kind: 'perform', command: 'attack(t__wolves)' });
    let frame = await LookbookRows.turn(told, 0);
    for (let n = 0; n < 8 && !frame.combat!.foes.some(f => f.statuses.length); n++) {
      const from = told.length, second = frame.combat!.foes[1]!.id;
      const trick = frame.combat!.abilities.some(a => a.id === 'dirty_trick' && a.targets.some(t => t.id === second));
      void host.handle({ kind: 'fight', ...trick ? { choice: `dirty_trick>${second}` } : {} });
      frame = await LookbookRows.turn(told, from);
    }
    return LookbookRows.kept(frame);
  }
  // The next of the frames told after these that waits on the company, or that ends the fight.
  private static async turn(told: readonly Frame[], from: number): Promise<Frame> {
    for (let i = 0; i < 4000; i++) {
      const frame = told.slice(from).findLast(f => f.combat?.ours || f.combat?.outcome);
      if (frame) { return frame; }
      await new Promise(done => { setTimeout(done, 1); });
    }
    throw new Error('The lookbook\'s fight came to no turn of the company\'s');
  }
  static async perform(host: EngineHost, command: string): Promise<Frame> {
    return LookbookRows.kept(await host.handle({ kind: 'perform', command }) as Frame);
  }
  // A life made in a fixed setting (the making's own offers), at the sign and at the calling.
  static making(): LookbookRowSet['making'] {
    const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] } };
    const setting: Setting = { title: 'The green', generated: true, pitch: { heading: '', text: '' }, names,
      party: [Creation.protagonist('human', 'lookbook', names)],
      offers: { ancestries: making.ancestries, callings: making.callings,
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
