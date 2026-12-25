import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { RunnerOffer } from '../src/cli/runner-offer';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { RunnerFight } from '../src/cli/runner-fight';
import { ScreenModel } from '../src/ui/screen-model';
import { Wounded } from './support/wounded';
import { FavourAsked } from './support/favour-asked';

// The third cold play of the golden route (mission-22/cold/cold-3-report.md), each finding held where it was met:
// the question the company came to ask leads where it is asked, though no aim is followed (CL-25: at Holgar's the
// four had asked him about the old kingdom, the rats in the rest).
const said = (x: Said | { error: string }): Said => { if ('error' in x) { throw new Error(x.error); } return x; };
describe('the drove road, after the third cold play', () => {
  it('weighs at the salt-house the rats the notice sent the company to ask about', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const r = new Runner(journey.session);
    said(await r.ask(JSON.stringify({ act: 'region__s1_u_notice_read(party,region__s1_green)' })));
    // The salt-house off the market street, its quarter (ways follow topology, OR-8098).
    said(await r.ask(JSON.stringify({ act: 'go(region__s1_q_market_path,region__s1_q_market_way)' })));
    said(await r.ask(JSON.stringify({ act: 'go(region__s1_shop_door,region__s1_shop)' })));
    // The notice's jobs are leads, not aims (HP-01): the question it sent the company to ask weighs in the talk with
    // the one it names, for the aim asking it gives (TalkWeight.sought), and is offered there; no longer among the
    // four, which lead with aims held.
    expect(ScreenModel.build(journey.campaign).weighty).toContain('region__s1_u_rats_job_ask');
    const s = said(await r.ask(JSON.stringify({ act: 'talk:region__s1_merchant' })));
    expect([...s.offer.primary, ...s.offer.rest].map(o => o.label)).toContain('Holgar: the rats in the corn-store');
  }, 180000);
  // CL-25: at the customs-house, with Bran's line to read and Mardle to talk to, no way the company has not taken is
  // led with for being untaken: "To the taproom of the Stone Horn" had led from the third turn on for no reason.
  it('leads at the customs-house with the drove, not the taproom', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const r = new Runner(journey.session);
    // CL-26: the first turn says who the one who plays is, as the page's card does (Toughness hers: OR-11016).
    expect(r.said().you).toBe('Wenna, human warrior, 15 of 15');
    let s: Said | undefined;
    for (const act of ['drove__owain_count_t', 'go(drove__customs_door,drove__customs)', 'drove__bran_count_t',
      'drove__clerk_count_t']) { s = said(await r.ask(JSON.stringify({ act }))); }
    const primary = s!.offer.primary.map(o => RunnerOffer.act(o));
    expect(primary).toContain('drove__read_book(party,drove__customs)');
    // Asking Owain took up the aim and followed it on to the Black Rhyne behind the pens (one row, one act: OR-466), so
    // the way back to the pens is the aim's; nothing else is led with for being untaken.
    expect(primary.filter(id => id.startsWith('travel:') && id !== 'travel:drove__pens')).toEqual([]);
  }, 180000);
});

// And the first reference-loop cold round (RL1: Hawise, a human warrior, three expeditions on s0), its moves replayed
// (test/fixtures/cold/rl1-lines.txt: the player's lines, each sale they made by pressing Levan's talk written as the
// sale it did), each defect held where it was met (OR-7530 to OR-7535); kept here among the cold plays' replays, so
// that no new spec file starts a whole world (ratchets.json).
const lines = readFileSync(new URL('./fixtures/cold/rl1-lines.txt', import.meta.url), 'utf8').split('\n').filter(Boolean);
const rlRows = (s: Said) => [...s.offer.primary, ...s.offer.rest];
describe('the first reference-loop cold round', () => {
  it('keeps its peace, its talk and its words honest along the replay', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Hawise']));
    // The restless dead of the stair-foot worn down before they are drawn out: on the SRD's blows (OR-11018) she
    // falls to them at line 80, and the lines after are of her on her feet.
    Wounded.at(journey.session.campaign, 'region__s1_ud_halls_stair_foot_dwellers', 4);
    const r = new Runner(journey.session);
    const at = new Map<number, Said>();
    // Its fights fought to their ends, however many turns they take now (OR-10497): a line of a fight already over is
    // passed over, and one that waits on a fight, pressed once it is.
    let fighting = false;
    const ask = async (line: string) => {
      const s = await r.ask(line);
      fighting = 'error' in s ? fighting : s.moment === 'fight';
      return s;
    };
    for (const [n, line] of lines.entries()) {
      const blow = line.includes('"fight:');
      if (blow && !fighting) { continue; }
      for (let i = 0; i < 40 && fighting && !blow; i++) { await ask(JSON.stringify({ act: RunnerFight.through })); }
      // Re-pinned 24 December (OR-11102): what was asked of the innkeeper at home is written as what it did, not as his
      // talk pressed for whatever it led. The captain, lied to, lets the company by, so the aim past her is taken up
      // again at home, and the talk leads other words. He is told of the first job before it is claimed.
      if (n + 1 === 123) { await ask(JSON.stringify({ act: 'region__s1_job1_earned' })); }
      let s = await ask(line);
      // Finnan may have one thing more to say than he had of her (what is said of the Lull, OR-8125): heard out, her
      // press of his talk for the next job is made again.
      if (n + 1 === 124 && !('error' in s) && !rlRows(s).some(o => /^Claim /.test(o.label))) { s = await ask(line); }
      if (!('error' in s)) { at.set(n + 1, s); }
      // Re-pinned 28 December (OR-10660): the captain, drawn out of his recess on the first visit and lied to, had
      // stood in the chamber ever after; he has gone home overnight, and is drawn out again as he was then (line 65).
      if (n + 1 === 251) { at.set(251, said(await ask(lines[64]!))); }
      // Whoever goes with her asks a favour of her as they stop (OR-11135), and is answered there, as she would.
      const asked = 'error' in s ? undefined : FavourAsked.answer(rlRows(s));
      if (asked) { await ask(JSON.stringify({ act: asked.id })); }
    }
    const turn = (n: number) => at.get(n)!;
    // OR-7532: the bounty claimed at the board is the standing bounty on bands put down, said so, beside the job just
    // taken (the tally-stick, not yet found), which it had read as.
    expect(rlRows(turn(124)).map(o => o.label)).toContain('Claim from Finnan the bounty on the bands you put down');
    // OR-7530: at Levan's, his talk is a talk; what the company would sell is inside it, never done by talking.
    const levan = rlRows(turn(125)).find(o => o.id === 'region__s1_merchant#talk')!;
    expect([levan.label, levan.does ?? '']).toEqual(['Talk to Levan', expect.not.stringMatching(/^sell_/)]);
    // OR-7534: weary in town, the shrine's pallet is led with, and taken it ends the weariness. Led as itself, its
    // price said, never as a talk titled by it (OR-9890: a talk opened pays nothing).
    const shrine = turn(235);
    expect(shrine.offer.primary.map(o => o.label)).toContain(
      "Take a pallet by the shrine's fire, and a bowl of what is in the pot from Samwise · 1 coin");
    // OR-7535: the way through the barrow, shut, says why (the known-way pin). Here it had been shut by the captain
    // alone; he is at home again off it, and it is open.
    expect(turn(246).scene.lines.join(' ')).not.toContain('dwellers on it now will not let you by');
    // OR-7531: the captain lied to at T51 falls on the company a day later, and the break is told with its cause.
    expect(turn(251).scene.lines.join(' ')).toContain("since you told the robbers' captain you were after the same thing");
    // OR-7533: the chest's bosses say before a press what a wrong order does, and a wrong press what it cost; a gift of
    // wisdom ending reads as that, not as a penalty.
    const told = [...at.values()].flatMap(x => x.scene.lines).join(' ');
    expect([told.includes('Pressed out of their order, they would all spring back'),
      told.includes('Nothing else comes of it: the order begins again'), told.includes('wisdom fades'),
      told.includes('The wisdom that came to you wears off')]).toEqual([true, true, false, true]);
  }, 240000);
});
