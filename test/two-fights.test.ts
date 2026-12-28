import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { Narrator } from '../src/presentation/narrator';
import { ScreenModel } from '../src/ui/screen-model';
import { ActionFeedbackView } from '../src/presentation/action-feedback';
import { ModuleWriter, type Change } from 'kyr-lang';
import { Narration } from '../src/presentation/narration';
import { Played } from './support/played';

// A fight the company chose, then one that came at it straight after, told as one: found in cov2's mine, where the
// company attacked the mud in the haulage way and the Delvers' bone hounds, who had stood their ground, came at it
// when the mud was down. The page told the hounds falling, and not the mud, nor the thief who fell to it. Here the
// first level's rats, come into the hounds' shaft bottom, are attacked there, by a warrior seasoned enough to see both
// fights through (a thief of the third level falls to the rats alone since they are the SRD's dire rats; a warrior of
// the third falls to the hollow-stalker after them, since toughness is hit points and no armour: OR-11016).
describe('two fights in one', () => {
  it('tells the fight the company chose, and the one that came at it after', async () => {
    const w = await WorldAssembler.assemble('cov2', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior', level: 5 }] });
    const s = await PlaySession.start(w.path, 'cov2', w.source), way = 'region__w8_haulage_shaft_bottom';
    const hounds = `${way}_dwellers`;
    // A pack of rats of the first level, wherever the pacing put them (the smithy's, when this was written; a level's
    // elite keeps to a branch's end now, and the rats are elsewhere on it: SI-01).
    const rats = s.campaign.module.entities.find(e => /^region__w8_adit_\w+_dwellers$/.test(e.id) && e.name === 'the rats')!.id;
    const c = s.campaign as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', way) },
      { kind: 'retract', call: ModuleWriter.call('unlit', way) },
      { kind: 'assert', call: ModuleWriter.call('at', rats, way) },
      // The hounds have warned the company off, and their patience is spent.
      { kind: 'assert', call: ModuleWriter.call('warned', hounds, 'party') },
      { kind: 'set', call: ModuleWriter.call('patience', hounds), value: ModuleWriter.number(0) }]));
    const before = PlayerView.observe(s.campaign);
    const attack = PlayerView.choices(s.campaign).find(x => x.choice.name === 'Attack the rats')!;
    const event = await Played.leg(s, attack.choice.id);
    const told = { event, feedback: ActionFeedbackView.read(s.campaign, event, before), said: attack.choice.name,
      moved: false };
    const leaf = Narrator.leaf(s.campaign, ScreenModel.build(s.campaign), told);
    const lines = (leaf.exchange?.lines ?? []).map(l => l.text);
    // Whatever keeps the shaft bottom (the world's own draw, OR-11175), by its name's last word, without its role.
    const keeper = s.campaign.module.entities.find(e => e.id === hounds)!.name.split(',')[0]!.split(' ').at(-1)!;
    expect(lines.some(l => l.toLowerCase().includes(keeper.replace(/s$/, '').toLowerCase()))).toBe(true);
    // Each fight's end told once, the rats' and then the keepers' (OR-8701: the second's had been dropped as said).
    // Each in its own words, over whom it was won (FightEnd: the fight's own end, never the other's).
    // Whether the rats left a wound is the dice's: they bite at the SRD's +4; what it cost is said (OR-13155).
    // A blasting charge set across the way may go off after both, a third of its own.
    const over = new RegExp('^The fight is won( without a wound)?: [a-z ]*rats? (has|have) fallen\\.'
      + '( It cost you \\d+ HP \\(\\d+ left\\)\\.)?$');
    expect(lines.filter(l => /^The fight is won/.test(l)).slice(0, 2)).toEqual([
      expect.stringMatching(over) as unknown as string,
      expect.stringMatching(new RegExp(`^The fight is won.*${keeper.replace(/s$/, '')}`)) as unknown as string]);
  }, 60000);
  // The account after a fight tells how it turned out: who fell and how it ended, never the blows, which its own page
  // showed (OR-8564: the blow that felled each who fell had been kept, so that two wisps came back as seven lines).
  // Each line is known by its event (LineMoments: from, fell, hit, hurt, turning), never by its words (OR-5203).
  it('tells who fell and how it ended, and none of its blows', () => {
    const pack = 'the first of the pack';
    const lines = [{ text: 'Initiative: Wenna, the first of the pack, Mabon.', from: 'initiative' as const },
      { text: 'Mabon misses the first of the pack.', from: 'attack' as const },
      { text: 'Wenna takes 3 bludgeoning damage (0 HP left).', from: 'damage' as const, hurt: 'Wenna' },
      { text: 'Wenna falls.', from: 'death' as const, fell: 'Wenna', turning: true as const },
      { text: 'Rharash hits the first of the pack (rolled 15, needed 9).', from: 'attack' as const, hit: pack },
      { text: 'The first of the pack takes 1 slashing damage.', from: 'damage' as const, hurt: pack },
      { text: 'The first of the pack falls.', from: 'death' as const, fell: pack, turning: true as const },
      { text: 'The fight is won.', from: 'end' as const, concluded: true as const, turning: true as const }];
    expect(Narration.tidy(lines, lines.length)).toEqual(['Wenna falls.', 'The first of the pack falls.',
      'The fight is won.']);
  });
});
