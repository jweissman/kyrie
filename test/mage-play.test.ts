import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenModel } from '../src/ui/screen-model';
import { PartyCapabilities } from '../src/rules/party-capabilities';
import { Obituary } from '../src/narrative/obituary';
import { Voice } from '../src/narrative/voice';
import { GeneratedWorld } from './support/generated';
import type { CreatureGenerationContext } from '../src/content';
import { ModuleWriter, type Change } from 'kyr-lang';
import { Played } from './support/played';
import { Wounded } from './support/wounded';

// What a mage's first afternoon in cov7's king-barrow found. Tharash, a warrior, saw off three beetles that "were no
// match for you" while they bit Wenna, at seven hit points, down; her conjured light went out as she fell; she died
// of the fall at rest; and the page said she fell at the forecourt, where she was carried, struck "with a mandibles".
class Barrow {
  static async start(party: CreatureGenerationContext[], seed = 'cov7') {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { party });
    return PlaySession.start(w.path, seed, w.source, party);
  }
  static readonly mage = { name: 'Wenna', raceId: 'human', classId: 'mage' } as CreatureGenerationContext;
  static async take(s: PlaySession, pattern: RegExp) {
    const c = PlayerView.choices(s.campaign).find(x => pattern.test(x.choice.name));
    if (!c) { throw new Error(`No ${pattern}`); }
    return Played.leg(s, c.choice.id);
  }
  // Into a room, with light to see by.
  static put(s: PlaySession, room: string) {
    const c = s.campaign as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', `region__${room}`) },
      { kind: 'retract', call: ModuleWriter.call('unlit', `region__${room}`) }]));
  }
  static seen(s: PlaySession) { return PlayerView.observe(s.campaign).observations.map(o => o.text); }
}

describe('a mage in the king-barrow', () => {
  // In a1's barrow, at its end: cov7's beetles, since foes choose as their kind would and not always the frailest,
  // no longer go for the mage, and are told as no match.
  it('is told who could fall in a fight the company would win, and by whom', async () => {
    // A warrior beside her: the barrow's dead are mummies, whom a blade bites only by half (their resistances, the
    // fresh playtest of 7 November), so with his sword the fight is one they would likely win and she could fall in
    // (a thief's knife had made it that before; now, with a thief, it could be lost). She is the one who plays, so it
    // is said to her as "you", and asked before it is begun (OR-322: Marks.asks).
    const s = await Barrow.start([Barrow.mage, { name: 'Tharash', raceId: 'human', classId: 'warrior' }], 'a1');
    GeneratedWorld.put(s, 'w4_end');
    const dead = ScreenModel.build(s.campaign).people.find(p => /barrow-dead/.test(p.name))!;
    expect(dead.reckoning).toMatchObject({ danger: 'hard',
      text: 'Tharash reckons you would likely beat them, but you could fall.', mortal: true });
  }, 60000);
  // Alone, the one who could fall is the one who plays, and no one would get them up: the laboratory's lone warrior
  // took on hobs reckoned only "someone could fall", and died.
  it('tells one who is alone that they could fall, with no one to get them up', async () => {
    const s = await Barrow.start([Barrow.mage]);
    GeneratedWorld.put(s, 'w9_barrow_back_stone');
    // Whoever holds the back-stone, by the world's own draw (OR-11176).
    const { reckoning } = ScreenModel.build(s.campaign).people.find(p => p.reckoning)!;
    expect(reckoning!.text).not.toContain('someone');
    if (reckoning!.danger === 'hard') {
      expect(reckoning!.text).toBe('You would likely beat them, but you could fall, with no one to get you up.');
    }
  }, 60000);
  it('keeps a conjured light over one who has fallen, where a torch falls with them', async () => {
    const s = await Barrow.start([Barrow.mage]), wenna = s.campaign.readout.creatures[0]!;
    const fallen = (condition: string) => ({ ...structuredClone(wenna),
      state: { ...structuredClone(wenna.state), hp: 0, conditions: [{ id: condition, remaining: 3 }] } });
    expect(PartyCapabilities.has(ItemCatalog.canon, 'light', [fallen('lit')])).toBe(true);
    expect(PartyCapabilities.has(ItemCatalog.canon, 'light', [fallen('torchlit')])).toBe(false);
  }, 60000);
  it('hears its leader as someone, and says what was read as read', async () => {
    const s = await Barrow.start([Barrow.mage]);
    Barrow.put(s, 'w9_barrow_chamber');
    expect(Barrow.seen(s).join(' ')).toContain('the slow scrape of a whetstone on steel');
    Barrow.put(s, 'w9_barrow_passage');
    await Barrow.take(s, /^Read the words on the passage stone$/);
    expect(Barrow.seen(s)).toContain('You have read the words cut on the passage stone.');
  }, 60000);
  it('sets out with the dew on the grass only early in the morning', () => {
    // By land, as the setting out says it (by: land or water, OR-7225).
    const early = Voice.tiers('journey-depart', { time: 'morning', sky: 'fair', light: 'early', by: 'land' }).flat();
    const late = Voice.tiers('journey-depart', { time: 'morning', sky: 'fair', by: 'land' }).flat();
    expect(early.some(l => /dew/.test(l.text))).toBe(true);
    expect(late.some(l => /dew|shadow long/.test(l.text))).toBe(false);
  });
  // The follow-up review: companions went from the page once everything had been asked of them.
  it('keeps a companion with the company when nothing is left to ask them', async () => {
    const w = await WorldAssembler.assemble('cov7', NodeBundleSource.shared, { origin: 'wanderer', party: [Barrow.mage] });
    const s = await PlaySession.start(w.path, 'cov7', w.source);
    Barrow.put(s, 's1_taproom');
    await Barrow.take(s, /^Ask Tharash whether/);
    await Barrow.take(s, /^Ask Tharash to join the company$/);
    // Every question put to him once (each can be put again, for the same answer: NAR-03); the Commander's orders
    // ("Ask Tharash to wait here", "… to come on again") are orders, not questions (OR-21: taken as questions, the
    // walk left him behind and called him on by turns).
    const question = /^Ask Tharash (?!again|to wait here|to come on)/;
    for (let n = 0; n < 8; n++) {
      const ask = PlayerView.choices(s.campaign).find(c => question.test(c.choice.name));
      if (!ask) { break; }
      await Played.leg(s, ask.choice.id);
    }
    expect(PlayerView.choices(s.campaign).some(c => question.test(c.choice.name))).toBe(false);
    expect(ScreenModel.build(s.campaign).people.filter(p => p.companion).map(p => p.name.split(',')[0])).toEqual(['Tharash']);
  }, 60000);
  // "The elders looks up, and puts their hands still": of many, only what can be said of many.
  it('is greeted by the elders of the town as many', async () => {
    const s = await Barrow.start([Barrow.mage]);
    Barrow.put(s, 's1_green');
    const event = await Barrow.take(s, /^Talk to the elders$/);
    expect(event.voiced?.map(v => v.text)).toContain('The elders break off talking to hear you.');
  }, 60000);
  // Against the barrow's dead, a fight a lone mage loses: the beetles had been that fight until she could cast what she
  // knows (OP-05, 15 November), and she now beats them. She comes to them on her last hit point: whole, she beat them
  // too by the one seed's dice, once a turn nobody chose cast nothing of a slot (OR-14105).
  it('says where one fell, and what struck them, when no one is left', async () => {
    const s = await Barrow.start([Barrow.mage], 'a1');
    GeneratedWorld.put(s, 'w4_end');
    Wounded.company(s.campaign, () => 1);
    await Barrow.take(s, /^Attack the barrow-dead$/);
    expect(s.campaign.running).toBe(false);
    const [fell, , struck] = Obituary.of(s.campaign).lines;
    expect(fell).toStartWith('Wenna fell at the round chamber');
    expect(struck).toMatch(/with its claws/);
  }, 60000);
});
