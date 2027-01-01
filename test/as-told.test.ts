import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlaySession } from '../src/session/play-session';
import { PlayerView } from '../src/presentation/player-view';
import { Tactics } from '../src/tactics';
import { ItemNames, ModuleWriter, type Change } from 'kyr-lang';
import { Voice } from '../src/narrative/voice';
import { Played } from './support/played';
import traffic from '../data/generation/scenes/traffic.json';
import { LooseCoin } from './support/loose-coin';
import { Called } from './support/called';

// People and things as the company would speak of them, found playing thorn with a ranger. The widow who sits on her
// step is "the woman in black" in every choice, as she is on the page, not a name nobody has told the company. A
// drover resting at an inn has news of where he came from, not of where he sits. What lies in wait in the cisterns
// makes no sound, but a ranger sees its slime at the mouth of the way. And heather is bought as heather.
class Thorn {
  static async start(calling = 'ranger', seed = 'thorn') {
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: calling }] });
    return PlaySession.start(w.path, seed, w.source);
  }
  static put(s: PlaySession, place: string) {
    const c = s.campaign as unknown as { world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', 'party', `region__${place}`) },
      { kind: 'retract', call: ModuleWriter.call('unlit', `region__${place}`) }]));
  }
  static names(s: PlaySession) { return PlayerView.choices(s.campaign).map(c => c.choice.name); }
  static seen(s: PlaySession) { return PlayerView.observe(s.campaign).observations.map(o => o.text).join(' '); }
}

// OR-8722, 19 December: the first country's places named in Common, its names re-pinned on purpose (Merscstede is
// Fenstead, Misthythe Riverview, Mistshaw Valerun).
describe('as the company would tell it', () => {
  it('calls the widow on her step what the page calls her', async () => {
    // Where her town is drawn (the green of whichever town the price on the raiders is placed in).
    const s = await Thorn.start(), home = s.campaign.world.one('at', 'pricePatron__widow')!;
    Thorn.put(s, home.replace(/^region__/, ''));
    expect(Thorn.names(s)).toEqual(expect.arrayContaining(['Talk to the woman in black',
      'Ask the woman in black what she is waiting for']));
  }, 60000);
  it('has a traveller resting at an inn tell of where they came from', async () => {
    const s = await Thorn.start();
    Thorn.put(s, 's1_taproom');
    // (Whoever the traveller is drawn as: the town's people are many, and the names drawn shift with them.)
    expect(Thorn.names(s).some(n => /^Ask \w+ for news of Fenstead$/.test(n))).toBe(true);
    expect(Thorn.names(s).some(n => /^Ask \w+ for news of Riverview$/.test(n))).toBe(false);
    // Eight in the morning is not the night: whoever rests there is making ready for the road, at the inn. Which of the
    // road's kinds rests at the first town is dealt by the roads' ids (OR-10361: it was the drover, now the messenger).
    const seen = Thorn.seen(s), kinds = Object.values(traffic.kinds) as { morning: string; rest: string[] }[];
    const said = (line: string) => {
      const cut = line.slice(12).search(/[,:{[]/);
      return seen.includes(line.slice(0, cut < 0 ? undefined : cut + 12).replace('{Name}', '').trim());
    };
    expect(kinds.filter(k => said(k.morning)).length).toBe(1);
    expect(kinds.filter(k => k.rest.some(said)).length).toBe(0);
  }, 60000);
  // In wren's mine (thorn's cisterns have nothing lying in wait since the ooze went down to the deepest level).
  it('lets someone who reads sign see what lies in wait, and nobody else', async () => {
    const ranger = await Thorn.start('ranger', 'wren'), warrior = await Thorn.start('warrior', 'wren');
    // Its ooze lies in wait in the hollow vault, seen from the breach (the deep's draws keyed by room since OR-1234).
    for (const s of [ranger, warrior]) { Thorn.put(s, 'w9_breach_breach'); }
    expect(Thorn.seen(ranger)).toContain('The stone at the way to the hollow vault is slick');
    expect(Thorn.seen(warrior)).not.toContain('its keeper waiting in there');
  }, 180000);
  it('does not offer to try what is already undone, nor to look at what was gathered, nor to send a goat off', async () => {
    const s = await Thorn.start('warrior');
    Thorn.put(s, 'w8_galleries_deep_gate');
    const tear = PlayerView.choices(s.campaign).find(c => c.choice.name === 'Tear the bronze plate from the gate')!;
    // What tearing the plate wakes falls on the company, which backs away in the moment before it closes (PT-10): the
    // test is not about the fight, which a warrior wins on one night's dice and loses on another's.
    await Played.leg(s, tear.choice.id, b => Promise.resolve(b.opening
      ? b.legalCommands().find(c => c.ability === 'flee')! : Tactics.choose(b.state, b.legalCommands())));
    expect(Thorn.names(s).filter(n => /^(Push and pull at|Listen at|Pry at) the seal/.test(n))).toEqual([]);
    Thorn.put(s, 'w8_gatehouse_gate_hall');
    await Played.leg(s, PlayerView.choices(s.campaign).find(c => c.choice.name === 'Gather up the coins')!.choice.id);
    expect(Thorn.names(s).filter(n => n.startsWith('Look closely') && LooseCoin.named.test(n))).toEqual([]);
    // A goat on a road, whoever's and wherever the country's people put it.
    const goat = s.campaign.module.entities.find(e => /_goat$/.test(e.id) && e.type === 'group')!;
    Thorn.put(s, s.campaign.world.one('at', goat.id)!.replace(/^region__/, ''));
    const name = goat.name.split(', ')[0]!;
    expect(Thorn.names(s).some(n => n.startsWith(`Ask ${name} to come with you`))).toBe(true);
    expect(Thorn.names(s).some(n => n.startsWith(`Tell ${name} not to wait`))).toBe(false);
  }, 60000);
  it('does not look again at a notebook read, nor call anything wildtype', async () => {
    const s = await Thorn.start();
    Thorn.put(s, 'w8_galleries_colonnade');
    await Played.leg(s, PlayerView.choices(s.campaign).find(c => c.choice.name === 'Unstrap the notebook and read it')!.choice.id);
    expect(Thorn.names(s)).not.toContain('Look closely at a damp notebook');
    // And what the party that camped there carried against the worst is in their pack (hoards.json#left).
    const left = s.campaign.module.entities.filter(e => e.id.startsWith('region__w8_galleries_colonnade_left'));
    expect(left.length).toBeGreaterThan(0);
    expect(Thorn.names(s).some(n => n.startsWith('Take') && n.includes(`${left[0]!.name} out of a rotted pack`))).toBe(true);
    // Orsino's wildtype is a kind as it is: d4's hall had "the wildtype voice".
    for (const seed of ['d4', 'thorn']) {
      const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared,
        { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'bard' }] });
      const e = (await PlaySession.start(w.path, seed, w.source)).campaign.module.entities;
      expect(e.filter(x => /wildtype/i.test(x.name)).map(x => x.name)).toEqual([]);
    }
  }, 90000);
  it('has a verb agree with whoever it follows: the reeve is, the bats are, and they are', () => {
    const line = '{Actor} [are|is] against you now, and {they} [mean|means] it.';
    expect(Voice.render(line, { actor: 'the toll-reeve', pronoun: 'they', many: false }))
      .toBe('The toll-reeve is against you now, and they mean it.');
    expect(Voice.render(line, { actor: 'the bats', pronoun: 'they', many: true }))
      .toBe('The bats are against you now, and they mean it.');
  });
  // Found by an independent review of the deployed game: a tinker crying "news for nothing" had only her work to
  // talk of. Whoever goes round the roads has the news of a neighbour, in the travellers' words.
  it('has a tinker who cries news give some, of a place along the road', async () => {
    const w = await WorldAssembler.assemble('a1', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] });
    const s = await PlaySession.start(w.path, 'a1', w.source);
    const news = s.campaign.module.actions.find(a => a.name === Called.town(s).say('Ask {r7} for news of Valerun'));
    expect(JSON.stringify(news)).toContain('Valerun');
  }, 60000);
  // And dice are bought as dice (cov7's ironmongery sold "a dice").
  it('says heather, comfrey, wine and dice as they are said, and a dandelion as one', () => {
    expect(['Heather', 'Comfrey', 'Kingsfoil', 'Wine', 'Dandelion', 'Dice'].map(n => ItemNames.called(n)))
      .toEqual(['heather', 'comfrey', 'kingsfoil', 'wine', 'a dandelion', 'dice']);
  });
});
