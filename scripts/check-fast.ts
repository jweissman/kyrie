// The fast check's parts at once (the inner loop, the owner, 13 December: "keep moving forward on perf and inner-loop
// work"): the haystack, both typechecks, the lint and the ultrafast specs share nothing, and run one after another
// they took 14 s (the typechecks 7.2 of it); at once, as long as the longest. Each part's output is kept and printed
// whole, in the parts' order, for a part that failed; the exit status is the first failed part's, as before.
//   bun scripts/check-fast.ts      (run by `bun run check:fast:run`, under scripts/machine/heavy.sh)
export class CheckFast {
  static readonly parts: [string, string[]][] = [
    ['haystack', ['bun', 'run', 'haystack']],
    ['typecheck', ['bunx', 'tsgo', '--noEmit', '-p', '.']],
    ['typecheck web', ['bunx', 'tsgo', '--noEmit', '-p', 'web']],
    ['lint', ['bun', 'run', 'lint:fast']],
    ['ultrafast', ['bun', 'run', 'test:ultrafast']],
  ];
  static async main(): Promise<number> {
    const began = performance.now();
    const runs = CheckFast.parts.map(([name, cmd]) => CheckFast.run(name, cmd));
    const done = await Promise.all(runs);
    for (const d of done) {
      console.log(`${d.status === 0 ? 'ok    ' : 'FAILED'} ${d.name} (${(d.ms / 1000).toFixed(1)} s)`);
      if (d.status !== 0) { console.log(d.output); }
    }
    console.log(`check:fast ${((performance.now() - began) / 1000).toFixed(1)} s`);
    return done.find(d => d.status !== 0)?.status ?? 0;
  }
  private static async run(name: string, cmd: string[]): Promise<{ name: string; status: number; output: string;
    ms: number }> {
    const began = performance.now();
    const child = Bun.spawn(cmd, { stdout: 'pipe', stderr: 'pipe', env: process.env });
    const [out, err, status] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(),
      child.exited]);
    return { name, status, output: `${out}${err}`, ms: performance.now() - began };
  }
}
process.exitCode = await CheckFast.main();
