import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { Earned, ModuleWriter } from 'kyr-lang';
import type { CreatureStore } from '../src/creature-store';
import { Called } from './support/called';
import { FavourAsked } from './support/favour-asked';
import { Quartered } from './support/quartered';
import { WrenRecord } from './support/wren-record';
import { Played } from './support/played';

// The principal demonstration, kept four times over: deep sites played to their hearts by the page's own choices
// (test/fixtures/descent/<seed>.choices, one choice's words a line, matched as test/long-expedition matches them). In
// wren, five expeditions into the Delvers' mine by a warrior and a cleric, from the road into Highburgh to the heart of
// the vein brought up into daylight on the sixth day: the pump-room's shift-boss, a wraith whose touch takes levels,
// left alone until the warrior has her second level and a second warrior is fetched from the burners' clearing, then
// fought by the three, the bucket-chain set on the axle, and the water waited out at the foot of the stair. In thorn,
// the Water-Wardens' cisterns by a ranger and a pilgrim, with a soldier fetched from Brooktown, down through the
// drained cisterns to the Wardens' archive (re-recorded 21 December: OR-8921). In d4, the Stone-Singers' hall by a
// bard, a pilgrim and a mason, with a crowbar for the pivot-door and a pole for the enchanted thing in the long hall,
// the casket's riddle answered ("one in every corner and two in every room": O), the dirge bell taken in the unfinished
// hall and rung over the singers, to the tuning-stone brought out at first light on the second day, the bard and the
// pilgrim felled on the way and carried up by the mason. (Re-recorded 28 November: the hall of doors' things are in a
// rotted pack and a pile now, the chorus's casket asks another word, and its unsung stone and barricade come at the
// company as the casket is opened.) In a1, the king-barrow Stonemound by a warrior and a healer in one expedition, made
// ready first: a glossary of the old script bought in the town, then over the toll-bridge for a pole and a lantern and
// a scholar, the outer barrow's bands fought, and its counterweight levered free among the dead who hold the stair,
// down to the foot of the first king's halls. (Cut there on 25 December: its rooms drawn with their world, OR-11175,
// and each level held, OR-11176, hounds of bone keep its gallery and two dead of the mound its king's door, past three
// of the first level; the jar carried before them, and the crown given up to it, are test/barrow-walked's.) They take
// some minutes, so they are opt-in: KYRIE_LONG=1. A change that moves what the world offers (a new trap, a fight that
// goes otherwise) will stop one where its record no longer holds; the record is then played on from there. (Thorn's
// second expedition rests and lights its torch at the colonnade, where it hears the drowned at the great wheel, and
// leaves the wheel to them: walked into in the dark, unheard, they fell on it, a fight a ranger and a cleric of the
// first level win three times in five, which the record had won by a draw the wound rule turned over.) (Since a road's
// hexes are timed along it from its way room (OR-35), thorn's toll is kept on another road than the one to Merscstede,
// the hours from its market being what they are, and the record pays no toll there.) (Since one flame is held at a time
// (CL-38, 18 Nov: a torch lit puts out the lamp that burned beside it), wren's torch burns out at the ore bin and a
// candle is lit there before the star-iron is collected.) (Half the star-iron lies in the mine since OR-323, 24
// November: wren's record collects and sells the lumps there are, sixteen steps fewer, and the heart comes up as
// before.) (Since OR-423, 25 November, a town's particular rumours are told only to a company that has asked what the
// matter is there: each record asks its innkeeper first, and the merchant before what he is asked of the deep site.)
// (Since OR-11135, 24 December, whoever goes along asks a favour of the company, and somebody is the worse if it is not
// answered: Gareth, with the lantern and the oil in his pack, died on the way to Speech Hollow of a bite nobody had cut
// out, and Arlen and Aghavan went home from the first town's door. It is answered as it is asked, by the first of its
// answers, and is in no record: which of them it is is drawn, and moves with the troubles there are.)
class Descent {
  private static readonly tends = /^\^(Use .* on |See to |Bind )/;
  private static whole(s: PlaySession): boolean {
    const { creatures, partyIds } = s.campaign.readout;
    return creatures.filter(c => partyIds.includes(c.id)).every(c => c.state.hp >= c.base.maxHp);
  }
  static choices(seed: string): string[] {
    return readFileSync(new URL(`./fixtures/descent/${seed}.choices`, import.meta.url), 'utf8').split('\n').filter(Boolean);
  }
  // A record says who is meant by what they are in the country's towns, and the country names them: {s1_innkeeper}.
  static called(s: PlaySession): Called { return Called.of(s, 'region__'); }
  // The company's names, as its record has them.
  static company(s: PlaySession, ...joined: string[]): string[] { return ['Wenna', ...joined.map(j => this.called(s).name(j))]; }
  static async play(seed: string, classId: string) {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId }] });
    const s = await PlaySession.start(w.path, seed, w.source);
    // On the earned stage (OR-1245), as the golden walk is: each walk goes to a deep site hexes off from its town,
    // which is the map's way alone.
    Earned.grant(s.campaign);
    // Wren's record was walked before the denser deep (OR-1230 to OR-1234), and plays as it was walked, as level-chart
    // and long-expedition play it: the bands that put on the adit level since taken out of it (WrenRecord, OR-8565).
    if (seed === 'wren') { WrenRecord.clear(s); }
    // And d4's before the SRD's bodies (30 December): three spiders keep the unfinished hall now, whose bite ends a
    // bard, a pilgrim and a mason of the second level as they come in, and the page says so of the way.
    if (seed === 'd4') { WrenRecord.unkept(s, 'region__w8_still_unfinished'); }
    // A purse for the road: the routes were written when a treasure sold for its whole worth, and buy their light,
    // food and glossaries from what they sell; a dealer pays half now (the cold review of 1 November).
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire(s.campaign.state.partyIds);
    try { lease.creatures[0]!.state.gold += 120; lease.commit(lease.creatures); } finally { lease.release(); }
    const called = Descent.called(s);
    for (const [i, step] of this.choices(seed).entries()) {
      // Taken as a player would where the town's ways follow its quarters (OR-8098): by the quarter's heart.
      const c = await Quartered.choice(s, called.like(new RegExp(step, 'i')));
      // What the record used on somebody hurt, where the dice have left nobody hurt.
      if (!c && this.tends.test(step) && this.whole(s)) { continue; }
      const offered = () => PlayerView.choices(s.campaign).map(x => x.choice.name).join(' | ');
      if (!c) { throw new Error(`Choice ${i + 1}, ${step}, is not offered: ${offered()}`); }
      await Played.leg(s, c.choice.id, Played.pressed);
      const asked = FavourAsked.answer(PlayerView.choices(s.campaign).map(x => ({ id: x.choice.id })));
      if (asked) { await Played.leg(s, asked.id, Played.pressed); }
    }
    return s;
  }
}

describe.skipIf(!process.env.KYRIE_LONG)('deep sites played to their hearts', () => {
  // Wren's record was cut to its first ride down the cage on 26 November (db300e71c), and claims what it reaches
  // (OR-8565): the adit level cleared over two expeditions, and the company come down to the deep galleries.
  it('goes down the vein to its second level, by the page\'s own choices alone', async () => {
    const s = await Descent.play('wren', 'warrior');
    expect(s.campaign.world.one('at', 'party')).toBe('region__w9_haulage_shaft_bottom');
    expect(s.campaign.state.party.map(m => m.name)).toEqual(Descent.company(s, 's1_traveller'));
  }, 900000);
  // Thorn's record played again through the cisterns as now drawn, 21 December, and claims what it reaches (OR-8921):
  // the rats at the head of the stair fought, the bronze sluice-keys taken where they are drawn now (the master
  // sluice); Yoriel fetched from Brooktown before the stair's foot, whose band of three a company of two does not
  // survive; the colonnade's fish-folk fought fresh after a night at the Flame, the bronze pin driven at the great
  // wheel, the master sluice-gate swung to empty the deep cistern of black water, the plate torn from the deep gate,
  // the drowned hall's band, the uneven flag leant on with the pole, and the archive's keeper, to the Wardens'
  // oath-tablet. (25 December, by the clock: the master sluice holds a tiger eye where a zircon and coins were.)
  // (28 December: with techniques dealt along the levels, OR-10497, Arlen falls in the pipe gallery's
  // fight; his wounds are bound, and the company goes back to the colonnade to rest before it goes on. On the SRD's
  // bodies, DR-367, the rats at the head of the stair fell him first: he is bound up, and Wenna sells his ewer.) The
  // still water's shore past it ends a company of the first level, and the deep renews at the stair's foot while it
  // goes home to gain one: the reading-glass is past this record.
  // (27 December: the town over the woods is Fenstead now; and what keeps the drowned hall falls on the company as it
  // gathers up the coins there, not as it comes in, so that Wenna has no level yet to raise her strength at.)
  // (30 December: what keeps the pipe gallery is named in no record, being drawn from the SRD's creatures.)
  it('goes down through the drained cisterns to the Wardens\' archive, by a second company in a second world', async () => {
    const s = await Descent.play('thorn', 'ranger');
    expect(s.campaign.world.one('at', 'party')).toBe('region__w8_cistern_archive');
    expect(s.campaign.state.party.map(m => m.name)).toEqual(Descent.company(s, 's1_traveller', 's4_traveller'));
    const r = s.campaign.readout;
    expect(r.partyIds.every(id => (r.creatures.find(c => c.id === id)?.state.hp ?? 0) > 0)).toBe(true);
  }, 900000);
  // (25 December, by the clock: the page says "Bind your wounds" of Wenna, whom the player plays.)
  // (28 December: with a fight's rounds as they are now told and fled (OR-10870 to OR-10873), Wenna is down from the
  // chorus's fight, and the unsung stone over the dirge bell ended the two still standing: she is bound up, and the
  // company goes back to the cantors' rooms to rest before it takes the bell.)
  // (27 December, on the dice as the SRD reads them, DR-491, nobody is hurt at the unsung stone, and there
  // is nothing to see to.)
  // (30 December, on the SRD's bodies: nothing keeps the long hall behind the humming thing.)
  it('brings the Stone-Singers\' tuning-stone up out of their hall, by a bard who reads the old script', async () => {
    const s = await Descent.play('d4', 'bard');
    expect(s.campaign.world.test(ModuleWriter.call('region__w8_raised'))).toBe(true);
    expect(s.campaign.state.party.map(m => m.name)).toEqual(Descent.company(s, 's1_traveller', 's4_traveller'));
  }, 900000);
  // (27 December: Aghavan is on his feet at the stair's foot, two hit points left him, and there is nothing to bind.)
  it('comes down past the dead who hold the king-barrow\'s stair, their scholar still on his feet', async () => {
    const s = await Descent.play('a1', 'warrior'), w = s.campaign.world;
    expect(w.one('at', 'party')).toBe('region__w8_halls_stair_foot');
    expect(w.test(ModuleWriter.call('dead', 'region__w8_barrow_back_stone_dwellers'))).toBe(true);
    expect(s.campaign.state.party.map(m => m.name)).toEqual(Descent.company(s, 's1_traveller', 's3_traveller'));
  }, 900000);
});
