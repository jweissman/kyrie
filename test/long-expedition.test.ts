import { KnownWays } from '../src/presentation/known-ways';
import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { ModuleWriter } from 'kyr-lang';
import { WrenRecord } from './support/wren-record';
import { Played } from './support/played';
import { FavourAsked } from './support/favour-asked';

// A whole first expedition, as it was played by the words on the page
// (doc/history/missions/14/expedition.md (archived: docs-archive-2026-12-28)):
// from the road into Highburgh, the inn and the smith, out over the fell to the mine; the adit level's riddles, its
// goblins, the glyph made safe, the air shaft found by its draft and climbed out of; home to sell what was carried
// up, a night at the inn. Its record replays it to the same world, and a game saved halfway and taken up again ends
// where the unbroken game ends. (Half the star-iron lies in the mine since OR-323, 24 November: three lumps carried up
// and sold, where there had been six.) (Thoradin had fallen to the goblins and been raised at the shrine on the way
// home; on
// the fights of 4fbff0a, foes choosing by kind and techniques resting, he comes through that fight standing.)
// (Since OR-423, 25 November, a town's rumours are told only once what the matter is has been asked: the record asks
// Fargrim and Ulfgar first.) (Re-recorded 27 November for the denser deep, OR-1230 to OR-1236: the smithy's coins,
// the crossing's beads, a wire hooked and a switch pushed in where a glyph was, the shaft head's tanzanite, the ore
// pass's shifting wall; the beads and the stone sold beside the star-iron; the adit level's other new bands taken out
// of it, WrenRecord.) (Since OR-11135, 24 December: Thoradin asks his favour in the adit, twenty minutes' work, so that
// each torch is out a room sooner: the next is lit at the crossing's wire, not in the stope, and the last at the shaft
// head, not the ore pass.)
class Expedition {
  static readonly steps = [
    'bailey', 'Wooden.Wolf', '^Ask Fargrim what the matter is', 'old.workings', 'Ask.Thoradin.whether',
    'Ask.Thoradin.to.join', 'Buy.one.ration', 'door.of.the.Wooden', "Ulfgar's.door",
    '^Ask Ulfgar what the matter is', 'what.the.old.workings', 'Buy.a.torch(?! for)', 'Buy.a.crowbar(?! for)',
    "Ulfgar's.door", 'path.up.onto.Ironedge.to.the.foot', 'to.the.foot.of.Ironedge$', 'track.to.Goldhold$',
    'way.in', 'passage.to.the.adit$', 'Light.a.torch', 'Darkness', 'Take .* out of the stone casket(?! for)',
    'gallery to the smithy', 'Gather up the coins', 'gallery to the adit$', 'gallery to the crossing',
    'Attack the goblins', 'Gather up the coins', 'Collect a string of star-iron beads(?! for)',
    'Light a torch', 'Look closely at the wire across the way', 'Hook the wire with the pole', 'to the old stope',
    'Collect a lump of star-iron', 'Search the old stope',
    "Push the switch in with the pole's end", 'gap behind the rubble', 'Unstrap the notebook', 'Gather up the coins',
    'Collect a coil of rope', 'Collect a torch(?! for)', 'gap behind the rubble to the old stope',
    'drift to the shaft head', 'Collect a lump of star-iron(?! for)', 'Gather up the coins',
    'Light a torch', 'Collect a large heart-cut tanzanite(?! for)', 'drift to the ore pass',
    'Collect a lump of star-iron', 'Lay a hand on the shifting wall',
    'Collect a string of star-iron beads(?! for)', 'drift to the shaft head', 'drift to the old stope',
    'gap behind the rubble to the air shaft', 'iron rungs', 'track to the foot',
    'to the foot of Ironedge by Brookvillage$', 'path up onto Ironedge to the bailey', "Ulfgar's door",
    'Sell a lump of star-iron', 'Sell a lump of star-iron', 'Sell a lump of star-iron',
    'Sell a string of star-iron beads', 'Sell a string of star-iron beads', 'Sell a large heart-cut tanzanite',
    "Ulfgar's door", 'door of the Wooden Wolf', 'Take a bed and supper'];
  static async start() {
    const w = await WorldAssembler.assemble('wren', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'wren', w.source);
    WrenRecord.clear(s);
    return s;
  }
  static async play(s: PlaySession, steps: readonly string[]) {
    for (const step of steps) {
      const re = new RegExp(step, 'i'), all = () => PlayerView.choices(s.campaign);
      // A door off a quarter's heart, taken from where the way to that heart is (ways follow topology, OR-8098).
      const via = all().some(x => re.test(x.choice.name)) ? undefined
        : KnownWays.quarterWay(s.campaign, step, all().map(x => ({ command: x.choice.id })));
      if (via) { await Played.leg(s, via.command); }
      const c = all().find(x => re.test(x.choice.name));
      if (!c) { throw new Error(`No choice ${step}: ${all().map(x => x.choice.name).join(' | ')}`); }
      await Played.leg(s, c.choice.id);
      // Thoradin's favour answered where he asks it (OR-11135): left, the hand is at his shoulder before the shaft.
      const asked = FavourAsked.answer(all().map(x => ({ id: x.choice.id })));
      if (asked) { await Played.leg(s, asked.id); }
    }
  }
}

// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Highburgh is
// Brookvillage, here and in the wren record).
describe('a first expedition, played through', () => {
  it('comes home with what it carried up, sold, and its companion standing: and replays to the same world', async () => {
    const s = await Expedition.start(), fight = Expedition.steps.indexOf('Attack the goblins') + 1;
    // Thoradin comes through the goblins standing: he can still be asked, there and at home.
    const asks = () => PlayerView.choices(s.campaign).some(c => /^Ask Thoradin /.test(c.choice.name));
    await Expedition.play(s, Expedition.steps.slice(0, fight));
    expect(asks()).toBe(true);
    await Expedition.play(s, Expedition.steps.slice(fight));
    expect(asks()).toBe(true);
    // A night at the inn is reckoned from waking: the day's eighteen hours begin now, not at bedtime.
    const world = s.campaign.world, n = (f: string, a: string) => world.number(ModuleWriter.call(f, a));
    expect(n('lastSlept', 'party')).toBe(n('watch', 'clock'));
    // What the trip was worth to her: its fights, at half of Orsino's reward, ten for each foe and not the square of
    // their number (REV-22), and a quarter of the worth of what she found (the play-structure investigation's PT-02).
    const wenna = s.campaign.readout.creatures.find(c => c.name === 'Wenna')!;
    expect(wenna.state.experience).toBeGreaterThan(100);
    expect(s.campaign.readout.creatures.find(c => c.name === 'Thoradin')!.state.hp).toBeGreaterThan(0);
    const again = await Expedition.start();
    await again.replay(s.transcript.steps);
    expect(again.canonical()).toBe(s.canonical());
  }, 240000);
  it('saved halfway down and taken up again, ends where the unbroken game ends', async () => {
    const half = Expedition.steps.indexOf('Search the old stope') + 2;
    const whole = await Expedition.start(), broken = await Expedition.start();
    await Expedition.play(whole, Expedition.steps);
    await Expedition.play(broken, Expedition.steps.slice(0, half));
    const resumed = PlaySession.resume(JSON.parse(JSON.stringify(broken.checkpoint())));
    await Expedition.play(resumed, Expedition.steps.slice(half));
    expect(resumed.canonical()).toBe(whole.canonical());
  }, 360000);
});
