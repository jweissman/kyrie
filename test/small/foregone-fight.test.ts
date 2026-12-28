import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Foregone } from '../../src/ui/foregone';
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

// A foregone fight is one act (the first blind playtest, 14 November: six rounds of a fight the game had called
// easily won; BP-01). An attack the reckoning calls easily won is fought through by the company's own tactics, asking
// nothing, unless it turns; a fight of any danger is the player's, turn by turn. The terminal and the page's host read
// the one rule (Foregone). A warrior of the tenth level in a cellar with a rat, and one of the second with an owlbear:
// "no match" wants a lower bound of nine in ten on winning (FightOdds), which a second-level warrior bitten and
// bleeding now and then by a rat does not reach.
const cellar = (foe: string, level = foe === 'rat' ? 10 : 2) => Tiny.start(`
  Place cellar "the cellar" is room.
  Person foe "${foe === 'rat' ? 'a rat' : 'an owlbear'}" at cellar { Role "what is in the cellar". Species ${foe}. }
  Company party "You" of 1 at cellar.`, { horizon: ['inhabitants', 'canon'],
  party: [{ name: 'Wat', raceId: 'human', classId: 'warrior', level }] });
const attack = (t: Tiny) => PlayerView.choices(t.campaign).find(r => r.action.schema === 'attack')!.choice;
// What the last command's fight was opened with, as the session keeps it.
const opened = (t: Tiny) => t.session.transcript.steps.at(-1)?.combat?.[0]?.ability;
describe('a foregone fight', () => {
  it('is reckoned so for a rat, and not for an owlbear', async () => {
    const rat = await cellar('rat'), ogre = await cellar('owlbear');
    expect(Foregone.is(rat.screen, attack(rat).id)).toBe(true);
    expect(Foregone.is(ogre.screen, attack(ogre).id)).toBe(false);
  });
  it('is fought through in the terminal without a turn asked of the player', async () => {
    const t = await cellar('rat'), asked: string[] = [], label = attack(t).name;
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
    const t = await cellar('rat'), fights: Frame[] = [];
    const host = new EngineHost((m: Message) => { if (m.kind === 'frame' && m.frame.combat) { fights.push(m.frame); } });
    host.adopt(t.session);
    await host.handle({ kind: 'perform', command: attack(t).id });
    expect([opened(t), fights.length]).toEqual([ReadyClock.engage.id, 0]);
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
});
