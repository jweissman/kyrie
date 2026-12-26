import { describe, expect, it } from 'bun:test';

// Commands piped into the terminal all at once are each played, and the end of the input leaves the game as q does:
// only the first had been played, and the next prompt threw ERR_USE_AFTER_CLOSE (round 12, B: T24-19). The household,
// by bin/kyrie itself: the yard gate, the back door, and the end of the input.
// Every terminal the cases read is set going as the file is read, all at once, and each case waits on its own (OR-8706:
// five processes one after another had been the file's five seconds).
class Piped {
  static run(input: string): Promise<{ out: string; err: string; code: number }> {
    const run = Bun.spawn(['bin/kyrie', 'campaign', 'test/fixtures/household/household.campaign.json'],
      { stdin: new TextEncoder().encode(input), stdout: 'pipe', stderr: 'pipe' });
    return Promise.all([new Response(run.stdout).text(), new Response(run.stderr).text(), run.exited])
      .then(([out, err, code]) => ({ out, err, code }));
  }
  // The kitchen's choice of the number typed: what came after its prompt.
  static after(run: Promise<{ out: string }>): Promise<string> { return run.then(r => r.out.split(/^> /m)[3] ?? ''); }
}
const runs = {
  piped: Piped.run('1\n1\n'), typed: Piped.run('Take the yard gate to the yard · 1 min\ntake the back door to the kitchen\n'),
  character: Piped.run('character\n'), one: Piped.after(Piped.run('1\n1\n1\n')), two: Piped.after(Piped.run('1\n1\n2\n')),
};
describe('the terminal, its commands piped in at once', () => {
  it('plays each, echoes it after its prompt, and leaves at the end of the input', async () => {
    const { out, err, code } = await runs.piped;
    // Each place by its name as it is come to; the day and the part of it once, as they have not changed since (TM-02).
    expect(out.match(/^the (lane|yard|kitchen)\b.*$/gm)).toEqual(['the lane · Day 1, morning', 'the yard', 'the kitchen']);
    expect(out.match(/Day 1/g)).toHaveLength(1);
    expect(out).toContain('> 1\n');
    expect(err).not.toMatch(/ERR_USE_AFTER_CLOSE|Error/);
    expect(code).toBe(0);
  }, 30000);
  // A choice typed as it is printed, minutes and all, or without them, in any case (round 12, B: T10).
  it('takes a choice typed as printed, or without its notes', async () => {
    expect((await runs.typed).out).toMatch(/^the kitchen$/m);
  }, 30000);
  // Who each of the company is, as the page draws them: an elf thief had been "level 1, Drifter" (round 12, B).
  it('says who each of the company is, people and calling, on character', async () => {
    expect((await runs.character).out).toContain('Ama — human warrior, level 1');
  }, 30000);
  // A number is the choice of that number: the numpad's 7/9/1/3 had been shortcuts for ways, and "1" did the third
  // of the kitchen's four (headless terminal, 12 November: T24-12).
  it('does the choice of the number typed', async () => {
    // The kitchen's four: Wat's question the aim waits on first, the back door second (Glance.offer). The mother's
    // letter, which teaches nothing, is no longer led as worth a look (PF-03's held topic).
    const [one, two] = await Promise.all([runs.one, runs.two]);
    expect(one).toContain('He took the cart to the fair at Brough');
    expect(two).not.toContain('He took the cart to the fair at Brough');
    expect(two).toMatch(/^the yard$/m);
  }, 30000);
});
