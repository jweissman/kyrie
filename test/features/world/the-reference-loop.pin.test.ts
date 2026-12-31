import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../../../src/cli/play-tool';
import { Runner, type Said } from '../../../src/cli/runner';
import { RunnerFight } from '../../../src/cli/runner-fight';
import { ScreenModel } from '../../../src/ui/screen-model';
import { FavourAsked } from '../../support/favour-asked';
import { TalkWay } from '../../support/talk-way';
import { RunnerFind } from '../../support/runner-find';
import { Gauntlet } from '../../support/gauntlet';
import { Beside } from '../../../src/campaign/beside';
import type { Campaign } from '../../../src/campaign/campaign';

// Feature pins: see test/features/choice/consequence.pin.test.ts. World › The reference loop (the owner, 25 November:
// doc/design/direction-2026-11-25-reference-game.md §1, "one tiny settlement → one nearby wilderness → discoverable
// dungeon entrances → repeated descents → retreat and recovery → another descent"; register OR-611). The forest world
// s0's Oakhythe, the first town of a forest country, made the reference game's settlement: buy a light and a ration
// from the store, ask the herb-wife about the old woods and take on the soldier at her fire, go up into the woods, find
// woundwort on the old ride, see the fallen stones from it and go up to them, where the way down is in plain sight
// between them (OR-1501: the dungeon's mouth a named, seen place, never found by circling); take what
// the last party left on the ledge, go down into the first level and fight what is there, come out, rest at the shrine,
// sell what was gathered, and after a night go down again, to find the first level as it was left and something new in
// it. A rope left in the halls' dead-shaft on the second trip, the third begins there from the fallen stones, in one
// act (Descents, leg by leg, each way one level: OR-9201), where the first two walked the whole first level; a rope in
// the king's chimney, and the next goes down to the third level so (the delver's way down, the cold play's D1:
// test/features/world/the-way-down.pin.test.ts). Every act
// by the rows the runner offers, ways by where they go and acts by their words; it fails on a first town
// that is not the reference game's (the woods, the way down among the stones, the three working places are none of them
// there).
type Row = { id: string; label: string; opens?: Row[] };
const flat = (rs: Row[]): Row[] => rs.flatMap(r => [r, ...flat(r.opens ?? [])]);
const rows = (s: Said): Row[] => flat([...s.offer?.primary ?? [], ...s.offer?.rest ?? [],
  ...Object.values(s.offer?.lenses ?? {}).flat()] as Row[]);
class Newcomers {
  // Of a hundred fights of whoever stands where the company does against it, by the game's own tactics, those it wins.
  static beaten(c: Campaign): number {
    const read = c.readout, here = c.world.one('at', 'party'), standing = (g: string) => c.world.one('at', g) === here
      && c.world.test({ kind: 'call', name: 'able', args: [g] } as never);
    // (Each once: the gnolls and their cur stand there as two bands, each beside the other.)
    const foes = [...new Set(Object.keys(read.inhabitants).filter(standing)
      .flatMap(g => Beside.members(c.world, read.inhabitants, g)))].filter(id => !read.partyIds.includes(id))
      .map(id => read.creatures.find(x => x.id === id)!);
    const us = read.partyIds.map(id => read.creatures.find(x => x.id === id)!).filter(x => x.state.hp > 0);
    expect(foes.length).toBeGreaterThan(0);
    return Array.from({ length: 100 }, (_, i) => Gauntlet.fought(Gauntlet.between(c.catalog, us, foes,
      `newcomers-${i}`))).filter(f => f.won).length;
  }
}
// A night's rest, as the shrine offers it; and whether any of the company has less than such a part of its hit points.
const rest = '^Work for .* keep|^Rest six hours';
// A night at the shrine, and a second for one it has only half mended (Thea, down before the king's groom).
const nights = async (c: Campaign, sleep: () => Promise<void>, maybe: (words: string) => Promise<boolean>) => {
  for (let n = 0; !n || (n < 2 && under(c, 2 / 3)); n++) { await sleep(); await maybe('^Take a pallet'); }
};
const under = (c: Campaign, part: number) => ScreenModel.build(c).party.some(m => m.hp < m.maxHp * part);
describe('World › The reference loop', () => {
  it('trades with both traders, finds the way down in the old woods, descends, retreats, recovers, sells and descends again', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Wenna',
      '--opening', 'none']));
    const r = new Runner(journey.session), c = journey.session.campaign;
    let s = r.said('look'), moves = 0;
    const P = (x: string) => `region__s1_${x}`, at = () => c.world.one('at', 'party');
    const coin = () => s.purse?.coin ?? NaN;
    const say = async (id: string) => {
      moves++;
      const said = await r.ask(JSON.stringify({ act: id }));
      expect([id, 'error' in said ? said.error : '']).toEqual([id, '']);
      // Heard out, as a player who asks the speaker to go on (SpeechOwed, OR-2103).
      s = await RunnerFind.heard(r, said as Said);
      for (let i = 0; i < 40 && s.moment === 'fight' && !s.end; i++) {
        s = await r.ask(JSON.stringify({ act: RunnerFight.through })) as Said;
      }
      // Whoever goes along and asks a favour is answered (OR-11135), the loop's own moves counted without it.
      const asked = FavourAsked.answer(rows(s));
      if (asked) { await say(asked.id); moves--; }
    };
    // The way itself, where who is heard in there could be drawn out besides.
    const to = (place: string) => {
      const way = `exit:${P(place)}`;
      return say(rows(s).some(x => x.id === `${way}/0:Go`) ? `${way}/0:Go` : way);
    };
    const act = async (words: string) => {
      // Found as the page's player finds it, a talk open (TalkWay, OR-1451).
      const way = await TalkWay.find(r, s, TalkWay.called(new RegExp(words, 'i'))), found = way.o;
      s = way.said;
      RunnerFind.unsold(found);
      if (!found) { throw new Error(`${words} at ${at()} not among ways ${rows(s).filter(x => /^(exit|travel)/.test(x.id)).map(x => x.id).join(' ')}; ${rows(s).map(x => x.label).join(' | ')}`); }
      await say(found.id);
    };
    const maybe = async (words: string) => {
      const way = await TalkWay.find(r, s, TalkWay.called(new RegExp(words, 'i'))), found = way.o;
      s = way.said;
      RunnerFind.unsold(found);
      if (found) { await say(found.id); }
      return !!found;
    };
    // A light kept going: a torch gutters out every few rooms.
    const lit = async () => {
      if (/pitch dark|gutters out|burns down/.test(s.scene.lines.join(' '))) { await maybe('light a torch|light a candle'); }
    };
    // The first level's way to its back-stone: whatever snare is on it read and sprung with the pole, the first time.
    // Or as far on it as till says; on from there.
    const down = async (till = () => false) => {
      for (const room of ['mouth', 'passage', 'chamber', 'back_stone'].map(x => `ud_barrow_${x}`)) {
        if (till()) { return; }
        if (rows(s).some(x => x.id.startsWith(`exit:${P(room)}`))) { await to(room); await lit(); }
        if (room.endsWith('passage')) { await maybe(RunnerFind.snare); await maybe('pole'); await lit(); }
      }
    };
    const [dealer, keeper, smith] = ['innkeeper', 'merchant', 'smith'].map(x =>
      c.module.entities.find(e => e.id === P(x))!.name.split(', ')[0]!) as [string, string, string];
    // The store's wares are bought within its keeper's talk (OR-801: a trader's wares are the trader's), opened by
    // whatever she is first asked; the way out of the store leaves the talk.
    const store = async () => { await to('shop'); await act(`^(Talk to|Ask) ${keeper}`); };
    // Arms are the smith's in the village (DR-510, 28 December), and the store's no more.
    const forge = async () => { await to('green'); await to('smithy'); await act(`^(Talk to|Ask) ${smith}`); };
    // Someone's talk is opened by its row, the bare talk or the question it is led with, titled short (OR-802). Or,
    // where a life's aim leads to them (come over the hills, the work is asked after: OR-1075), the talk led with that
    // question ("Ask Finnan"), which it asks. Or the aim to take up that names them, said as taking it up ("Resolve to
    // ask Finnan", OR-8003: worded "Ask Finnan", it had only ever taken up the aim, never asked him), or that aim
    // folded into the talk that asks it ("Ask Finnan about the old woods", OR-8069).
    const talk = (who: string) => act(`^(Talk to ${who}\\b|${who}: |Ask ${who}( (about|how things are) .*)?$|Resolve to ask ${who}$)`);
    // The settlement: three working places off its heart, and the woods.
    await to('green');
    expect(['shop', 'taproom', 'shrine', 'wood_edge'].every(p => rows(s).some(x => x.id === `exit:${P(p)}`))).toBe(true);
    // Trader 1: a light and a ration, paid for (eaten going down: OR-5442).
    const purse = coin();
    await store(); await act('^Buy a torch'); await act('^Buy one ration');
    expect(coin()).toBe(purse - 3);
    // Trader 2: the woods asked about, and someone at the fire taken on.
    await to('green'); await to('taproom');
    // Asked what the company has come for, he answers; spoken with again, he asks what brings it up to the woods
    // (OR-13434, OR-14094), and tells the way by what it answers. (Re-homed 29 December, DR-510: a village's healer had
    // been asked of the woods first.)
    await talk(dealer); await to('green'); await to('taproom'); await talk(dealer);
    expect(s.scene.lines.join(' ')).toMatch(/What brings you up to the old woods\?/);
    await act('^Say you are going up to the old stones');
    expect(s.scene.lines.join(' ')).toMatch(/Then stay on the ride/);
    await act('^(Talk to .*come along|.*: whether .* would come along)'); await act('to join the company');
    expect(c.readout.partyIds.length).toBe(2);
    // The woods: woundwort on the ride, the stones in sight from it and the deer-path up to them, and the way down
    // between them seen there, with nothing searched for.
    await to('green'); await to('wood_edge'); await to('wood_ride');
    await act('^Search here'); await act('^Pick the woundwort');
    expect(rows(s).some(x => x.id === `exit:${P('wood_stones')}`)).toBe(true);
    await to('wood_stones');
    expect(rows(s).some(x => x.id === `exit:${P('ud')}`)).toBe(true);
    // An hour among the stones, as long as the searches and the way round by the burners' clearing that had found
    // them took: the loop's own clock kept, so that what walks the first level is where this walk has always met it
    // (the dead of the mound gone off the back-stone). Later trips go up by the burners' deer-path, as they did.
    await act('^Wait an hour'); await act('^Light a torch'); await to('ud');
    expect(s.scene.lines.join(' ')).toMatch(/older than the woods above it/);
    // The ledge: what the last party left. Then the first level, and what holds it.
    await act('^Search here'); await act('^Collect a hooded lantern');
    await down(); await act('^Attack the'); await lit();
    for (let i = 0; i < 3 && await maybe('^Attack the'); i++) { await lit(); }
    expect(rows(s).some(x => /^Attack the/.test(x.label))).toBe(false);
    // Retreat: out, the whole way, as one act; then the shrine, to rest.
    // (Whatever walks the level may meet them on the way, as the beetles have since the bands were set by their level:
    // OR-11175. The walk stops for it, it is fought, and they go on out.)
    const heart = c.module.entities.find(e => e.id === P('green'))!.name; await act(`^Out to ${heart}`);
    for (let i = 0; i < 3 && await maybe('^Attack the'); i++) { await lit(); }
    if (at() !== P('green')) { await act(`^Out to ${heart}`); } expect(at()).toBe(P('green'));
    // Nothing left to eat (each descent eats a ration: OR-5442): the keep worked for, a night on the house.
    // The rest is broken if a companion's favour comes to its hour in it (OR-11135: the white horse), and taken again.
    await to('shrine'); await act(rest); if (/Your rest is broken/.test(s.scene.lines.join(' '))) { await act(rest); }
    expect(ScreenModel.build(c).party.every(m => m.hp === m.maxHp)).toBe(true);
    // What the woods gave is sold where the woods' things are bought: the bunch picked on the ride is healing herbs,
    // one kind however often it is picked (OR-11051), no more a stand of its own by the plant's name.
    const before = coin(); await to('green'); await to('taproom'); await talk(dealer); await act('^Sell healing herbs');
    expect(coin()).toBeGreaterThan(before);
    // The second trip prepared for: the shrine-keeper, asked what lies past the first level, says what the second
    // wants (bones turn a blade: WoodsCounsel, from what lives there), and the store sells it.
    const priest = c.module.entities.find(e => e.id === P('priest'))!.name.split(', ')[0]!;
    await to('green'); await to('shrine'); await talk(priest); await act('what lies past the passage-grave');
    // (Whatever else is laid there is counselled too: the wrapped dead's fire, where the world has drawn any.)
    expect(s.scene.lines.join(' ')).toContain('a club');
    await forge(); await act('^Buy a club'); await to('green'); await store();
    // And food to go down with (each descent eats a ration: OR-5442), the hooded lantern found at the stair sold.
    await act('^Buy an oil firebomb'); await act('^Sell a hooded lantern'); await act('^Buy one ration');
    // And a coil of rope, for the way down (the club and the bomb spent the purse: a spare pole sold for it, the
    // company carrying two and the rune wanting one). Thea's battleaxe is asked about first, and kept: she fights the
    // newcomers with it (OR-2660).
    await maybe('^Buy a torch'); await act('^Sell a ten-foot pole');
    // (On whichever page of the counter it stands: three wares a page and Back, TradeQuestion.)
    const axe = await TalkWay.paged(r, s, x => /^Sell a battleaxe/.test(x.label));
    expect(axe?.o).toMatchObject({ marks: ['grave'] });
    s = axe?.said ?? s;
    await act('^Buy .*rope');
    // A night in the town, and down again: the ways found are still known, the bats lie dead where they fell, and
    // something from deeper has moved into the room they held (DeepTime: one band a level, the first dawn after the
    // company has gone off it).
    // (The store's talk put by first: its ways and waits are the place's, OR-1451.)
    if (TalkWay.talking(s)) { await say('focus:place'); }
    if (rows(s).some(x => /^Wait until dark/.test(x.label))) { await act('^Wait until dark'); }
    await act('^Wait until first light');
    await to('green'); await to('wood_edge'); await to('wood_ride'); await to('wood_burners'); await to('wood_stones');
    // Which of the level's rooms they moved into is the level's draw: they are met there, on the way to the back-stone.
    await act('^Light a torch'); await to('ud'); moves = 0;
    const come = P('ud_barrow_newcomers');
    await down(() => c.world.one('at', come) === at());
    expect(c.world.one('at', come)).toBe(at()!);
    expect(s.scene.lines.join(' ')).toMatch(/Something else has moved in since/);
    expect(rows(s).some(x => /^Attack /.test(x.label))).toBe(true);
    // Past the newcomers, and down: the second level, deeper than the first trip, and its bone hounds met.
    // The portal stone across the stair down: its jammed counterweight levered free.
    // The newcomers a company back rested and prepared mostly beats (OR-6805): fought a hundred times from where it
    // stands, by the game's own tactics, it wins at least four in five. Two gnoll warriors had beaten Wenna and Thea,
    // whole, 43 times in 100 on the dice keyed by who draws them (56 on the old stream), so the walk had passed on its
    // one fight's luck; the barrow's incomers are diggers now (data/generation/deep/barrow.json: 100 of 100).
    expect(Newcomers.beaten(c)).toBeGreaterThanOrEqual(80);
    await act('^Attack '); await lit(); if (at() !== P('ud_barrow_back_stone')) { await down(); }
    await act('^Lever the jammed counterweight'); await lit(); await act('^Down to');
    await lit();
    expect(at()).toMatch(new RegExp(`^${P('ud_halls')}_`));
    // From the ledge to the halls, the second trip: every room of the first level again, and the stair.
    const walked = moves;
    await maybe('^Attack '); await lit();
    // The delver's way down (the cold play's D1): a rope left hanging in the dead-shaft, from the halls to the way in.
    await act('^Climb the dead-shaft and leave a rope');
    // Out, rested, and asked again: what lies past the second level.
    await act(`^Out to ${heart}`);
    // Home with nothing left to eat (each descent eats a ration: OR-5442), the keep worked for, a night on the house.
    await to('shrine'); await act(rest);
    // Whoever has something new to say is led to for it (OR-12411): told on being spoken to, or else asked.
    const past = () => /\bTake \w+/.test(s.scene.lines.join(' '));
    await talk(priest); if (!past()) { await act('what lies past the halls'); } expect(past()).toBe(true);
    // The third trip: through the halls to the king's door, and down into the third level.
    // The rope first, the purse all but empty (the halls bring nothing home to sell): the other pole pays for it, the
    // rune long sprung, and Thea's scale mail is hers to fight in.
    await to('green'); await store(); await maybe('^Sell a ten-foot pole'); await act('^Buy .*rope');
    // And a ration to go down with, the club sold for it: a company gone down hungry is stopped on the way home.
    await act('^Sell a club'); await act('^Buy one ration');
    await maybe('^Buy a torch'); await maybe('^Buy an oil firebomb');
    await to('green'); await to('wood_edge'); await to('wood_ride'); await to('wood_burners'); await to('wood_stones');
    // The third trip begins at the depth reached: from the fallen stones, down to the halls in one act (Descents: the
    // rope left in the dead-shaft made the stair's foot sure), where the first two had walked the whole first level
    // (the mouth, the passage, the chamber, the back-stone, the stair). Not by the rope from the way in straight down
    // past the first level: every way below ground goes one level (OR-9201), and the journey walks its legs.
    await act('^Light a torch');
    moves = 0; await say(`travel:${P('ud_halls_stair_foot')}`); await lit();
    expect(at()).toBe(P('ud_halls_stair_foot'));
    expect(moves).toBeLessThan(walked);
    await maybe('^Attack '); await lit();
    const door = async () => {
      for (const room of ['ud_halls_bone_hall', 'ud_halls_gallery', 'ud_halls_kings_door']) {
        const on = () => rows(s).find(x => x.id === `exit:${P(room)}` || x.id === `exit:${P(room)}/0:Go`);
        // Whatever snare is across it looked at, then set off or gone by, as on the first level.
        if (!on()) { await maybe(RunnerFind.snare); await maybe('pole'); await lit(); }
        const way = on() ?? rows(s).find(x => x.id.startsWith(`exit:${P(room)}/0:Risk`));
        // A way refused while something here still bars it is fought for first (the halls' dead come at you).
        const went = way && await r.ask(JSON.stringify({ act: way.id }));
        if (went && 'error' in went) { await maybe('^Attack '); await to(room); } else if (went) { s = went as Said; }
        for (let i = 0; i < 40 && s.moment === 'fight' && !s.end; i++) {
          s = await r.ask(JSON.stringify({ act: RunnerFight.through })) as Said;
        }
        // Near death, as the page says of them, they pick no other fight, and go home.
        await lit(); if (under(c, 1 / 3)) { return; } await maybe('^Attack '); await lit();
      }
    };
    await door();
    // Whoever holds the king's door costs a company of two dear: home again to mend, and back to the door they held.
    if (under(c, 1 / 2)) {
      // What they fled comes after them, and stops the way out where it does: gone on with, not fought.
      for (let i = 0; i < 4 && at() !== P('green'); i++) { await act(`^Out to ${heart}`); }
      await maybe('^Bind .* wounds'); await to('shrine'); await nights(c, () => act(rest), maybe); await to('green'); await to('wood_edge'); await to('wood_ride'); await to('wood_burners'); await to('wood_stones');
      await act('^Light a ');
      // The journey stops where someone has moved in since the night before: dealt with, and on room by room.
      await say(`travel:${P('ud_halls_stair_foot')}`); await lit();
      if (at() !== P('ud_halls_stair_foot')) {
        await maybe('^Attack '); await lit(); await down(); await act('^Down to'); await lit();
      }
      await door();
    }
    // The king's door sealed with a stone, broken; and down.
    if (!await maybe('^Down to')) { await act('Break the seal-stone'); await lit(); await maybe('^Down to'); }
    expect(at()).toMatch(new RegExp(`^${P('ud_grave')}_`));
    // And a rope left in the king's chimney: the next trip goes down to the third level in one act, its legs walked.
    // (Whoever fell in the fight for the room is bound up, and the rope taken from them, if they had it.)
    await lit(); await maybe('^Attack '); await lit(); await maybe('^Bind .* wounds'); await maybe('^Take a coil of rope');
    await act("^Climb the king's chimney and leave a rope");
    // Seen hanging by a light (a torch gone out as the rope went up had left it unknown).
    await lit();
    // (Whoever has come in at the stair's foot meanwhile stops them on the way, and does not bar it.)
    await act(`^Out to ${heart}`); if (at() !== P('green')) { await act('^Up to'); await act(`^Out to ${heart}`); }
    for (const x of at() === P('green') ? ['edge', 'ride', 'burners', 'stones'] : []) { await to(`wood_${x}`); }
    await maybe('^Light a ');
    // In one act, its legs walked, or stopped once by them, and on by the rope in one more.
    moves = 0; await say(`travel:${P('ud_grave_antechamber')}`);
    if (at() === P('ud_halls_stair_foot')) { await to('ud_grave_antechamber'); }
    expect([at(), moves < 3]).toEqual([P('ud_grave_antechamber'), true]);
  }, 600000);
});
