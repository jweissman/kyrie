import { AsMeant } from './support/as-meant';
import { describe, expect, it } from 'bun:test';
import { Runner, type Said } from '../src/cli/runner';
import { ModuleWriter, type Change } from 'kyr-lang';
import type { CreatureStore } from '../src/creature-store';
import { RunnerFind } from './support/runner-find';
import { Kept } from './support/kept';

// The held drove answers what was done (the defect-centres review's Centre 2;
// doc/history/design/drove-response-audit.md (archived: docs-archive-2026-12-28)), through the runner as a player plays
// it: the four found, Owain told, the
// count settled with Mardle, Bran out and saying how, the landing remembering on the way back. Each answer once, where
// it belongs; and who knew what the company did is answerable from the transcript alone.
class Drove {
  static async start() {
    const journey = await Kept.asked(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']);
    return new Runner(journey.session);
  }
  // As a player meets it: the started game, its runner, and its roll forced where a check decides the path.
  static async begin() {
    const journey = await Kept.asked(['--earned', '--world', 'iscoed', '--as', 'human/warrior/Wenna']);
    return { journey, r: new Runner(journey.session) };
  }
  static text(s: Said): string { return s.scene.lines.join(' ').replace(/[‘’]/g, "'"); }
  static async take(r: Runner, label: RegExp): Promise<string> {
    return Drove.text(await RunnerFind.act(r, r.said(), label));
  }
  // Twelve crowns in the purse, as a company that had earned them would have.
  // The coin a company carries is its members' (the world's quantity is read from them), so the purse is theirs.
  static purse(r: Runner) {
    const c = r.session.campaign as unknown as { creatures: CreatureStore; state: { partyIds: string[] };
      world: { apply(c: Change[]): unknown }; commit(w: unknown): void };
    const lease = c.creatures.acquire(c.state.partyIds);
    try { lease.creatures[0]!.state.gold += 14; lease.commit(lease.creatures); } finally { lease.release(); }
    c.commit(c.world.apply([{ kind: 'set', call: ModuleWriter.call('quantity', 'party', 'gold'),
      value: ModuleWriter.number(20) }]));
  }
  // Out of the customs-house and back onto the landing, where Owain tells it.
  static async back(r: Runner): Promise<string> { return Drove.take(r, /^To the landing at Porthalen/); }
  // The four found and shown to Mardle at his counter: Bran out, the quiet way.
  static async quiet(r: Runner) {
    for (const act of ['drove__owain_count_t', 'go(drove__pens_gate,drove__pens)', 'go(drove__rhyne_bank,drove__rhyne)',
      'search(drove__rhyne)', 'travel:drove__customs', 'drove__show_drowned(party,drove__customs)']) {
      await Drove.act(r, act);
    }
  }
  static once(all: string, line: string) { expect(all.split(line).length - 1).toBe(1); }
  static async act(r: Runner, act: string): Promise<string> {
    const s = await AsMeant.ask(r, JSON.stringify({ act })) as Said | { error: string };
    if ('error' in s) { throw new Error(`${act}: ${s.error}`); }
    return s.scene.lines.join(' ').replace(/[‘’]/g, "'");
  }
}
describe('the held drove, answering', () => {
  it('has Owain told, Bran say how he came out, and the landing remember, each once', async () => {
    const r = await Drove.start(), told: string[] = [];
    for (const act of ['drove__owain_count_t', 'go(drove__pens_gate,drove__pens)', 'go(drove__rhyne_bank,drove__rhyne)',
      'search(drove__rhyne)', 'go(drove__rhyne_bank,drove__pens)']) { told.push(await Drove.act(r, act)); }
    // Owain, told where he minds the drove: his face, and the first thanks.
    const owain = await Drove.act(r, 'drove__owain_found');
    expect(owain).toContain("'All four,' he says. Then, not looking at you: 'Thanks. I couldn't go in there.'");
    told.push(owain);
    told.push(await Drove.act(r, 'travel:drove__customs'));
    // Bran out by the four found: he says so, before his thanks and the pass.
    const out = await Drove.act(r, 'drove__show_drowned(party,drove__customs)');
    expect(out).toContain("'You found them in the Rhyne,' says Bran. 'Nobody else looked.'");
    expect(out.indexOf('Nobody else looked')).toBeLessThan(out.indexOf('Say Bran ap Ifor sent you'));
    expect(out).not.toMatch(/Twelve crowns of yours|read his ink/);
    told.push(out);
    // The landing, coming back: Owain telling it to drovers off a boat.
    const back = await Drove.act(r, 'go(drove__customs_door,region__s1_green)');
    expect(back).toContain('Owain is telling two drovers off the Wrackham boat about the Rhyne, and stops when he sees you: '
      + "'That's who.'");
    told.push(back);
    // Once each: not again on going out and coming back.
    await Drove.act(r, 'go(drove__pens_gate,drove__pens)');
    told.push(await Drove.act(r, 'go(drove__pens_gate,region__s1_green)'));
    const all = told.join(' ');
    for (const line of ["I couldn't go in there", 'Nobody else looked', "'That's who.'"]) {
      expect(all.split(line).length - 1).toBe(1);
    }
    // Who knew: Owain (told), Bran (said it), the drovers on the landing (Owain told them), from the words alone.
    expect([/Owain.s face goes still/, /You found them in the Rhyne/, /telling two drovers/].every(re => re.test(all)))
      .toBe(true);
  }, 180000);
  it('has Bran say the ink was read, and the landing tell it, when Mardle is shown up at his counter', async () => {
    const { journey, r } = await Drove.begin(), told: string[] = [];
    told.push(await Drove.take(r, /^To the customs-house/));
    told.push(await Drove.take(r, /^Ask Mardle how many head crossed/));
    journey.roll('pass');
    told.push(await Drove.take(r, /^Look closely at the ink on Bran's line/));
    journey.roll();
    const out = await Drove.take(r, /^Tell Mardle you saw the thirty-six under the forty/);
    expect(out).toContain("'You read his ink,' says Bran, and looks back at the counter. 'Good.'");
    expect(out).not.toMatch(/Nobody else looked|Twelve crowns of yours|paid him all the same/);
    told.push(out, await Drove.back(r));
    const all = told.join(' ');
    expect(all).toContain("Owain is telling two drovers off the Wrackham boat how you read Mardle's ink: 'In front of him, too.'");
    for (const line of ["'You read his ink,'", "how you read Mardle's ink"]) { Drove.once(all, line); }
  }, 180000);
  it('has Bran remember the crowns paid, and the landing tell it', async () => {
    const { r } = await Drove.begin(), told: string[] = [];
    told.push(await Drove.take(r, /^To the customs-house/));
    Drove.purse(r);
    const out = await Drove.take(r, /pay Mardle the twelve crowns/i);
    expect(out).toContain("'Twelve crowns of yours,' says Bran. 'I won't forget it.'");
    expect(out).not.toMatch(/Nobody else looked|read his ink|paid him all the same/);
    told.push(out, await Drove.back(r));
    const all = told.join(' ');
    expect(all).toContain("Owain is telling two drovers off the Wrackham boat that you paid Mardle's twelve crowns: "
      + "'Out of your own purse.'");
    for (const line of ["'Twelve crowns of yours,'", "that you paid Mardle's twelve crowns"]) { Drove.once(all, line); }
  }, 180000);
  it('has Bran say, not kindly, that the crowns were paid by one who knew where the four lay', async () => {
    const r = await Drove.start(), told: string[] = [];
    for (const act of ['drove__owain_count_t', 'go(drove__pens_gate,drove__pens)', 'go(drove__rhyne_bank,drove__rhyne)',
      'search(drove__rhyne)']) { told.push(await Drove.act(r, act)); }
    told.push(await Drove.act(r, 'travel:drove__customs'));
    Drove.purse(r);
    const out = await Drove.take(r, /pay Mardle the twelve crowns/i);
    expect(out).toContain("'You knew where they lay,' says Bran, 'and you paid him all the same.' He does not say it kindly.");
    expect(out).not.toMatch(/Nobody else looked|Twelve crowns of yours|read his ink/);
    told.push(out, await Drove.back(r));
    const all = told.join(' ');
    expect(all).toContain("that you paid Mardle's twelve crowns");
    for (const line of ['paid him all the same', "that you paid Mardle's twelve crowns"]) { Drove.once(all, line); }
  }, 180000);
});

// The held drove's still-open answers
// (doc/history/design/drove-response-audit.md (archived: docs-archive-2026-12-28); CL-32): the reeve, after a quiet
// settlement at the counter, says what she has heard to the one who did it, until told how; the customs-man who looked
// in the Rhyne is at the pens, getting the four out, once; Bran says what Mardle's family's handcart was to him, once;
// and Owain goes on with his day on the landing, something else at each return by the clock.
describe('the held drove, answering after', () => {
  it('has the customs-man at the pens once, the reeve say what she heard until told, and Owain go on by the clock',
    async () => {
      const { r, journey } = await Drove.begin();
      await Drove.quiet(r);
      await Drove.act(r, 'go(drove__customs_door,region__s1_green)');
      const pens = await Drove.act(r, 'go(drove__pens_gate,drove__pens)');
      expect(pens).toContain('The customs-man who went out to the Rhyne is at the pens with a rope and a horse.');
      // Back on the landing in the morning: Owain at his halter, the second return.
      const second = await Drove.act(r, 'go(drove__pens_gate,region__s1_green)');
      expect(second).toContain('Owain sits on the edge of the trough, mending a halter');
      // Her talk is led with the telling now (CL-31, OR-5170: it moves her to have the book off Mardle), its row the
      // telling itself, which greets no one (PutQuestions): what she had heard is said in her greeting where her talk
      // is opened unled, until told.
      expect(await Drove.act(r, 'gate__reeve#talk')).toContain('Third drove this year');
      expect(await Drove.act(r, 'talk:gate__reeve')).not.toContain('He did not say how you knew');
      // Away at the pens until after noon, and until dusk, and back: something else each time.
      const hour = () => journey.session.campaign.world.number(ModuleWriter.call('hour', 'clock'));
      const back = async (until: number) => {
        await Drove.act(r, 'go(drove__pens_gate,drove__pens)');
        while (hour() < until) { await Drove.take(r, /^Wait an hour/); }
        return Drove.act(r, 'go(drove__pens_gate,region__s1_green)');
      };
      expect(await back(12)).toContain('Owain is asleep against the pens\' gate, his cloak');
      expect(await back(18)).toContain('Owain stands at the inn door');
      // And the customs-man not again at the pens.
      expect(await Drove.act(r, 'go(drove__pens_gate,drove__pens)')).not.toContain('with a rope and a horse');
    }, 240000);
  it('has Bran say what Mardle\'s family\'s handcart was to him, once, when the ink turned Mardle out', async () => {
    const { r, journey } = await Drove.begin();
    const c = journey.session.campaign as unknown as
      { world: { apply(c: unknown[]): unknown }; commit(w: unknown): void };
    await Drove.take(r, /^To the customs-house/);
    await Drove.take(r, /^Ask Mardle how many head crossed/);
    c.commit(c.world.apply([{ kind: 'assert', call: ModuleWriter.call('knows', 'party', 'drove__altered') }]));
    await Drove.take(r, /^Tell Mardle you saw the thirty-six under the forty/);
    expect(await Drove.act(r, 'go(drove__customs_door,region__s1_green)')).toContain('loading a handcart');
    await Drove.act(r, 'go(drove__pens_gate,drove__pens)');
    const cart = await Drove.take(r, /Ask Bran about the handcart on the quay/);
    // His turn ends at its third sentence; the last is said as he goes on (SpeechOwed, OR-2103).
    expect(cart).toContain("'I wanted him gone.'");
    expect(cart).toContain("'Not like that.'");
    const offered = [...r.said().offer.primary, ...r.said().offer.rest];
    expect(offered.some(o => /handcart/.test(o.label))).toBe(false);
  }, 240000);
});
