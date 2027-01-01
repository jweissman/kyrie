import { beforeAll, describe, expect, it } from 'bun:test';
import { RunnerOffer } from '../src/cli/runner-offer';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { BeforeRooms } from './support/before-rooms';
import { AsMeant } from './support/as-meant';
import { ColdFour } from './support/cold-four';
import { GeneratedWorld } from './support/generated';

// The fourth cold play of the golden route (mission-22/cold/cold-4-report.md), its one change held where it was met:
// every scene says, in its own prose and the first time it is seen, what is there and what is happening (CL-42), and
// the king answers his crown being lifted (CL-44). The play is replayed by its own lines, as the cold player meant them
// (AsMeant: the agent asked about the king-barrow by turning to him, since the hand on the green is led first).
// Where the world now asks more of the play than it did, the acts it asks are played after the line, as the cold
// player would have played them (test/support/cold-four.ts: the footpads the road to Holyking now stops for after line
// 27, and the ghouls' fight pressed on after line 54), as test/golden-told plays them.
// Played as far as the foot of the barrow's first stair, and searched there: past it the rooms are no longer those the
// play met (what each holds is the world's own draw, OR-11175).
const played = ColdFour.played(46);
describe('the golden route, after the fourth cold play', () => {
  const told: Said[] = [], byLine: (Said | undefined)[] = [];
  let first: Said;
  let runner: Runner;
  // Each turn said, up to the stair's foot searched, and the lines each said (the play's own first,
  // which the acts after line 27 do not move).
  beforeAll(async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    runner = new Runner(BeforeRooms.set(journey.session));
    first = runner.said();
    for (const line of played) {
      const s = await AsMeant.ask(runner, line);
      byLine.push('error' in s ? undefined : s);
      if (!('error' in s)) { told.push(s); }
    }
  }, 240000);
  const at = (place: string, moment: Said['moment'] = 'arrive') => told.find(s => s.at === place && s.moment === moment);
  const text = (s: Said | undefined) => s?.scene.lines.join('\n') ?? '';
  // Defect 1: the arrival had not said Bran was taken nor that Owain is your cousin, until a look or a follow.
  it('opens on why the company is on the landing, before the place', () => {
    const said = first.scene.lines, place = said.findIndex(l => l.startsWith('the landing at Porthalen'));
    expect(said.slice(0, place).join(' ')).toMatch(/They counted the cattle, and they took Bran\..*Your cousin Owain is at your elbow/);
    expect(said.slice(place).join(' ')).not.toContain('They took Bran');
    expect(said.some(l => l.startsWith('An aim: '))).toBe(true);
  });
  // The lead's ruling of 25 November: the road to Holyking stops where the footpads stand in it, and is gone on after.
  it('stops the journey where a threat blocks the road, and goes on to Holyking after it', () => {
    expect(text(at('region__t173'))).toContain('Two men with cudgels step out of the hedge ahead and stand in the road');
    expect(at('region__w8')).toBeDefined();
  });
  // Defect 13: a room's things had been in its acts alone. What the first rows are about is named first, by the name
  // they give it ("You see the portal stone's counterweight, the whispering wall and a dark vessel": OR-12528).
  it('says what lies in a room the first time it is come to', () => {
    for (const room of ['chamber', 'back_stone']) {
      expect(text(at(`region__w8_barrow_${room}`))).toMatch(/You see (an? |the |scattered |coins )[^.]+ and an? [^.]+\./);
    }
  });
  // Defect 17: a fight had opened on a line of hit points, and an ossuary on "The snakes are here."
  it('opens a fight on what came at the company, and says what the snakes are', () => {
    // The first fight now the footpads' in the road (line 27's stop), then the barrow's first. It opens on the asking
    // that failed and what came of it, the onslaught said once, within it (OR-2965: a line said within another is
    // said once, in the other; it had been said alone and again at the end of the asking's result).
    const fights = told.filter(s => s.moment === 'fight'), barrow = told.findIndex(s => s.at === 'region__w8');
    const opened = /^You talk it over with two footpads, and get nowhere.*Two footpads come at you\.$/;
    // Its roll said first, as a word said is (OR-10120: a try failed into a fight had opened on no roll).
    expect(fights[0]?.scene.lines.slice(0, 2)).toEqual([expect.stringMatching(/^You fail the persuasion check \(/),
      expect.stringMatching(opened)]);
    expect(fights[0]?.scene.lines.filter(l => l.includes('Two footpads come at you.'))).toHaveLength(1);
    // The barrow's first, whoever holds its first gate by the world's draw (OR-11176), one or more, said as they come;
    // and what is in a room said by what it is, as the ossuary's snakes were.
    expect(told.slice(barrow).find(s => s.moment === 'fight')?.scene.lines[0]).toMatch(/^The [a-z ]+ comes? at you\.$/);
    expect(text(at('region__w8_barrow_chamber'))).toMatch(/The [a-z ]+ are here, each (an?|as) /);
  });
  // Defect 19: the torch had gone out in the fight with no word, and the dark come on after it. (A torch's own last
  // words, and the dark that comes on, are test/torch-out's. Here it gives out as the stair's foot is searched.)
  it('says a light went out, in the telling of the act it went out in', () => {
    const after = told.find(s => s.at === 'region__w8_halls_stair_foot' && s.moment === 'outcome'
      && text(s).startsWith('Your light gives out'));
    expect(text(after)).toMatch(/Your (torch|candle) (gutters out|burns down to nothing)\./);
  });
  // CL-44, defects 22–24: no label before the king's own paragraph; his crown lifted, he comes; and the way out of
  // the barrow is one act, not seven.
  it('has the king come for his crown, and the barrow left in one act', async () => {
    // The way out a row of the engine's offer, the last of the four inside (OR-188), done in one act.
    const foot = at('region__w8_halls_stair_foot')?.offer;
    expect([...foot?.primary ?? [], ...foot?.rest ?? []].find(o => o.label === 'Out to Holyking')?.id)
      .toBe('travel:region__w8');
    // The king met by a company come straight to him: nothing of the way down is his.
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const met = new Runner(journey.session);
    const act = async (id: string) => await met.ask(JSON.stringify({ act: id })) as Said;
    GeneratedWorld.put(met.session, 'w8_grave_antechamber');
    await act('light_item(region__party_1__torch)');
    const hall = text(await act('go(region__w8_grave_antechamber__w8_grave_heart,region__w8_grave_heart)'));
    expect(hall).not.toContain('is here: a mummy');
    expect(hall).toContain('A dead body bound in brown linen');
    const taken = await act('take_item(region__w8_heart,region__member_party_1)');
    expect(text(taken)).toStartWith(
      'You take the crown of the first king. The crown comes up off the king’s head, and his dry hands close on the air '
      + 'where it was. Then he is off the bier and coming for you.');
  }, 60000);
  // CL-47: the follow's look had said Owain's whole answer again, and the dog's greeting, after the act that said them;
  // and a companion's bark after a kill had been said word for word in two fights (T49, T74).
  it('says nothing twice: not the act\'s telling again on a look, nor a bark again in a later fight', () => {
    const owain = /Thirty-six,. says Owain/;
    expect(told[0]!.scene.lines.some(l => owain.test(l))).toBe(true);
    expect(told[1]!.scene.lines.some(l => owain.test(l) || l.startsWith('Patch barks'))).toBe(false);
    expect(told.filter(s => text(s).includes('over it a moment, breathing hard')).length).toBeLessThanOrEqual(1);
  });
  // CL-45: asking Owain on the landing had made aims of the salt-pans and the sea-gate from signs never said; CL-49:
  // the reeve's own topics had stood in the rest while she was spoken to (the 14th line greets her, the 15th tells her
  // of Mardle).
  it('says the signs an act on the landing learns from, and leads by whom the company is speaking with', () => {
    // Not over what Owain is saying (OR-149: a conversation is talking to someone), but with the next thing done on
    // the landing once he has said it.
    expect(text(byLine[0])).not.toContain('looking up the river for the fuel boat');
    const owain = `${text(byLine[1])} ${text(byLine[2])}`;
    // Re-pinned on purpose: OR-8722's rename in the library's Common (Reedbridge is Brookfield).
    expect(owain).toContain('looking up the river for the fuel boat from Brookfield, two days late');
    expect(owain).toContain('the reeve’s seal at its foot');
    // Said, and leads, not aims (HP-01): the sea-gate is held once the reeve is asked of it, not from her notice seen.
    expect(byLine[0]!.aims?.map(a => a.text).join(' ')).not.toContain('sea-gate at Gatesend');
    expect(byLine[0]!.aims?.map(a => a.text).join(' ')).not.toContain('fuel boat');
    const led = (s: Said | undefined) => s!.offer.primary.map(o => RunnerOffer.act(o));
    // First after the company's own story's (the drove's aftermath, Owain's word led as kin, and the way to the pens
    // for the sale Bran waits on, its aim since OR-179: the green's signs leads, not aims, HP-01), and before anything
    // else of the green but one who would come along (Promotion's tiers: the hand on the green, MT-15).
    const spoken = (s: Said | undefined) => s!.offer.primary
      .filter(o => !`${o.id} ${RunnerOffer.act(o)}`.includes('drove__') && !o.aspects.includes('companionship'))
      .map(o => RunnerOffer.act(o));
    expect(spoken(byLine[13])[0]).toMatch(/^gate__reeve_/);
    expect(spoken(byLine[14])[0]).toMatch(/^gate__reeve_/);
    // And Gwil Pryce, greeted with nothing to say to him, says what his boats are for.
    expect(led(byLine[16])).toContain('gate__wright_boats');
  });
  // CL-45's (4), the lead's ruling: the factor's question had been led on the landing before he was named; someone not
  // met is led as talking to them, the question after it; Bran, whom the aim names, is asked by name.
  it('leads someone not yet met as talking to them, the question after it', () => {
    const labels = (s: Said | undefined) => s!.offer.primary.map(o => o.label);
    const all = (s: Said | undefined) => [...s!.offer.primary, ...s!.offer.rest, ...s!.offer.lenses?.people ?? []]
      .map(o => o.label);
    // Led on the landing: the one on the green who would come along, before the agent's question (one who would come
    // along leads first: Promotion's tiers; MT-15), asked as the agent's had been. On the drove's green it is the
    // drover's lad, drawn for the drover's life (undertown.kyrt's hand: the difference census's first proposal), and
    // someone, named for the town (OR-304: RegionUndertown.hand).
    expect(labels(byLine[0]).join('|')).toMatch(/(^|\|)[A-Z][a-z]+ [A-Z][a-z]+: where his drove went/);
    expect(labels(byLine[0]).join(' ')).not.toMatch(/^Ask the drover|Ask the Guldríce agent/);
    // The company's head is called by its kingdom, not "the factor", beside Aster of the Exchange (CL-49's 12): among
    // the people on the green once the company has heard of the barrow he wants (OR-1680: with nothing heard he has
    // nothing to be asked, and no row; the innkeeper's word, at line 20, is the play's grounds).
    const green = told.filter(t => t.at === 'region__s1_green' && t.offer);
    expect(green.some(t => all(t).includes('Talk to the Guldríce agent'))).toBe(true);
    expect(green.map(t => all(t).join(' ')).join(' ')).not.toContain('the factor');
    expect(labels(at('drove__customs'))).toContain('Ask Bran what happened');
  });
  // CL-48's 21: a room marked heard, and what is heard from it held for a look; it is said on coming.
  it('says what is heard along a way marked heard, on coming to it', () => {
    const chamber = at('region__w8_barrow_chamber')!;
    expect([...chamber.offer.primary, ...chamber.offer.rest].some(o => o.marks.includes('heard'))).toBe(true);
    // Whichever sound it is, by who is in there (DeepSounds: the world's own draw, OR-11175).
    expect(text(at('region__w8_halls_stair_foot'))).toMatch(/(Something is moving in|Feet drag in|Cold air comes out of|From) the hall of the bones/);
  });
});
