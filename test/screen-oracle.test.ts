import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { PlayerView } from '../src/presentation/player-view';
import { PlayerRevision } from '../src/presentation/player-revision';
import { KeptParts } from '../src/presentation/kept-parts';
import { Outcome } from '../src/presentation/outcome';
import { WorldMemo } from 'kyr-lang';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { AbilityRows } from '../src/ui/ability-rows';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { TravelCensus } from '../scripts/travel-census';
import { AsMeant } from './support/as-meant';
import { GoldenWalk } from './support/golden-walk';
import type { Campaign } from '../src/campaign/campaign';
import { Journey } from '../src/session/journey';
import { Itineraries } from '../src/presentation/itinerary';
import { ScreenViews } from '../src/presentation/screen-views';
import { Ombra } from './support/ombra';
import { PresenterNode } from '../src/presentation/presenter-graph';
import { ReadoutReads } from '../src/campaign/readout-reads';
import { Played } from './support/played';
import { PlayerFrame } from '../src/presentation/player-frame';
import { Knowing } from '../src/presentation/knowing';
import { SkillReading } from '../src/presentation/skill-reading';
import { CoinReading } from '../src/presentation/coin-reading';
import { RefusalReading } from '../src/presentation/refusal-reading';
import { Digest } from '../src/session/digest';

// The screen as the game builds it, with every part it keeps and carries from one revision to the next and every part
// it leaves unasked, is the screen built afresh (OR-860 to OR-864): with the player's revision, the page's kept parts,
// the members' sheets and techniques and what an act would teach carried off (PlayerRevision.keeping,
// KeptParts.keeping, CharacterSheets.keeping, AbilityRows.keeping, the presenter graph's nodes (PresenterNode.keeping),
// the readings kept by the readout's stamps (ReadoutReads.keeping: who is present),
// Outcome.carrying, WorldMemo.carrying), every reading
// is worked out whole at every ask (the map's searches too: KeptParts.keeping). At every
// turn of the golden walk, and at every stop of a seeded journey on a1, the screen and the narrator's leaf are the same
// either way, on the same campaign. And at every hour of a wait in Ombra, whose people's roles turn on where they are
// and the hour (a part is kept by the names it asks: AskedEntities), each hour's page built as a journey builds it.
// And what is kept with a player's revision and read by no part of the screen's own (OR-740): the frame's rows, the
// chronicle, the knowledge door, what is withheld for want of a skill, the coin or a will. These had a walk and a
// journey of their own (test/player-revision-oracle), with the revision alone carried off: a reading kept stale is as
// plain beside one with nothing kept. And the walk played whole with no revision kept answers every line as the walk
// kept, and leaves the same world.
const keepers = [PlayerRevision, KeptParts, CharacterSheets, AbilityRows, PresenterNode, ReadoutReads];
const afresh = <T>(f: () => T): T => {
  for (const k of keepers) { k.keeping = false; }
  Outcome.carrying = false; WorldMemo.carrying = false;
  try { return f(); } finally {
    for (const k of keepers) { k.keeping = true; }
    Outcome.carrying = true; WorldMemo.carrying = true;
  }
};
// And the views only the page draws laid on it (ScreenViews.drawn: the rooms' plan, OR-8587).
// And the screen as the map charts it (Itineraries.charted), as the page's host charts every frame: its searches kept
// on as the company comes somewhere new, where what that adds changes none of them (KnownWays.grown).
const seen = (c: Campaign) => {
  const k = Knowing.of(c), skills = SkillReading.read(c), screen = ScreenModel.build(c);
  return { rows: PlayerFrame.of(c).rows, snapshot: PlayerView.observe(c), chronicle: PlayerView.chronicle(c),
    inView: [...k.inView], visited: [...k.visited], uses: [...skills.uses], wanting: skills.wanting,
    coin: CoinReading.read(c), refused: RefusalReading.read(c), screen, leaf: Narrator.leaf(c, screen),
    charted: Itineraries.charted(c, screen), drawn: ScreenViews.drawn(c, screen) };
};
function same(c: Campaign) {
  if (c.command && !c.fighting) { return; }
  const kept = seen(c);
  expect(afresh(() => seen(c))).toEqual(kept);
}
// The golden walk, each line with what it was answered and the world it left; held at every turn, or played so.
async function golden(turn: (c: Campaign) => void): Promise<string[]> {
  const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
  const r = new Runner(journey.session), out: string[] = [];
  for (const line of GoldenWalk.lines()) {
    const said = await AsMeant.ask(r, line);
    out.push(`${line} → ${JSON.stringify(said)} | ${Digest.of(r.session.campaign)}`);
    turn(r.session.campaign);
  }
  return out;
}
describe('the screen, as kept or afresh', () => {
  let kept: string[] = [];
  // (258 s where few specs run beside it, 31 December, and 429 with 282 on the machine, before it asked for the
  // revision's too: its limit is twice the longest.)
  it('is the same at every turn of the golden walk', async () => {
    kept = await golden(same);
    expect(kept.length).toBeGreaterThan(40);
  }, 900000);
  it('answers every line of it alike with no revision kept, and leaves the same world', async () => {
    PlayerRevision.keeping = false;
    try { expect(await golden(() => undefined)).toEqual(kept); } finally { PlayerRevision.keeping = true; }
  }, 900000);
  it('is the same at every stop of a seeded journey', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'a1', '--as', 'human/warrior/Wat']));
    const s = journey.session;
    let stops = 0;
    for (const to of TravelCensus.far(s.campaign, 2).slice(0, 3)) {
      for (let tries = 0; tries < 4; tries++) {
        await Played.leg(s, `travel:${to.id}`);
        same(s.campaign); stops++;
        const done = s.journeyed!;
        if (done.arrived || !done.legs.length) { break; }
      }
    }
    expect(stops).toBeGreaterThan(1);
  }, 400000);
  it('is the same at every hour of a wait in Ombra', async () => {
    const o = await Ombra.start(undefined, 'a', Ombra.one('bard', undefined, 'human', 'Lyra'));
    // Every command a journey does goes through Journey.offer (a choice with its act, OR-8750; perform among them).
    const proto = Journey.prototype as unknown as { offer: Journey['offer'] }, offer = proto.offer;
    let hours = 0;
    proto.offer = async function (this: Journey, ...a: Parameters<Journey['offer']>) {
      const told = await offer.apply(this, a);
      same(this.campaign); hours++;
      return told;
    };
    try {
      await o.play('^To the Customs Steps', '>ombra__umbrella_row', '=!day 3 14:10', "Take the Judge's stool");
    } finally { proto.offer = offer; }
    expect(hours).toBeGreaterThan(40);
  }, 400000);
});
