import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import { PlayerView } from '../../src/presentation/player-view';
import { GroundRules } from '../../src/presentation/ground-rules';
import { Succession } from '../../src/presentation/succession';
import { AimMet } from '../../src/presentation/aim-met';
import { SheetMenu } from '../../src/frame/sheet-menu';
import { RowDepth } from '../../src/frame/row-depth';
import { SceneTold } from '../../src/frame/scene-told';
import { Tiny } from '../support/tiny';

// What becomes of an aim is told and kept, and an aim nobody took up is never called the company's own. A prince's seat
// was won on the first stair below their town and nobody said so; the page went on with a wolf they had promised to see
// to and never set out after, as "Your aim"; and a shrine-keeper's question, answered, was on no page after
// (careful-reader-v3-15, P99 to P128; OR-13015, OR-13016).
const two = `
  Place gate "the gate" is settlement.
  Place leads "the leads" is room within gate outdoors.
  Place den "the den" is room within gate outdoors.
  Passage steps "the steps" is path between leads and den.
  Company party "You" of 1 at leads.
  Relation lit(place). Relation posted(place). Relation killed().
  Initially Assert posted(gate).
  Action light "Light the beacon" at leads { Requires not lit(leads). Time 1.
    On success { Assert lit(leads). } Result "It burns.". }
  Action dismiss "Send the watch home" at leads { Requires posted(gate). Time 1.
    On success { Retract posted(gate). } Result "They go down singing.". }
  Objective signal when posted(gate) until lit(leads) toward leads "Light the beacon for the watch.".
  Objective wolf when not killed() until killed() toward den "Kill the wolf of the den.".
  Goal false.`;
const stair = `
  Place leads "the leads" is room outdoors.
  Place den "the den" is room underground.
  Place hall "the hall" is room underground.
  Passage steps "the steps" is path between leads and den.
  Passage arch "the arch" is path between den and hall.
  Company party "You" of 1 at leads.
  Relation killed(). Relation counted(). Relation swept().
  Objective deed when not been(party, den) until been(party, den) toward den "Do a deed under the town.".
  Objective wolf when not killed() until killed() toward leads "Kill the wolf of the leads.".
  Objective pillars when not counted() until counted() toward den "Count the pillars of the den.".
  Objective dust when not swept() until swept() toward hall "Sweep the hall.".
  Goal false.`;
const after = async (act: string, kyr = two) => {
  const t = await Tiny.start(kyr, { horizon: ['services', 'needs', 'probing'], follow: 'signal' });
  return t.perform(PlayerView.choices(t.campaign).find(c => c.choice.name === act)!.choice.id);
};
// The page of what the company means to do, of its first member's sheet.
const meant = (t: Tiny) =>
  SheetMenu.character(t.screen, [], { member: t.screen.party[0]!.id, page: SheetMenu.aims })?.ended;

describe('an aim ended', () => {
  it('is kept, met or past, on the page of what the company means to do', async () => {
    expect((await after('Light the beacon')).screen.ended)
      .toEqual([{ id: 't__signal', how: 'met', text: 'Light the beacon for the watch.' }]);
    const past = await after('Send the watch home');
    expect(past.screen.ended).toEqual([{ id: 't__signal', how: 'past', text: 'Light the beacon for the watch.' }]);
    expect(meant(past)).toEqual(['Past doing: Light the beacon for the watch.']);
  });
  it('is said to be over where nothing on the record has it met or lapsed, and the story goes on', () => {
    const seat = { id: 'seat', text: 'Do a deed below.' }, wolf = { id: 'wolf', text: 'Kill the wolf.' };
    const said = (now: object) => AimMet.lines(AimMet.of({ followed: 'seat', objectives: [seat, wolf] } as never,
      now as never, () => [])).map(l => l.text);
    expect(said({ objectives: [wolf] })).toEqual(['Your aim is over: do a deed below.']);
    expect(said({ objectives: [wolf], running: false })).toEqual([]);
    expect(said({ objectives: [seat, wolf] })).toEqual([]);
  });
});
describe('an aim held and not followed', () => {
  it('is said as one held, after the aim that ended', async () => {
    const t = await after('Light the beacon');
    expect([t.glance.next?.aim, t.glance.aim]).toEqual(['t__wolf', undefined]);
    expect(SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: [] }).flatMap(p => p.kind === 'next' ? [p.text] : []))
      .toEqual(['An aim you hold: Kill the wolf of the den.']);
  });
  it('gives way to one the act itself put forward, told in its notes', async () => {
    const t = await after('Light the beacon');
    const pull = (offered?: string[]) => Succession.of(t.campaign, t.screen,
      { feedback: { closed: 't__signal', ...offered ? { offered } : {} }, event: { action: '' } } as never)?.aim;
    expect([pull(), pull(['Count the ships that answer.'])]).toEqual(['t__wolf', undefined]);
    // Nor is the one set aside said so, which the page says waits (OR-13688).
    const aside = Object.create(t.campaign, { setAside: { value: ['t__wolf'] } }) as typeof t.campaign;
    expect(Succession.of(aside, t.screen, { feedback: { closed: 't__signal' }, event: { action: '' } } as never)).toBeUndefined();
  });
  // The candle's foot had read "Your aim: Kill the hollow's wolf", under the very town, of a wolf in the woods.
  it('is the ground of a row that serves it, as one held, the one about this place first', async () => {
    const t = await Tiny.start(stair, { horizon: ['services', 'needs', 'probing', 'belongings'], follow: 'deed', unread: true });
    await t.perform('go(t__steps,t__den)');
    const ground = (mine: object) => GroundRules.of({ ...GroundRules.at(t.campaign, t.screen), screen: { ...t.screen,
      aims: t.screen.aims!.map(a => ({ ...a, own: undefined, ...mine })) } as never }, { why: 'dark' } as never, 'undertaking')!;
    const foot = (mine = {}) => RowDepth.why([{ witnesses: [{ aspects: ['undertaking'], grounds: [ground(mine)] }] }] as never);
    expect(foot().map(w => [w.means, w.said])).toEqual([['an aim you hold', 'Count the pillars of the den.']]);
    expect(foot({ own: true }).map(w => w.means)).toEqual(['your aim']);
    // And a way's is the aim that names where it goes.
    expect(t.glance.grounds?.['exit:t__hall']?.map(g => g.said)).toEqual(['an aim you hold: Sweep the hall.']);
  });
});
// The seat itself, by its own module: the deed done is the aim met, on the act that does it; and the deed is something
// done below, never the first step onto the stair (OR-13017).
describe('a prince\'s seat', () => {
  const seat = readFileSync('data/standing/prince/prince.kyr', 'utf8').replace(/^Module standing "A prince" \{/, '')
    .replace(/\}\s*$/, '').replace('Entity party: group "You".', 'Company party "You" of 1 at home.')
    .replace(/^ *Rule name_known[^}]*\}$/m, '').replace('Place deep "the deep below" is room.',
      'Place ledge "the ledge" is room within under. Place deep "the deep below" is room within under.')
    .replace('Goal false.', `Passage stair "the stair" is path between home and ledge.
      Passage hall "the hall" is path between ledge and deep. Goal false.`);
  const rats = `Person rats "the dog" at ledge { Role "a dog". Species dog. Numbers 1. Level 1. Temperament territorial. }
    Initially Assert lair(rats, ledge). Goal false.`;
  const below = async (deed: string, kyr = seat) => {
    const t = await Tiny.start(kyr, { horizon: ['services', 'needs', 'probing', 'conflict', 'inhabitants', 'bonds'],
      party: [{ name: 'Hild', raceId: 'human', classId: 'warrior', level: 12 } as never], follow: 'succession' });
    const said: string[][] = [];
    for (const act of ['go(t__stair,t__ledge)', deed]) {
      await t.perform(act);
      said.push((t.leaf.exchange?.lines ?? []).map(l => l.text).filter(l => /deed|aim/.test(l)));
    }
    return said;
  };
  const met = (deed: string) => [`${deed}. The claimant will hear of it.`, 'Your aim is met.'];
  it('is not won by the first step onto the stair, and is by the way through', async () => {
    expect(await below('go(t__hall,t__deep)')).toEqual([[], met('You are through the deep below the town, and that is your deed')]);
  });
  it('is won by what is put down there', async () => {
    expect(await below('attack(t__rats)', seat.replace('Goal false.', rats)))
      .toEqual([[], met('That is your deed below the town')]);
  });
});
