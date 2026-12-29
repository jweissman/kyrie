import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { ScreenModel } from '../src/ui/screen-model';
import { Narrator } from '../src/presentation/narrator';
import { ChoiceList, type Choice } from '../src/presentation/choice-list';
import { SceneModel } from '../src/presentation/scene';
import { Travel } from '../src/session/travel';
import { Content } from '../src/content';
import { Canon } from '../src/canon/canon';
import { RegionRecruits } from '../src/world/region-recruits';
import type { Region, Settlement } from '../src/world/region-writer';
import type { CreatureStore } from '../src/creature-store';
import { Standing } from '../src/ui/standing';
import { WorldAssembler } from '../src/world/world-assembler';
import { DangerSense, type Reckoning } from '../src/presentation/danger-sense';
import { Advancement } from '../src/rules/advancement';
import { GeneratedWorld } from './support/generated';
import { Played as Steps } from './support/played';

// What the play-structure investigation of 6596e18 found in ordinary play, held here: a way that goes one way only
// says so, and a journey does not take it unasked (PT-17); a journey goes on past those who let the company by
// (PT-16); a risk that fails says who fell, and to what (PT-21); a mage in the dark can cast the light they have
// (PT-06); a warrior starts in mail, and a site's worthiest band that is no match for it says what that rests on
// (PT-38); and a recruit whose people cannot take their calling's class takes one near it (PT-13).
class Played {
  static readonly two = [{ name: 'Ama', raceId: 'human', classId: 'warrior' },
    { name: 'Bo', raceId: 'human', classId: 'warrior' }];
  static start(body: string, party: object[] = this.two) {
    const source = new OverlayBundleSource(NodeBundleSource.shared, {
      'ps/site.kyr': `Module ps "Played" { Place field "the field" is wilderness. ${body} Goal false. }`,
      'ps/module.json': JSON.stringify({ version: 1, source: 'site.kyr', rules: ['world'], globals: ['party'],
        exports: { party: 'party' } }),
      'ps.campaign.json': JSON.stringify({ version: 1, name: 'ps', modules: [{ id: 'p', bundle: 'ps/module.json' }],
        party }) });
    return PlaySession.start(source.resolve('ps.campaign.json'), 'ps', source);
  }
  static place(s: PlaySession, name: string) { return s.campaign.module.entities.find(e => e.name === name)!.id; }
  // The traveller at an inn, a scholar of the given people.
  static scholar(folk: string): string {
    return RegionRecruits.traveller({ id: 's1', name: 'Tapton', calling: 'scholar', traveller: 'Pim Ashdown', folk } as
      unknown as Settlement, 0, { ancestry: 'human' } as unknown as Region)[0]!;
  }
  // Walks the ways named, one after another, so that the company knows them.
  static async walk(s: PlaySession, ...ways: string[]) {
    for (const way of ways) {
      const id = this.place(s, way);
      await Steps.leg(s, PlayerView.choices(s.campaign).find(c => c.choice.id.startsWith(`go(${id},`))!.choice.id);
    }
  }
  static go(s: PlaySession, to: string) {
    return Travel.go({ campaign: s.campaign, perform: command => Steps.leg(s, command) }, this.place(s, to));
  }
  // Each site's worthiest band, by what its members are worth (as the fragile-start audit chose a ruin's climax), and
  // how one fresh of a calling, alone, reckons it.
  static async worthiest(seed: string, classId: string) {
    const party = [{ name: 'Ama', raceId: classId === 'mage' ? 'elf' : 'human', classId }];
    const w = await WorldAssembler.assemble(seed, NodeBundleSource.shared, { party });
    const c = (await PlaySession.start(w.path, seed, w.source, party)).campaign, read = c.readout;
    const best = new Map<string, { group: string; worth: number }>();
    for (const [group, members] of Object.entries(read.inhabitants)) {
      const site = /^region__(w\d+)/.exec(c.world.one('at', group) ?? '')?.[1];
      if (!site || members.some(m => read.partyIds.includes(m))
        || c.world.test(ModuleWriter.call('peaceable', group))) { continue; }
      const worth = members.reduce(
        (n, id) => n + Advancement.worth(c.catalog, read.creatures.find(x => x.id === id)!), 0,
      );
      if (worth > (best.get(site)?.worth ?? -1)) { best.set(site, { group, worth }); }
    }
    return [...best.values()].map(({ group }) => ({ name: c.module.entities.find(e => e.id === group)?.name,
      level: Math.max(...read.inhabitants[group]!.map(id => read.creatures.find(x => x.id === id)!.base.level)),
      reckoning: DangerSense.reckon(c, group) as Reckoning }));
  }
}

describe('a way that goes one way only', () => {
  const body = `Place start "the gallery" is room within field outdoors.
    Place top "the top of the pipe" is room within field outdoors.
    Place bottom "the bottom of the pipe" is room within field outdoors.
    Passage stair "the stair" is path between start and top.
    Passage pipe "the great pipe" is path between top and bottom one way.
    Company party "You" of 2 at start.`;
  it('says so by its own name, and asks again before it is taken', async () => {
    const s = await Played.start(body);
    await Played.walk(s, 'the stair');
    const down = ChoiceList.all(ChoiceList.explore(ScreenModel.build(s.campaign)))
      .find(c => c.command?.startsWith('go(') && c.command.includes('pipe'))!;
    expect(down.label).toContain('by the great pipe');
    expect(down.grave).toBe('There is no coming back this way.');
  }, 60000);
  it('is not taken by a journey: the journey stops before it', async () => {
    const s = await Played.start(body);
    await Played.walk(s, 'the stair', 'the stair');
    const done = await Played.go(s, 'the bottom of the pipe');
    expect([done.arrived, done.stopped, done.legs.length]).toEqual([false, 'There is no coming back by the great pipe', 1]);
  }, 60000);
});

describe('a journey', () => {
  // Hobs parleyed with stopped every journey past them, as danger.
  it('goes on past those who let the company by', async () => {
    const s = await Played.start(`Place a "the first room" is room within field outdoors.
      Place mid "the middle room" is room within field outdoors.
      Place c "the far room" is room within field outdoors.
      Passage ab "the first track" is path between a and mid.
      Passage bc "the second track" is path between mid and c.
      Company party "You" of 2 at a.
      Person hobs "the hobs" at mid { Role "hobs at their ease". Ancestry goblin. Calling thief. Level 1. Numbers 2. }
      Initially Assert tolerates(hobs, party).`);
    await Played.walk(s, 'the first track', 'the second track', 'the second track', 'the first track');
    const done = await Played.go(s, 'the far room');
    expect([done.arrived, done.stopped, done.legs.length]).toEqual([true, undefined, 2]);
  }, 60000);
  // Faced down, the robbers stayed with the same options, and nothing showed what had changed (PT-32).
  it('shows a band that lets the company by as doing so', async () => {
    const s = await Played.start(`Place a "the first room" is room within field outdoors.
      Company party "You" of 2 at a.
      Person hobs "the hobs" at a { Role "hobs at their ease". Ancestry goblin. Calling thief. Level 1. Numbers 2. }
      Initially Assert tolerates(hobs, party).`);
    const hobs = ScreenModel.build(s.campaign).people.find(p => p.name.startsWith('the hobs'))!;
    expect(hobs.note).toBe('letting you by');
  }, 60000);
  // Warned off, the robbers stayed where they stood (PT-32): one with somewhere to go gives ground and goes there.
  it('sends a band that is warned off back to where it keeps, in its own words', async () => {
    const s = await Played.start(`Place a "the first room" is room within field outdoors.
      Place den "the den" is room within field outdoors.
      Passage track "the track" is path between a and den.
      Company party "You" of 2 at a.
      Person hobs "the hobs" at a { Role "hobs on the road". Ancestry goblin. Calling thief. Level 1. Numbers 2.
        Temperament territorial. Refuge den. }
      Initially Assert warnedOff(hobs, party). Initially Assert tolerates(hobs, party).`);
    const event = await Steps.leg(s, 'wait');
    expect(s.campaign.world.one('at', Played.place(s, 'the hobs'))).toBe(Played.place(s, 'the den'));
    expect(event.perceptions?.map(p => p.text)).toContainEqual(expect.stringMatching(/^The hobs give ground/));
  }, 60000);
});

describe('a risk that fails', () => {
  it('says who fell, to what, and what follows', async () => {
    const s = await Played.start(`Place near "the near bank" is room within field outdoors.
      Place far "the far bank" is room within field outdoors.
      Passage ford "the ford" is path between near and far.
      Company party "You" of 2 at near.
      Hazard torrent "the torrent" means "Deal (100) bludgeoning damage to ally.".
      Thing water "deep water" on ford {
        State high dangerous "The river runs high over the ford.".
        State fallen "The river has fallen.".
        Hurts with torrent when high then fallen.
      }`);
    const risk = PlayerView.choices(s.campaign).find(c => /^Risk deep water.*; you go first/.test(c.choice.name))!;
    const done = await Steps.leg(s, risk.choice.id);
    expect(done.response).toContain('The torrent brings you down, and the company does not cross.');
    expect(done.response).not.toContain('exposed adventurer');
  }, 60000);
});

describe('in the dark', () => {
  it('a mage can cast the light they have prepared, where the dark is', async () => {
    const s = await Played.start(`Place cellar "the cellar" is room within field underground.
      Company party "You" of 1 at cellar. Initially Assert unlit(cellar).`,
      [{ name: 'Osric', raceId: 'human', classId: 'mage' }]);
    const screen = ScreenModel.build(s.campaign);
    expect(screen.dark).toBe(true);
    // Said as one row in whole words, whom it is cast on with it (PB-29).
    const cast = ChoiceList.all(ChoiceList.explore(screen)).find(c => c.label === 'Cast Light')!;
    expect(cast.command).toMatch(/^field_spell\(.*conjure_light/);
    await Steps.leg(s, cast.command!);
    expect(ScreenModel.build(s.campaign).dark).toBe(false);
  }, 60000);
});

describe('a start', () => {
  // Plate at the start made ordinary foes harmless ("a common foe needs 20"): plate is something to buy.
  it('puts a warrior in mail, never plate', () => {
    const worn = Array.from({ length: 40 }, (_, i) => new Content(`mail${i}`)
      .createCreature(ItemCatalog.canon, 'w', { raceId: 'human', classId: 'warrior' }))
      .map(c => c.state.inventory?.find(i => i.equipped && Canon.items[i.definition]?.armor)?.definition);
    expect(new Set(worn)).toEqual(new Set(['ring', 'scale', 'chainmail']));
  });
  // A halfling scholar came as a warrior. Whoever is for hire is human now, whatever the town's folk (DR-487: the
  // people the sitters are painted of), and of the calling they were drawn with.
  it('gives a recruit whose people cannot take their calling\'s class one near it, and is human', () => {
    expect(['halfling', 'dwarf', 'elf'].map(folk => /Ancestry (\w+)\. Calling (\w+)\./.exec(Played.scholar(folk))
      ?.slice(1))).toEqual([['human', 'bard'], ['human', 'cleric'], ['human', 'mage']]);
  });
});

describe('a site\'s worthiest band', () => {
  // The audit heard a ruin's climax "no match for you" to a fresh warrior in a third of first ruins. Out of mail, the
  // great barrow's last king, a revenant of the fifth level, still was: Sweep had him prone nearly every turn of every
  // fight played out, and the reckoning said nothing of it. Sweep rests three turns now, as Orsino's skills do (the
  // OWN-28 diagnosis: every reckoning had fought with it free each turn), so he is a long fight, said so, since he
  // shrugs off half of what steel does (PT-23); and since the dead use their own powers, his drain and his paralysing
  // touch (M19-81), one a fresh warrior alone could lose. To a mage, he is more than they can take. And since only a
  // wound triggers a damage kind's condition (R9-06, the lead's ruling of 13 November), a warrior's blows for nothing
  // on his half-proof hide no longer make him bleed: to a fresh warrior alone he is more than he can take, too.
  it('is no walkover for a fresh warrior when above it, and more than a mage can take', async () => {
    const warrior = await Played.worthiest('cov7', 'warrior'), mage = await Played.worthiest('cov7', 'mage');
    // No walkover, and long: hard at the least, his drain the SRD's Vampiric Touch now (case 52), kinder than
    // Orsino's Life Drain was, so he is no longer always beyond a fresh warrior alone.
    const kingW = warrior.find(b => b.name?.startsWith('the barrow-king'))?.reckoning;
    expect(['hard', 'grave', 'deadly']).toContain(kingW?.danger ?? '');
    expect(kingW?.text).toContain('It will be long: your weapons barely bite it; fire or radiant would serve better.');
    // A mage's fire bites it, as a blade bites it by half (a mummy's resistances: the fresh playtest of 7 November);
    // but her blows for nothing no longer set it burning or bleeding either (R9-06), and he is beyond her again. Grave
    // at the least: a first-level mage once reckoned deadly here could cast only the spell each slot had been prepared
    // with, and now casts any she knows from a ready slot (OP-05, 15 November), so she is a little less hopeless.
    const king = mage.find(b => b.name?.startsWith('the barrow-king'))?.reckoning.danger ?? '';
    expect(['grave', 'deadly']).toContain(king);
    // A fresh company is of the first level: no band above it is a bare walkover.
    expect(warrior.filter(b => b.level > 1 && b.reckoning.danger === 'slight' && !/so long as/.test(b.reckoning.text)))
      .toEqual([]);
  }, 120000);
});

describe('one of the company who is down', () => {
  // A healer could not heal a companion down outside a fight, and the page did not say why (PT-19).
  it('is said to be senseless, with what follows; and dead, with what would bring them back', async () => {
    const s = await Played.start('Place yard "the yard" is room within field outdoors. Company party "You" of 2 at yard.');
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures, bo = s.campaign.state.partyIds[1]!;
    const lease = store.acquire([bo]);
    try { lease.creatures[0]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
    await Steps.leg(s, 'wait');
    expect(ScreenModel.build(s.campaign).party.map(m => m.fallen)).toEqual([undefined, Standing.senseless]);
    const again = store.acquire([bo]);
    try {
      again.creatures[0]!.state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' });
      again.commit(again.creatures);
    } finally { again.release(); }
    await Steps.leg(s, 'wait');
    expect(ScreenModel.build(s.campaign).party[1]!.fallen).toBe(Standing.dead);
  }, 60000);
  // Someone dead is said to be once, beside their name, not twice ("Sir Hamo Ashdown … · dead  dead": the cold
  // evaluation).
  it('is said once to be dead, of someone not of the company', async () => {
    const s = await Played.start('Place yard "the yard" is room within field outdoors. Company party "You" of 2 at yard. '
      + 'Person carter "Mira" at yard { Role "a carter". Ancestry human. Calling commoner. Level 1. Peaceable. }');
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const carter = s.campaign.module.entities.find(e => /carter$/.test(e.id))!.id;
    const mira = s.campaign.readout.inhabitants[carter]![0]!, lease = store.acquire([mira]);
    try {
      lease.creatures[0]!.state.hp = 0; lease.creatures[0]!.state.conditions.push({ id: 'slain', remaining: 1, clock: 'until-removed' });
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await Steps.leg(s, 'wait');
    const her = SceneModel.build(ScreenModel.build(s.campaign)).subjects.find(x => x.name === 'Mira')!;
    expect([her.state, her.note]).toEqual(['dead', 'a carter']);
  }, 60000);
  // What one who lies senseless carries had been put under one choice, not a row of them (the cold evaluation: six
  // "Take … from Maud for Mindartis" stood on the page while she lay on the floor). It is the pack's now, beside what
  // is given or set down there (OR-381, CL-67's fold): under each thing in their keeping, a row for each who could take
  // it, saying for whom, nothing of theirs offered twice; and the scene offers none of it.
  it('offers what they carry in the pack, under each thing, a row for each who could take it', async () => {
    const s = await Played.start('Place yard "the yard" is room within field outdoors. Company party "You" of 2 at yard.');
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures, bo = s.campaign.state.partyIds[1]!;
    const lease = store.acquire([bo]);
    try { lease.creatures[0]!.state.hp = 0; lease.commit(lease.creatures); } finally { lease.release(); }
    await Steps.leg(s, 'wait');
    const screen = ScreenModel.build(s.campaign), name = screen.party[1]!.name;
    const leaves = (cs: Choice[]): Choice[] => cs.flatMap(c => [c, ...leaves(c.children ?? [])]);
    expect(leaves(ChoiceList.explore(screen).flatMap(x => x.choices)).filter(c => /^take_from\(/.test(c.command ?? '')))
      .toEqual([]);
    const theirs = ChoiceList.pack(screen).find(x => x.title === `${name} carries`)!;
    const taking = leaves(theirs.choices).filter(c => /^take_from\(/.test(c.command ?? ''));
    expect(taking.length).toBeGreaterThan(1);
    expect(taking.every(c => c.label === 'Take it')).toBe(true);
    expect(new Set(taking.map(c => c.command)).size).toBe(taking.length);
  }, 60000);
});

describe('a warning', () => {
  // Its patience, the rest of the watch, was spent silently by reading and looking until they came on (PT-39).
  it('says, on whatever would take the company past it, who will not wait for it', async () => {
    const s = await Played.start(`Place out "the hillside" is room within field outdoors.
      Place den "the den" is room within field outdoors.
      Passage mouth "the den's mouth" is path between out and den.
      Company party "You" of 2 at out.
      Person wolves "the wolves" at den { Role "wolves at their den". Species wolf. Numbers 2. Temperament territorial.
        Warns "Two wolves stand up out of the bracken by the den, hackles up, growling.". Comes "The wolves come at you.". }`);
    await Played.walk(s, "the den's mouth");
    const screen = ScreenModel.build(s.campaign), warned = screen.warned!;
    expect(warned.by).toBe('the wolves');
    const choices = ChoiceList.all(ChoiceList.explore(screen)).filter(c => c.command);
    const marked = choices.filter(c => /^(The wolves will not wait for it|You wait for the wolves)/.test(c.note ?? ''));
    expect(marked.length).toBeGreaterThan(0);
    // What is done toward the wolves themselves (a blow) is no wait to them (play 9: the spiders' Attack was marked).
    const toward = (c: { command?: string }) => c.command!.includes(warned.id!);
    // Nor is a way out (impatient-presser-v3-1, P68): gone, the warning is let go, and "will not wait for it" beside
    // the way back to the hillside would tell of a charge that never comes.
    const away = (c: { command?: string }) => /^(go|travel|journey)\(/.test(c.command!);
    expect(choices.some(c => away(c) && !marked.includes(c))).toBe(true);
    expect(choices.every(c => marked.includes(c) === ((c.minutes ?? 0) >= warned.left && !toward(c) && !away(c))))
      .toBe(true);
    expect(choices.some(c => /^attack\(/.test(c.command!) && toward(c) && !marked.includes(c))).toBe(true);
    // And the page says how long they will wait (the Banns at Hessel's friction 23), as beasts do: watching, then on
    // the company (round 10, S).
    expect(Narrator.leaf(s.campaign, screen).presence)
      .toContain(`Stay, and in ${warned.left} minutes the wolves will be on you.`);
  }, 60000);
});

describe('a night in the open', () => {
  // A mage of four hit points lost one to a night on a pass, the Muzgavor in seed2, unwarned (PT-41).
  it('says what it costs before the camp is made, where the cold comes down after dark', async () => {
    const w = await WorldAssembler.assemble('seed2', NodeBundleSource.shared,
      { origin: 'wanderer', party: [{ name: 'Osric', raceId: 'human', classId: 'mage' }] });
    const s = await PlaySession.start(w.path, 'seed2', w.source);
    GeneratedWorld.put(s, 's1_s3_way');
    await Steps.leg(s, 'wait');
    const camp = ScreenModel.build(s.campaign).camp.flatMap(a => a.children ?? [a]).find(a => a.command?.startsWith('camp('));
    // And who lies in wait on it after dark, where someone does (CL-58: seed2's raiders keep the same way).
    const said = (cold: string, way: string) => new RegExp(`^The cold on the \\S+ ${cold}\\.`
      + `( The [a-z ]+ lie in wait by ${way} way after dark(, and it is dark)?\\.)?$`);
    expect(camp?.grave).toMatch(said('comes down after dark, and there is no shelter here', 'this'));
    // After dark, the way onto it says so too (the laboratory's mage walked onto it at two hit points, and died).
    GeneratedWorld.put(s, 's1_green');
    // Something may come by on the green before dark (a circus parades there on the first afternoon) and break the
    // wait off; wait again until it is dark.
    for (let n = 0; n < 4 && !s.campaign.world.test(ModuleWriter.call('dark')); n++) { await Steps.leg(s, 'wait_for_dark'); }
    const onto = ChoiceList.all(ChoiceList.explore(ScreenModel.build(s.campaign)))
      .find(c => c.command?.startsWith('go(') && c.command.endsWith(',region__s1_s3_way)'));
    expect(onto?.grave).toMatch(said('is down already, and there is no shelter there', 'that'));
  }, 60000);
});
