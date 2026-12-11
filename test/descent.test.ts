import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { ModuleWriter } from 'kyr-lang';
import type { CreatureStore } from '../src/creature-store';
import { Quartered } from './support/quartered';

// The principal demonstration, kept four times over: deep sites played to their hearts by the page's own choices
// (test/fixtures/descent/<seed>.choices, one choice's words a line, matched as test/long-expedition matches them). In
// wren, five expeditions into the Delvers' mine by a warrior and a cleric, from the road into Highburgh to the heart of
// the vein brought up into daylight on the sixth day: the pump-room's shift-boss, a wraith whose touch takes levels,
// left alone until the warrior has her second level and a second warrior is fetched from the burners' clearing, then
// fought by the three, the bucket-chain set on the axle, and the water waited out at the foot of the stair. In thorn,
// the Water-Wardens' cisterns by a ranger and a pilgrim, with a soldier fetched from Fairholt to tear the seal off the
// deep gate, to the reading-glass brought up at first light on the fifth day. In d4, the Stone-Singers' hall by a bard,
// a pilgrim and a mason, with a crowbar for the pivot-door and a pole for the enchanted thing in the long hall, the
// casket's riddle answered ("one in every corner and two in every room": O), the dirge bell taken in the unfinished
// hall and rung over the singers, to the tuning-stone brought out at first light on the second day, the bard and the
// pilgrim felled on the way and carried up by the mason. (Re-recorded 28 November: the hall of doors' things are in a
// rotted pack and a pile now, the chorus's casket asks another word, and its unsung stone and barricade come at the
// company as the casket is opened.) In a1, the king-barrow Stonemound by a warrior and a healer in one expedition, made
// ready first: a glossary of the old script bought in the town, then over the toll-bridge for a pole and a lantern and
// a scholar, the outer barrow's dead fought, its counterweight levered free, the tripwire at the stair's foot and the
// switch on the way to the embalmers sprung with the pole, the jar of the embalmers' daylight carried before them so
// the king goes back from it, and the crown of the first king brought out at first light. (Re-recorded 28 November: two
// expeditions had come back to gnolls moved in where the outer barrow's dead fell, the deep renewed, OR-1622, and a
// first-level company of three falls to them; the treasures are Deem's rolls now, a ring and a cabochon at the
// forecourt where an arm-ring and an idol were, and its traps a wire and a switch.) They take some minutes, so they are
// opt-in: KYRIE_LONG=1. A change that moves what the world offers (a new trap, a fight that goes otherwise) will stop
// one where its record no longer holds; the record is then played on from there. (Thorn's second expedition rests and
// lights its torch at the colonnade, where it hears the drowned at the great wheel, and leaves the wheel to them:
// walked into in the dark, unheard, they fell on it, a fight a ranger and a cleric of the first level win three times
// in five, which the record had won by a draw the wound rule turned over.) (The heartland's settlements and land took
// Common names after these were kept, and their choices were renamed with them, Merscheald to Misthythe, Murkstede to
// Lowmouth, Muntheald to Rainmeet, the Deopex to the Deepwater, Eikwudu to Oakhurst: the world otherwise the same.)
// (The king-barrow's riddle casket at the king's door became the sites commission's order chest, 16 Nov, d7a68cb3: the
// word pressed and the idol taken from the casket were dropped from a1's record.) (Since a road's hexes are timed along
// it from its way room (OR-35), thorn's toll is kept on another road than the one to Merscstede, the hours from its
// market being what they are, and the record pays no toll there.) (Since one flame is held at a time (CL-38, 18 Nov: a
// torch lit puts out the lamp that burned beside it), wren's torch burns out at the ore bin and a candle is lit there
// before the star-iron is collected.) (Half the star-iron lies in the mine since OR-323, 24 November: wren's record
// collects and sells the lumps there are, sixteen steps fewer, and the heart comes up as before.) (Since OR-423, 25
// November, a town's particular rumours are told only to a company that has asked what the matter is there: each record
// asks its innkeeper first, and the merchant before what he is asked of the deep site.)
class Descent {
  static choices(seed: string): string[] {
    return readFileSync(new URL(`./fixtures/descent/${seed}.choices`, import.meta.url), 'utf8').split('\n').filter(Boolean);
  }
  static async play(seed: string, classId: string) {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId }] });
    const s = await PlaySession.start(w.path, seed, w.source);
    // A purse for the road: the routes were written when a treasure sold for its whole worth, and buy their light,
    // food and glossaries from what they sell; a dealer pays half now (the cold review of 1 November).
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire(s.campaign.state.partyIds);
    try { lease.creatures[0]!.state.gold += 120; lease.commit(lease.creatures); } finally { lease.release(); }
    for (const [i, step] of this.choices(seed).entries()) {
      // Taken as a player would where the town's ways follow its quarters (OR-8098): by the quarter's heart.
      const c = await Quartered.choice(s, new RegExp(step, 'i'));
      const offered = () => PlayerView.choices(s.campaign).map(x => x.choice.name).join(' | ');
      if (!c) { throw new Error(`Choice ${i + 1}, ${step}, is not offered: ${offered()}`); }
      await s.leg(c.choice.id);
    }
    return s;
  }
}

describe.skipIf(!process.env.KYRIE_LONG)('deep sites played to their hearts', () => {
  it('brings the heart of the vein up into daylight, by the page\'s own choices alone', async () => {
    const s = await Descent.play('wren', 'warrior');
    expect(s.campaign.world.test(ModuleWriter.call('region__w9_raised'))).toBe(true);
    expect(s.campaign.state.party.map(m => m.name)).toEqual(['Wenna', 'Thoradin', 'Veit']);
  }, 900000);
  it('brings the Wardens\' reading-glass up out of the cisterns, by a second company in a second world', async () => {
    const s = await Descent.play('thorn', 'ranger');
    expect(s.campaign.world.test(ModuleWriter.call('region__w8_raised'))).toBe(true);
    expect(s.campaign.state.party.map(m => m.name)).toEqual(['Wenna', 'Arlen', 'Yoriel']);
  }, 900000);
  it('brings the Stone-Singers\' tuning-stone up out of their hall, by a bard who reads the old script', async () => {
    const s = await Descent.play('d4', 'bard');
    expect(s.campaign.world.test(ModuleWriter.call('region__w8_raised'))).toBe(true);
    expect(s.campaign.state.party.map(m => m.name)).toEqual(['Wenna', 'Gareth', 'Akarn']);
  }, 900000);
  it('brings the crown of the first king out of the barrow, with the embalmers\' daylight carried before it', async () => {
    const s = await Descent.play('a1', 'warrior');
    expect(s.campaign.world.test(ModuleWriter.call('region__w8_raised'))).toBe(true);
    expect(s.campaign.state.party.map(m => m.name)).toEqual(['Wenna', 'Cyril', 'Aghavan']);
  }, 900000);
});
