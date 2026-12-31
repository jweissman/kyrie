#!/usr/bin/env bun
// The command census, Mercy's first spike (OR-2157;
// packages/kyr-lang/doc/design/direction-2026-11-28-two-kyrs.md (archived: docs-prune-2026-12-28)):
// every command any client sends parses as a Mercy expression (kyr-lang's Mercy.ohm) and prints back unchanged
// (MercyCommands). Read from what clients send and what the engine offers them to send: sent: every act line of the
// warrior's golden walk and the cold plays' kept lines (mission-22/golden, cold) offered: every row the warrior's walk
// is offered as it is replayed, by the runner (its id and the command it does, its openers' rows within) and on the
// page's screen (every choice's id and command, its children's within), and the aim's next step: the four's rows and
// the rest, as every client names them So a row made from a command read and printed again reads the same. Held by
// test/small/mercy-commands (sent) and test/mercy-census (offered, the walk replayed: CI's suite). bun
// scripts/mercy-census.ts the counts, and any command that does not read or print back
import '../src/boot/preload';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyCommands } from 'kyr-lang';
import { PlayTool } from '../src/cli/play-tool';
import { Runner, type Offered, type Said } from '../src/cli/runner';
import { RunnerOffer } from '../src/cli/runner-offer';
import { ChoiceList, type Choice } from '../src/presentation/choice-list';
import { GoldenWalk } from '../test/support/golden-walk';
import { AsMeant } from '../test/support/as-meant';

export class MercyCensus {
  static readonly kept = 'doc/architecture/mission-22';
  static files(): string[] {
    const cold = join(this.kept, 'cold');
    return [GoldenWalk.file, ...readdirSync(cold).filter(f => f.endsWith('-lines.txt')).sort().map(f => join(cold, f))];
  }
  // Every act a kept play sent, as it sent it.
  static sent(): string[] {
    return this.files().flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'))
      .flatMap(l => { const act = (JSON.parse(l) as { act?: unknown }).act; return typeof act === 'string' ? [act] : []; }));
  }
  // Every command the warrior's walk is offered, turn by turn, each once.
  static async offered(): Promise<string[]> {
    const { journey } = await PlayTool.start(PlayTool.parse(GoldenWalk.args()));
    const r = new Runner(journey.session), out = new Set<string>();
    for (const line of GoldenWalk.lines()) {
      const screen = journey.screen();
      this.choices(out, [...ChoiceList.explore(screen), ...ChoiceList.pack(screen)].flatMap(x => x.choices));
      this.said(out, await AsMeant.ask(r, line));
    }
    return [...out];
  }
  private static choices(out: Set<string>, cs: readonly Choice[]) {
    for (const c of cs) { this.take(out, c.id, c.command); this.choices(out, c.children ?? []); }
  }
  private static said(out: Set<string>, s: Said | { error: string }) {
    if ('error' in s) { return; }
    const lensed = Object.values(s.offer.lenses ?? {}).flat() as Offered[];
    for (const o of RunnerOffer.flat([...s.offer.primary, ...s.offer.rest, ...lensed])) {
      this.take(out, o.id, o.does);
    }
    this.take(out, s.next?.act, s.going?.act, s.offer.page?.next, s.offer.page?.back);
  }
  private static take(out: Set<string>, ...commands: (string | undefined)[]) {
    for (const c of commands) { if (c) { out.add(c); } }
  }
  // Those that do not read as a command, or print back otherwise.
  static unread(commands: readonly string[]): string[] { return commands.filter(c => !MercyCommands.again(c)); }
  static async main(): Promise<number> {
    const sent = this.sent(), offered = await this.offered();
    const bad = [...new Set([...this.unread(sent), ...this.unread(offered)])];
    console.log(`${sent.length} sent, ${offered.length} offered; ${bad.length} not read back`);
    for (const c of bad) { console.log(`  ${JSON.stringify(c)}`); }
    return bad.length ? 1 : 0;
  }
}
if (import.meta.main) { process.exit(await MercyCensus.main()); }
