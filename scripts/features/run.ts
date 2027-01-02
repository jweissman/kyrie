import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { FeatureCoverage } from './coverage';
import { FeatureFiles, type FeatureFile, type Scenario } from './file';

// The feature files run (doc/architecture/registers.md): each met scenario's spec by its test name, once a spec,
// every scenario of that spec in one alternation (bun test <spec> -t …), judged from bun's junit report: pass, fail
// (failed, or matched no test: renamed or retired), and each wanted scenario pending, never run. Each run is kept in
// node_modules/.cache/kyrie-features/runs.json, for the instruments to say what failed when it was last run here.
export type Result = 'pass' | 'fail' | 'pending';
export interface Ran { file: string; capability: string; scenario: Scenario; result: Result; why?: string;
  proofs?: { scenario: Scenario; result: Result; why?: string }[] }
interface Case { name: string; failed: boolean; skipped: boolean }

export class FeatureRunner {
  // Ten minutes a spec, or twice its kept time where that is longer (test/timings.json): the played census's shards
  // keep 750 s, and at ten minutes had been killed and said only "the spec did not run: ".
  static readonly timeout = 600_000;
  static allowed(root: string, spec: string): number {
    const kept = this.kept(root)[spec];
    return Math.max(this.timeout, kept ? kept * 2 : 0);
  }
  private static times?: Record<string, number>;
  private static kept(root: string): Record<string, number> {
    if (!this.times) {
      this.times = Object.assign({}, ...['test/timings.json', 'test/browser-timings.json'].map(p => join(root, p))
        .filter(f => existsSync(f)).map(f => (JSON.parse(readFileSync(f, 'utf8')) as { files?: object }).files ?? {})
      ) as Record<string, number>;
    }
    return this.times;
  }
  static run(root: string, files: FeatureFile[], record = true): Ran[] {
    const out: Ran[] = [], bySpec = new Map<string, { file: FeatureFile; s: Scenario; proof: Scenario }[]>();
    const judged = new Map<Scenario, Ran>();
    for (const file of files) {
      for (const s of file.scenarios) {
        if (!FeatureFiles.met(s)) { out.push({ file: file.path, capability: file.capability, scenario: s, result: 'pending' }); continue; }
        for (const proof of FeatureFiles.proofs(s)) {
          bySpec.set(proof.spec!, [...bySpec.get(proof.spec!) ?? [], { file, s, proof }]);
        }
      }
    }
    for (const [spec, of] of bySpec) {
      const named = of.map(x => x.proof).filter(p => p.test);
      const { cases, why } = named.length ? this.spec(root, spec, named) : { cases: [], why: undefined };
      for (const { file, s, proof } of of) {
        const mine = cases.filter(c => !c.skipped && !!proof.test && this.is(c.name, proof));
        const result: Result = mine.length && !mine.some(c => c.failed) ? 'pass' : 'fail';
        const said = result === 'pass' ? undefined : !proof.test ? `no Test named in ${spec}`
          : mine.length ? 'failed' : why ?? 'matched no test';
        let ran = judged.get(s);
        if (!ran) {
          judged.set(s, ran = { file: file.path, capability: file.capability, scenario: s, result: 'pass', proofs: [] });
          out.push(ran);
        }
        ran.proofs!.push({ scenario: proof, result, ...said ? { why: said } : {} });
        // A scenario passes where each of its proofs does; of several, the ones that fail are named.
        if (said) {
          const one = s.earlier && proof.test ? `${said}: ${proof.test}` : said;
          Object.assign(ran, { result, why: ran.why ? `${ran.why}; ${one}` : one });
        }
      }
    }
    if (record) { this.record(root, out); }
    return out;
  }
  static is(full: string, s: Scenario): boolean {
    const named = FeatureFiles.named(s);
    return full === named || full.endsWith(` ${named}`);
  }
  // One spec run for the scenarios that name it, and its cases as the junit report says them.
  static spec(root: string, spec: string, scenarios: Scenario[]): { cases: Case[]; why?: string } {
    const report = join(root, 'node_modules/.cache/kyrie-features', `junit-${process.pid}.xml`);
    mkdirSync(dirname(report), { recursive: true });
    rmSync(report, { force: true });
    if (!existsSync(join(root, spec))) { return { cases: [], why: `no spec ${spec}` }; }
    const pattern = [...new Set(scenarios.map(s => FeatureFiles.pattern(s)))].join('|');
    // An adventure's own spec is run by the adventures' runner, for that adventure alone.
    const adventure = /^data\/adventures\/([^/]+)\/specs\/[^/]+\.kyr$/.exec(spec)?.[1];
    const ran = spawnSync('bun', ['test', adventure ? './test/adventures.test.ts' : `./${spec}`, '-t', pattern,
      '--reporter=junit', `--reporter-outfile=${report}`], { cwd: root, encoding: 'utf8', timeout: this.allowed(root, spec),
      maxBuffer: 1 << 26, env: adventure ? { ...process.env, KYRIE_ADVENTURE: adventure } : process.env });
    if (!existsSync(report)) {
      const killed = ran.signal ? `killed by ${ran.signal} after ${this.allowed(root, spec) / 1000} s` : '';
      const said = (ran.stderr ?? '').trim().split('\n').slice(-2).join(' ');
      return { cases: [], why: `the spec did not run: ${[killed, said].filter(Boolean).join('; ') || 'nothing said'}` };
    }
    const cases = this.cases(readFileSync(report, 'utf8'));
    rmSync(report, { force: true });
    return { cases };
  }
  // A junit report's test cases, each by its full name: its describes (the classname, innermost first, joined by
  // " > ") outermost first, then its name.
  static cases(xml: string): Case[] {
    const out: Case[] = [];
    for (const m of xml.matchAll(/<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g)) {
      const chain = this.attr(m[1]!, 'classname').split(' > ').filter(Boolean).reverse();
      out.push({ name: [...chain, this.attr(m[1]!, 'name')].join(' '), failed: /<(failure|error)\b/.test(m[3] ?? ''),
        skipped: /<skipped\b/.test(m[3] ?? '') });
    }
    return out;
  }
  static attr(tag: string, k: string): string {
    return this.unxml(new RegExp(`\\b${k}="([^"]*)"`).exec(tag)?.[1] ?? '');
  }
  static unxml(t: string): string {
    return t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, '\'')
      .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&');
  }
  static record(root: string, ran: Ran[]): void {
    const path = join(root, FeatureCoverage.runs);
    mkdirSync(dirname(path), { recursive: true });
    const kept = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as { results: Record<string, unknown> }
      : { results: {} };
    const at = new Date().toISOString();
    for (const r of ran.flatMap(x => x.proofs ?? [])) {
      kept.results[FeatureCoverage.key(r.scenario)] = { result: r.result, at, ...r.why ? { why: r.why } : {} };
    }
    writeFileSync(path, `${JSON.stringify(kept, null, 1)}\n`);
  }
  // The run said: each scenario with its mark, then the counts.
  static said(ran: Ran[]): string[] {
    const [pass, fail, pending] = (['pass', 'fail', 'pending'] as const).map(k => ran.filter(x => x.result === k).length);
    return [...ran.map(r => `${r.result === 'pass' ? '✓' : r.result === 'fail' ? '✗' : '○'} ${r.capability}: `
      + `${r.scenario.title}${r.why ? ` (${r.why})` : ''}`),
    `${ran.length - pending!} met scenarios run: ${pass} pass, ${fail} fail; ${pending} wanted, pending`];
  }
}
