import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { Engaged } from '../../src/presentation/engaged';
import { Glanced } from '../support/glanced';
import { QuestionMenu } from '../../src/frame/question-menu';
import { Obituary } from '../../src/narrative/obituary';

// A warned threat answered by standing (OR-8041, OR-8042; cold play wanderer-1, 8 December): in the dome above
// Porthalen "Stand your ground" had carried no danger and no mark beside an attack drawn red, the lights in the dome,
// seen only after dark, had warned and come on at mid-afternoon, and the death page had said "as you went to wait a
// while". A level-1 thief, by day: grey shapes seen by day warn; lights seen only after dark neither warn nor fall on.
const world = `
  Place yard "the yard" is room outdoors.
  Place dome "the dome" is room outdoors.
  Place graves "the empty graves" is room outdoors.
  Passage path "the path up" is path between yard and dome.
  Passage lane "the lane" is path between yard and graves.
  Person day "the grey shapes" at dome { Role "grey shapes that walk the dome by day". Species wolf. Numbers 2. Level 2.
    Temperament territorial. Lair dome. Seen when hour(clock) >= 6 and hour(clock) < 19. }
  Person lights "the lights in the dome" at dome { Role "pale lights that go round the dome after dark". Species wisp.
    Numbers 2. Level 1. Temperament territorial. Lair dome. Seen when hour(clock) >= 19 or hour(clock) < 6. }
  Person dead "the restless dead" at graves { Role "the dead that walk the graves after dark". Species zombie.
    Numbers 2. Level 1. Temperament savage. Lair graves. Seen when hour(clock) >= 19 or hour(clock) < 6. }
  Company party "You" of 1 at yard.
  Goal false.`;
const start = () => Tiny.start(world, { horizon: ['inhabitants', 'canon'],
  party: [{ name: 'Sable', raceId: 'human', classId: 'thief' }] });
const holds = (t: Tiny, name: string, ...args: string[]) => t.world.test(ModuleWriter.call(name, ...args));

describe('a warned threat answered by standing', () => {
  it('is reckoned on "Stand your ground" as on an attack on it, and asked before it is pressed', async () => {
    const t = await start();
    await t.perform('go(t__path,t__dome)');
    expect(t.screen.warned).toMatchObject({ id: 't__day' });
    const menu = QuestionMenu.drawn(Glanced.of(t.session).frame(), 'here', []).choices;
    const attack = menu.find(c => c.label === 'Attack')!.marks!.find(m => m.kind === 'fight')!;
    const stand = menu.find(c => c.label === Engaged.stand)!.marks!.find(m => m.kind === 'fight')!;
    expect(stand.danger).toBe(attack.danger);
    expect(stand.said).toContain('They are more than you can take.');
    expect(stand.ask).toBe(true);
    // And what it does, which nothing had said (careful-reader-v3-16, P78; OR-13464).
    expect(menu.find(c => c.label === Engaged.stand)!.note).toBe('You wait for the grey shapes to come at you');
    // And whose fight it is, so that another band's coming is not read as this one's odds changed (OR-11681).
    expect(t.screen.camp.find(a => a.label === Engaged.stand)?.reckoned?.band).toBe('t__day');
  });
  it('by day, those seen only after dark neither warn nor fall on the company', async () => {
    const t = await start();
    await t.perform('go(t__path,t__dome)');
    expect(holds(t, 'sees', 'party', 't__lights')).toBe(false);
    expect(holds(t, 'sees', 'party', 't__day')).toBe(true);
    expect(holds(t, 'warned', 't__lights', 'party')).toBe(false);
    expect(t.screen.warned?.also ?? []).toEqual([]);
    await t.perform('go(t__path,t__yard)');
    await t.perform('go(t__lane,t__graves)');
    expect(holds(t, 'assails', 't__dead', 'party')).toBe(false);
    expect(t.campaign.history.at(-1)!.combat).toEqual([]);
  });
  it('fallen standing, the death page names the stand, not a wait', async () => {
    const t = await start();
    await t.perform('go(t__path,t__dome)');
    for (let i = 0; i < 6 && t.campaign.running; i++) { await t.perform('wait'); }
    // An entry of the record is never written (OR-10373): its rule's name changed on a copy put in its place.
    const log = t.campaign.history, at = log.findIndex(e => e.prelude?.perceptions?.some(p => p.warningSpent));
    log[at] = structuredClone(log[at]!);
    const warning = log[at].prelude!.perceptions!.find(p => p.warningSpent);
    expect(warning?.warningSpent).toBe('t__day');
    warning!.id = 'a_different_rule@other,bindings';
    const lines = Obituary.ending(t.campaign).lines;
    expect(lines).toContain('It began when you stood your ground against the grey shapes.');
    expect(lines.join(' ')).not.toMatch(/wait a while|set upon/);
  });
});
