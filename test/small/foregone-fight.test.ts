import { describe, expect, it } from 'bun:test';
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
import { TinyCrypt } from '../support/tiny-crypt';
import { FightTold } from '../../src/frame/fight-told';
import { BandNames } from '../../src/narrative/band-names';
import { FoesCalled } from '../../src/presentation/foes-called';

// A foregone fight is one act (the first blind playtest, 14 November: six rounds of a fight the game had called
// easily won; BP-01). An attack the reckoning calls easily won is fought through by the company's own tactics, asking
// nothing, unless it turns; a fight of any danger is the player's, turn by turn. The terminal and the page's host read
// the one rule (Foregone). A warrior of the tenth level in a cellar with a rat, and one of the second with an owlbear:
// "no match" wants a lower bound of nine in ten on winning (FightOdds), which a second-level warrior bitten and
// bleeding now and then by a rat does not reach. It is no fight of theirs but the first that has its own page (DR-539):
// where they have been blooded, a rat in the yard was fought before it.
const cellar = (foe: string, level = foe === 'rat' ? 10 : 2) => Tiny.start(`
  Place cellar "the cellar" is room. Place yard "the yard" is room outdoors.
  Passage steps "the cellar steps" is stair between yard and cellar.
  Person first "a rat" at yard { Role "what is in the yard". Species rat. }
  Person foe "${foe === 'rat' ? 'a rat' : 'an owlbear'}" at cellar { Role "what is in the cellar". Species ${foe}. }
  Company party "You" of 1 at cellar.`, { horizon: ['inhabitants', 'canon'],
  party: [{ name: 'Wat', raceId: 'human', classId: 'warrior', level }] });
const blooded = async () => {
  const t = await cellar('rat');
  for (const c of ['go(t__steps,t__yard)', 'attack(t__first)', 'go(t__steps,t__cellar)']) { await t.perform(c); }
  return t;
};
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
const turns = async (t: Tiny, command: string): Promise<number> => (await fought(t, command)).asked;
// The crypt's foe come to by the page's lit row.
const below = async (t: Tiny): Promise<Tiny> => {
  for (let n = 0; n < 20 && t.where() !== 't__v_crypt_bones'; n++) { await t.perform(t.glance.acts[0]!.command!); }
  return t;
};
describe('a foregone fight', () => {
  it('is reckoned so for a rat, and not for an owlbear', async () => {
    const rat = await cellar('rat'), ogre = await cellar('owlbear');
    expect(Foregone.is(rat.screen, attack(rat).id)).toBe(true);
    expect(Foregone.is(ogre.screen, attack(ogre).id)).toBe(false);
  });
  it('is fought through in the terminal without a turn asked of the player', async () => {
    const t = await blooded(), asked: string[] = [], label = attack(t).name;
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
    const t = await blooded();
    expect([await turns(t, attack(t).id), opened(t)]).toEqual([0, ReadyClock.engage.id]);
  });
  it('is one fight: the next of the same command is reckoned for itself, and one handed back is the player\'s', async () => {
    const [rat, ogre] = [await cellar('rat'), await cellar('owlbear')], foregone = new Foregone(rat.screen, attack(rat).id);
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
  it('has its own page all the same where it is the first of a life, in few presses', async () => {
    const t = await cellar('rat');
    expect(await turns(t, attack(t).id)).toBeWithin(1, 4);
  });
  it('has its own page where whoever holds the way of the aim followed is called as nobody else is', async () => {
    const t = await TinyCrypt.start({ foe: 'rat' }, ['warrior'], `${TinyCrypt.errand}
      Person first "a rat" at road { Role "what is in the road". Species rat. Numbers 2. }`);
    await t.perform('attack(t__first)'); await t.play('To the green');
    await below(t);
    // The runner asks its turns; and as its first is asked, the rule itself, the aim followed or not.
    const command = `attack(${TinyCrypt.foe})`, fight = new RunnerFight(() => t.campaign).sets(t.screen, command);
    const begun: Battle[] = [];
    const leg = t.session.command({ key: command }, b => { begun.push(b); return fight.controller(b); });
    const at = await fight.next(leg), own = () => FightShown.of(t.campaign, begun[0]!);
    expect('turn' in at).toBe(true);
    expect([own(), (t.follow(), own())]).toEqual([true, false]);
    if ('turn' in at) { fight.choose(RunnerFight.through); await leg; }
  });
  // The page of the cat's fight, 29 December: "the dead cat of the bone-house" in each of its lines, under a head that
  // says the bone-house; "cats are the worse for radiant"; and "You unhurt" after a fight won without a wound.
  it('calls a foe named by the place it is met in without it there, and says once that nobody was hurt', async () => {
    const t = await below(await TinyCrypt.start({ foe: 'cat' }, ['warrior', 'cleric'], TinyCrypt.errand));
    const { said } = await fought(t, `attack(${TinyCrypt.foe})`);
    expect(said.filter(l => l.includes('of the bone-house') || l.startsWith('What it cost'))).toEqual([]);
    expect(said).toContain('The dead cat stands against you.');
    expect(said).toContain("Ash's rites of the dead: rotting cats are the worse for radiant harm.");
    expect(said).toContain('The fight is won over the dead cat without a wound.');
    // Told of somewhere else, by all of its name.
    expect([FoesCalled, BandNames].map(names => [...names.of(t.campaign).values()].find(n => n.includes('cat'))))
      .toEqual(['the dead cat', 'the dead cat of the bone-house']);
  });
});
