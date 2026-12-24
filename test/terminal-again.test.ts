import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PlayTool } from '../src/cli/play-tool';
import { Runner } from '../src/cli/runner';
import { Terminal } from '../src/cli/terminal';
import type { Asking } from '../src/cli/terminal-input';
import { BeforeRooms } from './support/before-rooms';
import type { CreatureStore } from '../src/creature-store';

// After a death the terminal had printed the ending, "Begun again, the country is as it was…", and left (cold play 6,
// CL-53): it offers now what the page and the runner do, to begin again in the same country from its first day, and
// begun, the play goes on there. The sixth cold play's lines to the sealed vault, then its keeper fought at the
// terminal, come to it at death's door: Wenna dies of it.
const lines = readFileSync('doc/architecture/mission-22/cold/cold-6-lines.txt', 'utf8').split('\n').filter(Boolean);
describe('the terminal, after a death', () => {
  it('offers to begin again in this country, and begins again from its first day', async () => {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', 'iscoed', '--as', 'human/warrior/Wenna']));
    const runner = new Runner(BeforeRooms.set(journey.session)), at = runner.said().at, attack = '{"act":"attack(region__s1_u_keeper)"}';
    for (const line of lines.slice(0, lines.indexOf(attack))) { await runner.ask(line); }
    // Come to the keeper already at death's door, and only waiting, so that the fight is a death whatever its
    // dice (on the dice keyed by who draws them, OR-6302, her first sweep had felled the keeper).
    const store = (journey.session.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...journey.session.campaign.state.partyIds]);
    try {
      lease.creatures.forEach(c => { c.state.hp = 1; }); lease.commit(lease.creatures);
    } finally { lease.release(); }
    const answers = ['attack(region__s1_u_keeper)'], said: string[] = [], asked: string[] = [];
    let ended = false;
    const input: Asking = { close() { /* nothing held */ }, async ask(prompt: string) {
      asked.push(prompt);
      // In the fight she only waits: a death whatever its dice (her guard had been the answer here, till it turned a
      // heavy blow whole, HeavyBlow: she lived by it, and beat the keeper). Asked for ever, she leaves, and this fails.
      if (!prompt.startsWith('>')) { return asked.length > 60 ? 'q' : 'Wait'; }
      if (said.some(l => l.includes('The story has ended.')) && !ended) { ended = true; return '1'; }
      return answers.shift() ?? 'q';
    } };
    const log = console.log, table = console.table;
    console.log = (...a: unknown[]) => { said.push(a.join(' ')); }; console.table = () => undefined;
    try { await Terminal.play(BeforeRooms.set(journey.session), { input }); }
    finally { console.log = log; console.table = table; }
    const end = said.findIndex(l => l.includes('The story has ended.'));
    expect(end).toBeGreaterThan(0);
    expect(said.slice(end).join('\n')).toContain('1. Begin again in this country');
    // Begun again, the landing at the first light, and the terminal asks for the next choice there.
    const after = said.slice(end + 1).join('\n');
    expect(after).toContain('Down the drove road');
    expect(at).toBe('region__s1_green');
    expect(asked.filter(p => p.startsWith('>')).length).toBeGreaterThan(2);
  }, 240000);
});
