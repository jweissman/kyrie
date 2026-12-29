import { describe, expect, it } from 'bun:test';
import { SceneModel } from '../../src/presentation/scene';
import { Tiny } from '../support/tiny';
import { Foregone } from '../../src/ui/foregone'; import { FightShown } from '../../src/ui/fight-shown';
import { Terminal } from '../../src/cli/terminal';
import { PlayerView } from '../../src/presentation/player-view';
import type { Asking } from '../../src/cli/terminal-input';
import { EngineHost } from '../../web/engine/engine-host';
import type { Frame, Message } from '../../src/creation/protocol';
import { Battle } from '../../src/battle';
import { ReadyClock } from '../../src/ready-clock';
import { CompanyCommand } from '../../src/campaign/company-command';
import { CreatureStore } from '../../src/creature-store';
import { CompanyFight } from '../../src/company-fight';
import { PlainBlows } from '../../src/presentation/plain-blows';
import { Pressing } from '../../src/pressing';
import { RunnerFight } from '../../src/cli/runner-fight';
import { FightTold } from '../../src/frame/fight-told';
import { QuestionAsked } from '../../src/frame/question-asked';
import { BandNames } from '../../src/narrative/band-names';
import { Fought } from '../../src/presentation/fought';
import { Content } from '../../src/content';

// A foregone fight is one act (the first blind playtest, 14 November: six rounds of a fight the game had called
// easily won; BP-01). An attack the reckoning calls easily won is fought through by the company's own tactics, asking
// nothing, unless it turns; a fight of any danger is the player's, turn by turn. The terminal and the page's host read
// the one rule (Foregone). A warrior of the tenth level in a cellar with a rat, and one of the second with an owlbear:
// "no match" wants a lower bound of nine in ten on winning (FightOdds), which a second-level warrior bitten and
// bleeding now and then by a rat does not reach. It is no fight of theirs but the first that has its own page (DR-539):
// where they have been blooded, another rat was fought before it.
const cellar = (foe: string, more = '') => Tiny.start(`
  Place cellar "the cellar" is room.
  Person foe "${foe === 'rat' ? 'a rat' : 'an owlbear'}" at cellar { Role "what is in the cellar". Species ${foe}. }
  ${more}
  Company party "You" of 1 at cellar.`, { horizon: ['inhabitants', 'canon'],
  party: [{ name: 'Wat', raceId: 'human', classId: 'warrior', level: foe === 'rat' ? 10 : 2 }] });
// One of each, made once: neither is changed by those that read them.
let made: Promise<[Tiny, Tiny]> | undefined;
const pair = () => made ??= Promise.all([cellar('rat'), cellar('owlbear')]);
const attack = (t: Tiny) => PlayerView.choices(t.campaign).find(r => r.action.schema === 'attack')!.choice;
// What the last command's fight was opened with, as the session keeps it.
const opened = (t: Tiny) => t.session.transcript.steps.at(-1)?.combat?.[0]?.ability;
// How many turns the page asks of the player in the fight a command begins, its first row taken at each, and what the
// fight's pages tell.
const fought = async (t: Tiny, command: string): Promise<{ asked: number; said: string[] }> => {
  let asked = 0;
  const said = new Set<string>();
  const tell = (f: Frame) => { FightTold.parts(f).forEach(p => said.add(FightTold.line(p))); };
  const host: EngineHost = new EngineHost((m: Message) => {
    if (m.kind !== 'frame' || m.refresh || !m.frame.combat) { return; }
    tell(m.frame);
    const hand = !m.frame.combat.outcome && m.frame.question?.hand;
    if (!hand) { return; }
    const [row] = hand.levels[hand.opens ?? 'hand']![0]!.rows, choice = row!.command ?? row!.children![0]!.command!;
    asked++; void Promise.resolve().then(() => host.handle({ kind: 'fight', choice }));
  });
  host.adopt(t.session);
  tell(await host.handle({ kind: 'perform', command }) as Frame);
  return { asked, said: [...said] };
};
// Whether the runner asks a turn of whoever plays by it, in the fight a command begins; and it is fought through.
const toRunner = async (t: Tiny, command: string): Promise<boolean> => {
  const fight = new RunnerFight(() => t.campaign).sets(t.screen, command);
  const leg = t.session.command({ key: command }, fight.controller), asked = 'turn' in await fight.next(leg);
  if (asked) { fight.choose(RunnerFight.through); }
  await leg;
  return asked;
};
// One life of several easy fights: the first by the runner, and whether it asked; the others as each reads them.
let life: Promise<{ t: Tiny; first: boolean }> | undefined;
// The first of them has two of the four things that make a fight worth putting to a player (DR-547): it is not alone,
// and what lies in the cellar is behind it.
const blooded = () => life ??= cellar('rat', `${['first', 'next', 'last'].map(id =>
  `Person ${id} "a ${id} rat" at cellar { Role "another". Species rat. ${id === 'first' ? 'Numbers 2. Lair cellar.' : ''} }`)
  .join('\n  ')} Item ham "a ham" is backpack at cellar.`)
  .then(async t => ({ t, first: await toRunner(t, 'attack(t__first)') }));
describe('a foregone fight', () => {
  it('is reckoned so for a rat, and not for an owlbear', async () => {
    const [rat, ogre] = await pair();
    expect(Foregone.is(rat.screen, attack(rat).id)).toBe(true);
    expect(Foregone.is(ogre.screen, attack(ogre).id)).toBe(false);
  });
  it('is fought through in the terminal without a turn asked of the player', async () => {
    const { t } = await blooded(), asked: string[] = [];
    const label = PlayerView.choices(t.campaign).find(r => r.choice.id === 'attack(t__foe)')!.choice.name;
    const answers = [label], input = { close: () => undefined, ask: async (q: string) => {
      asked.push(q); return answers.shift() ?? 'q';
    } } as Asking;
    const log = console.log, table = console.table;
    console.log = () => undefined; console.table = () => undefined;
    try { await Terminal.play(t.session, { input }); } finally { console.log = log; console.table = table; }
    // The scene's question, then the scene's again after the fight: no turn of it was asked.
    expect(asked).toHaveLength(2);
    expect(t.session.campaign.readout.creatures.find(c => c.id.startsWith('t__foe'))?.state.hp ?? 0).toBeLessThanOrEqual(0);
    expect(opened(t)).toBe(ReadyClock.engage.id);
  });
  // The word and the fight are one (OR-13048): "no match" is said of the fight Engage begins, and it had been fought
  // through by rounds. A cleric of the adit under talirawe, told so of an old wolf, was struck dead by the blow it had
  // gathered, in a fight that, engaged, she wins three hundred times in three hundred (OR-13287).
  it('is engaged on the page as it was reckoned, and still one act: no page is drawn of its turns', async () => {
    const { t } = await blooded();
    expect([(await fought(t.look(), 'attack(t__last)')).asked, opened(t)]).toEqual([0, ReadyClock.engage.id]);
  });
  it('is one fight: the next of the same command is reckoned for itself, and one handed back is the player\'s', async () => {
    const [rat, ogre] = await pair(), foregone = new Foregone(rat.screen, attack(rat).id);
    const [first, next] = [rat, ogre].map(t => t.campaign.encounterBattle(PlayerView.choices(t.campaign)
      .find(r => r.action.schema === 'attack')!.action.id)) as [Battle, Battle];
    expect([foregone.through(first, false), foregone.through(first, true), foregone.through(first, false)])
      .toEqual([true, true, false]);
    expect(foregone.through(next, true)).toBe(false);
  });
  // Whoever plays fights their own turns there as the reckoning fought them. Pressed on by a word to the company,
  // "strike", a warrior of pufopude and her friend turned no blow the eels gathered, and both fell in a fight that was
  // no match for them (OR-13048).
  it('is fought by a company of two blow for blow as its reckoning fights it', async () => {
    const t = await Tiny.start(`Place race "the race" is room.
  Person eels "the eels" at race { Role "eels". Species eel. Numbers 2. Level 1. Temperament territorial. Lair race. }
  Company party "You" of 2 at race.`, { horizon: ['inhabitants', 'conflict'],
      party: ['Wenna', 'Elswith'].map(name => ({ name, raceId: 'human', classId: 'warrior' })) });
    const c = t.campaign, row = PlayerView.choices(c).find(r => r.action.schema === 'attack')!;
    const { participants, options } = c.encounterOf(row.action.id);
    const ours = new Set(c.partyIds), acts = (b: Battle) => b.events.flatMap(e => e.type === 'action' ? [e.command] : []);
    const begun = (seed: string) => {
      const b = Battle.encounter(new CreatureStore(c.catalog, structuredClone([...c.readout.creatures])), participants,
        { seed, ...options });
      b.you = c.partyIds[0]; b.offerTime = true; b.rights = CompanyCommand.of(c);
      return b;
    };
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const pressed = begun(seed), reckoned = begun(seed);
      await CompanyFight.through(pressed, b => Promise.resolve(Pressing.turn(b)));
      PlainBlows.fight(reckoned, ours, false);
      expect([seed, acts(pressed)]).toEqual([seed, acts(reckoned)]);
    }
  });
  // The first fight of a life is where a player learns what one is, and somebody met by name in the aim's way is worth
  // the seeing (careful-reader-v3-16, P80: the church's dead cat, gone at one press in one sentence).
  it('has its own page all the same where it is the first of a life', async () => {
    const { t, first } = await blooded();
    expect([first, await toRunner(t.look(), 'attack(t__next)')]).toEqual([true, false]);
  });
  // "Why is there a fight versus a single beetle?" (the owner, 29 December; DR-547): one alone, with nothing behind it
  // and no way to be met but a blow, is told in a line, be it the first of a life.
  it('is told in a line, the first of a life or not, where there is nothing in it to lose or to win', async () => {
    expect(await toRunner(await cellar('rat'), 'attack(t__foe)')).toBe(false);
  });
  // And the page of the cat's fight, 29 December: "the dead cat of the bone-house" in each of its lines, under a head
  // that says the bone-house; "cats are the worse for radiant"; and "You unhurt" after a fight won without a wound.
  let church: Promise<Tiny> | undefined;
  const bones = () => church ??= Tiny.start(`Place bones "the bone-house" is room. Place vault "the vault" is room.
  Passage slab "the slab" is path between bones and vault.
  Person cat "the dead cat of the bone-house" at bones { Role "the church cat". Species cat. Variant zombie.
    Numbers 1. Level 1. Temperament territorial. Lair bones.
    State held blocking "The cat's bed is against the founder's slab.". } Initially Assert guards(cat, slab).
  Initially Assert bandSort(cat, sort_dead).
  Person gil "Gil" at vault { Role "a carter". Peaceable. }
  Objective bread when not been(party, vault) toward vault "Carry the bread to Gil.".
  Company party "You" of 2 at bones.`, { horizon: ['inhabitants', 'conflict', 'canon'], party: ['warrior', 'cleric']
      .map((classId, i) => ({ name: ['Wren', 'Ash'][i]!, raceId: 'human', classId })) });
  // "The badger's bed is against the founder's slab.", in the danger's own box and again over the row that asks for a
  // life's first blow (the first hand photographed at 390, 29 December; OR-12472).
  it('is asked for without telling again what the danger\'s own box says it is doing', async () => {
    const t = await bones();
    await t.session.command({ key: 'focus:ask:t__cat#look' });
    const { says } = QuestionAsked.drawn(t.session, { screen: t.screen, leaf: t.leaf }).question!.place!;
    await t.session.command({ key: 'focus:place' });
    expect(SceneModel.build(t.screen).subjects.find(x => x.id === 't__cat')!.says)
      .toEqual(['The cat\'s bed is against the founder\'s slab.']);
    expect(says).toMatch(/^Cat; level 1; \d+ HP; unhurt\. /);
  });
  it('has its own page where whoever holds the way of the aim followed is called as nobody else is', async () => {
    const t = await bones();
    // Nor under its likeness there, which a phone had in five lines (OR-12470).
    expect(SceneModel.build(t.screen).subjects.find(x => x.id === 't__cat'))
      .toMatchObject({ name: 'the dead cat of the bone-house', called: 'the dead cat' });
    // One fought after another, so that it is not the first of the life.
    const [cat] = t.campaign.readout.inhabitants.t__cat!, foe = new Content(cat!).creature('cat', cat!, 'goblins', 1);
    const own = (aim?: string) => FightShown.of(t.follow(aim).campaign,
      { previous: {}, state: { combatants: [foe] } } as unknown as Battle, 'slight');
    expect([own(), own('bread')]).toEqual([false, true]);
    const { asked, said } = await fought(t, 'attack(t__cat)');
    expect(asked).toBeWithin(1, 6);
    expect(said.filter(l => l.includes('of the bone-house') || l.startsWith('What it cost'))).toEqual([]);
    expect(said).toContain('The dead cat stands against you.');
    expect(said).toContain("Ash's rites of the dead: rotting cats are the worse for radiant harm.");
    expect(said).toContain('The fight is won over the dead cat without a wound.');
    // Told of somewhere else, by all of its name.
    expect([Fought.called(t.campaign), BandNames.of(t.campaign)].map(m => [...m.values()].find(n => n.includes('cat'))))
      .toEqual(['the dead cat', 'the dead cat of the bone-house']);
  });
});
