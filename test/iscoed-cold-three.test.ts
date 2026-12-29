import { describe, expect, it } from 'bun:test';
import { RunnerOffer } from '../src/cli/runner-offer';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Said } from '../src/cli/runner';
import { ScreenModel } from '../src/ui/screen-model';
import { Wounded } from './support/wounded';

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

// And the first reference-loop cold round (RL1: a human warrior, three expeditions on s0), each defect it met held
// where the world has it now (OR-7531 to OR-7533). It had been held by its moves replayed, two hundred and sixty of
// them; the barrow's rooms are the world's own draw since (OR-11175), and the moves came to other rooms. The rest is
// held elsewhere: a sale never led as a talk (OR-7530: test/small/promotion-obligations), the pallet led with, weary
// (OR-7534: standing-commoner's pin), and why the known way is shut (OR-7535: the known way's).
const barrow = 'region__s1_ud_barrow', foot = 'region__s1_ud_halls_stair_foot';
const hawise = async () =>
  (await PlayTool.start(PlayTool.parse(['--world', 's0', '--as', 'human/warrior/Hawise']))).journey;
describe('the first reference-loop cold round', () => {
  it('has a band lied to come at the company a night after, the lie said, and a bounty claimed as itself', async () => {
    const j = await hawise(), captain = `${barrow}_recess_dwellers`;
    j.put('party', `${barrow}_chamber`);
    Wounded.at(j.campaign, `${barrow}_chamber_dwellers`);
    await j.play('Light', 'Attack', 'To a side recess — draw out');
    j.roll('pass'); await j.play('after the same thing'); j.roll();
    // OR-7532: at the board, the standing bounty on bands put down, said so.
    j.put('party', 'region__s1_taproom');
    expect(j.choices().map(c => c.label)).toContain('Claim from Finnan the bounty on the bands you put down');
    // OR-7531: the captain falls on the company a night later, and the break is told with its cause.
    j.put('party', 'region__s1_shrine');
    // (The priest calls the company over in the first wait.)
    await j.play('Wait until dark', 'Wait until dark', 'Take a pallet by');
    j.put('party', j.campaign.world.one('at', captain)!);
    await j.play('Wait a while');
    expect(j.latest).toMatch(/since you told the robbers. captain you were after the same thing, and the lie is known/);
  }, 60000);
  // OR-7533: the chest's bosses say before a press what a wrong order does, and a wrong press what it cost.
  it('says before a press what a chest\'s order does, and after a wrong one what it cost', async () => {
    const j = await hawise();
    j.put('party', foot);
    Wounded.at(j.campaign, `${foot}_dwellers`);
    await j.play('Light');
    const chest = ScreenModel.build(j.campaign).things.find(t => t.id === `${foot}_order`)!;
    expect(JSON.stringify(chest)).toContain('Pressed out of their order, they would all spring back');
    // One boss twice is no order.
    await j.play('Press the boss carved as the hare', 'Press the boss carved as the hare');
    expect(j.latest).toContain('The order resets.');
  }, 60000);
});
