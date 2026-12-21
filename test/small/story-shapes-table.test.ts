import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { AssemblyChain } from '../support/assembly-chain';
import { WhyProcess } from '../../src/cli/why-process';

// A prototype of the owner's move (a) (28 December; doc/architecture/mission-22/beta/story-shapes-findings.md): a
// light scene of Fair Weather (Constance Ferrar's, constance.kyr, which reads three facts of its siblings) made a
// scenario table's row: a library situation whose people and places are roles (kin, landing, shore), whose shared
// facts are relations its host binds (due: the kin is come; returned: the water has given back its dead), whose words
// are drawn by terrain from its tables or given, and whose state is its situation's phases. Rolled twice in one world
// with different bindings: a merchant's daughter at a quay on the marsh, and a carter at a ford in the hills. The
// second is a beat after the first (move (b)'s chaining, as the language allows it today): the first's eased role
// bound to the host's relation, and a rule of the host's own opening the second's due on it.
const base = AssemblyChain.library('kin-come');
const world = `Place quay "the quay" is room at 0, 0 outdoors.
  Place slip "the Slip" is room at 1, 0 outdoors.
  Place ford "the ford" is room at 2, 0 outdoors.
  Place reeds "the reed-bed below the ford" is room at 3, 0 outdoors.
  Place elsewhere "far off" is room at 9, 9.
  Passage steps "the slip steps" is path between quay and slip taking 5 minutes.
  Passage lane "the river lane" is path between quay and ford taking 20 minutes.
  Passage bank "the bank" is path between ford and reeds taking 5 minutes.
  Person constance "Constance Ferrar" at elsewhere { Role "a merchant's daughter". Peaceable. }
  Person hobb "Ezra Hobb" at elsewhere { Role "a carter". Peaceable. }
  Company party "You" of 1 at quay.
  Relation packetIn(group). Relation drownedIn(place). Relation walkedDown(group). Relation spate(place).
  Relation buried(group). Relation mourned(group).
  Action watch_channel "Watch the channel for the packet" at quay { Requires not packetIn(constance). On success { Assert packetIn(constance). } Result "A sail shows at the mouth of the channel.". }
  Action third_ebb "Wait for the third ebb" at slip { Requires not drownedIn(slip). On success { Assert drownedIn(slip). } Result "The tide goes out a long way.". }
  Rule carter_comes when buried(constance) and not walkedDown(hobb) { Assert walkedDown(hobb). }
  Action spate_falls "Wait for the river to fall" at reeds { Requires not spate(reeds). On success { Assert spate(reeds). } Result "The brown water drops a foot by noon.". }
  Stage ferrar "Constance comes for her brother" of kin-come at quay {
    kin bound to constance. shore bound to slip. due bound to packetIn. returned bound to drownedIn.
    eased bound to buried.
  }
  Stage hobbs "the carter comes for his son" of kin-come at ford {
    kin bound to hobb. shore bound to reeds. due bound to walkedDown. returned bound to spate.
    eased bound to mourned.
    Given terrain "hills".
    Given drowned "Wat Hobb, the carter's son".
  }`;
const named = (t: Tiny, id: string) => t.campaign.module.entities.find(e => e.id === id)?.name;
const record = (t: Tiny, staging: string) => t.campaign.module.semantic!
  .find(r => r.kind === 'situation' && r.id.includes(`${staging}/`))!;

describe('a light scene as a scenario table\'s row', () => {
  it('is rolled twice, each its roles and its own words, its state each staging\'s own phases', async () => {
    const t = await Tiny.start(world, { horizon: [], base, seed: 'a' });
    expect(t.campaign.installations.map(i => i.id)).toEqual(['t', 'tferrar', 'thobbs']);
    // Drawn by each staging's terrain, or given.
    expect(['Matthew Ferrar', 'Tom Kellow', 'Ned Penrose'].some(n => named(t, 'tferrar__drowned')!.startsWith(n)))
      .toBe(true);
    expect(named(t, 'thobbs__drowned')).toBe('Wat Hobb, the carter\'s son');
    expect(named(t, 'thobbs__arrival')).toContain('comes down to the ford on foot');
    const phase = (s: string) => WhyProcess.phase(t.journey, record(t, s))?.id;
    // A situation is open where it is staged: the ford's is still before while the company is at the quay.
    expect([phase('ferrar'), phase('hobbs')]).toEqual(['arrive', 'before']);
    // The host's own fact, bound as due, brings each.
    await t.play('Watch the channel for the packet');
    expect(t.journey.seen()).toContain('A young woman in grey with a ledger');
    expect(phase('ferrar')).toBe('errand');
    // The carter's beat waits on hers: he has not come.
    expect(t.journey.at('t__hobb')).toBe('t__elsewhere');
    await t.play('Talk to Constance Ferrar', 'Ask Constance Ferrar who they have come for');
    expect(phase('ferrar')).toBe('find');
    expect(t.journey.offers('Look among the drowned')).toBe(false);
    await t.play('To the Slip');
    expect(t.journey.offers('Look among the drowned')).toBe(false);
    await t.play('Wait for the third ebb', 'Look among the drowned');
    expect(phase('ferrar')).toBe('turned');
    await t.play('To the quay', 'Talk to Constance Ferrar', 'Tell Constance Ferrar where');
    expect([phase('ferrar'), phase('hobbs')]).toEqual(['done', 'before']);
    expect([t.journey.holds('t__buried', 't__constance'), t.journey.holds('t__walkedDown', 't__hobb')])
      .toEqual([true, true]);
    expect(t.journey.at('t__constance')).toBe('t__slip');
    // The second roll, at the ford, by its own bindings.
    await t.play('To the ford');
    expect(phase('hobbs')).toBe('errand');
    await t.play('Talk to Ezra Hobb', 'Ask Ezra Hobb who they have come for');
    expect(t.journey.latest).toContain('I will not have him lie in the reeds');
    await t.play('To the reed-bed', 'Wait for the river to fall', 'Look among the drowned for Wat Hobb');
    expect(t.journey.latest).toContain('The seventh is Wat Hobb');
    await t.play('To the ford', 'Talk to Ezra Hobb', 'Tell Ezra Hobb where');
    expect([phase('ferrar'), phase('hobbs')]).toEqual(['done', 'done']);
    expect(t.journey.at('t__hobb')).toBe('t__reeds');
  }, 10000);
});
