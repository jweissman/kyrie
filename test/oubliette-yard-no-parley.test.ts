import { describe, expect, it } from 'bun:test';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';

// The yard is no place to talk Morrow round (the owner's playtest, 12 December, night, OR-8376): the band's generic
// parleys (inhabitants.kyr: ask them to let you by, warn them off, say you are after the same thing) had been offered
// there, and one that succeeded made Morrow tolerate the company while the ford road stayed shut "while Morrow holds
// the yard", with nothing to do: "when Captain Morrow lets you go no new path seems to open". The opening says the
// band already spoken to (spokenTo, opening.kyr), so no parley is offered; the yard is fought for, or left by the
// wheel-slot, and either way goes on. Played as the gold leads, from the pit to the yard, in a drawn world.
const parley = /^(talk_round|face_down|pass_off)\(/;
const rows = (s: { offer?: { primary?: Row[]; rest?: Row[] } }) => [...s.offer?.primary ?? [], ...s.offer?.rest ?? []];
interface Row { id: string; label: string; does?: string }

describe('the oubliette\'s yard', () => {
  it('offers Morrow no generic parley, and goes on by the fight or the wheel-slot', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', '7', '--as', 'human/fighter/Odo',
      '--opening', 'oubliette']));
    const runner = new Runner(journey.session);
    let said = await runner.ask('{"look":true}'), yard: Row[] | undefined;
    for (let n = 0; n < 30 && journey.session.campaign.running && !yard; n++) {
      if (said.at === 'region__s1_oubliette_yard' && said.moment !== 'fight') { yard = rows(said); break; }
      const id = said.led?.[0] ?? rows(said)[0]?.id;
      if (!id) { break; }
      said = await runner.ask(JSON.stringify({ act: id }));
      while (said.moment === 'fight') { said = await runner.ask('{"act":"fight:through"}'); }
    }
    expect(yard).toBeDefined();
    expect(yard!.filter(r => parley.test(r.does ?? r.id)).map(r => r.label)).toEqual([]);
    expect(yard!.some(r => /Morrow/.test(r.label))).toBe(true);
  }, 120_000);
});
