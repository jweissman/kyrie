import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EngineHost } from '../web/engine/engine-host';
import { PlaySession } from '../src/session/play-session';
import { DrawnWorld } from '../src/composition/drawn-world';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { FirstHour } from '../test/support/first-hour';
import { HonestPlayer } from '../test/support/honest-player';

// The fights a first evening comes to, each kept as the save of the page it was begun from, for whoever watches them
// played on the page itself (fights-watched.ts; OR-14114, DR-684): lives as the site hands them out, led by the page
// alone, and of each every fight of its first moves.
//   bun scripts/fights-met.ts <folder> [--moves=70] <seed>:<calling> …
// at: the move it was begun at; pressed, command: the row that began it, or came to it; foes: who was fought.
export interface FightMet { id: string; life: string; at: number; pressed: string; command: string; foes: string[];
  save: string }
type Met = Omit<FightMet, 'save'> & { text: string };
export class FightsMet {
  static async life(seed: string, calling: string, moves: number): Promise<Met[]> {
    const { s } = await FirstHour.made(calling, undefined, seed), h = new HonestPlayer(s), out = [];
    for (let at = 0; at < moves && s.campaign.running; at++) {
      const from = s.campaign.history.length, kept = JSON.stringify(s.checkpoint());
      const lead = h.glanced.glance.acts[0], pressed = lead?.label ?? '', command = lead?.command ?? lead?.choice ?? '';
      if (!await h.step()) { break; }
      const fought = s.campaign.history.slice(from).flatMap(e => e.combat);
      if (fought.some(e => e.type === 'initiative')) {
        const ours = new Set(s.campaign.readout.partyIds);
        const met = new Map(fought.flatMap(e => (e.type === 'initiative' ? e.order : [])).map(o => [o.id, o.name]));
        const foes = [...met].filter(([id]) => !ours.has(id))
          .map(([id, name]) => name ?? s.campaign.readout.creatures.find(c => c.id === id)?.name ?? id);
        out.push({ id: `${seed}-${calling}-${at}`, life: `${seed} ${calling}`, at, pressed, command, foes,
          text: await this.text(kept) });
      }
    }
    return out;
  }
  // The ten to be watched, in the order they are met: each whose foes are of a kind not taken yet, and no more than
  // three of a life (doc/design/2027-01-01-ten-fights-watched.md).
  static ten(all: readonly FightMet[]): FightMet[] {
    const taken: FightMet[] = [], kinds = new Set<string>();
    for (const fight of all) {
      const kind = [...new Set(fight.foes.map(f => f.replace(/ (\d+|[A-Z])$/, '')))].toSorted().join();
      if (kinds.has(kind) || taken.length >= 10 || taken.filter(t => t.life === fight.life).length >= 3) { continue; }
      kinds.add(kind); taken.push(fight);
    }
    return taken;
  }
  // As the page's own host would keep it.
  private static async text(kept: string): Promise<string> {
    const host = new EngineHost(() => undefined), held = host as unknown as { session: PlaySession };
    held.session = DrawnWorld.again(PlaySession.resume(JSON.parse(kept) as Parameters<typeof PlaySession.resume>[0]),
      NodeBundleSource.shared);
    return await host.handle({ kind: 'checkpoint' }) as string;
  }
  static async main(args: string[]): Promise<void> {
    const moves = Number(args.find(a => a.startsWith('--moves='))?.slice(8) ?? 70);
    const [to, ...lives] = args.filter(a => !a.startsWith('--')), all: FightMet[] = [];
    for (const life of lives) {
      const [seed, calling] = life.split(':') as [string, string];
      for (const { text, ...fight } of await this.life(seed, calling, moves)) {
        const save = join(to!, `${fight.id}.json`);
        writeFileSync(save, text);
        all.push({ ...fight, save });
        console.log(`${fight.id}: ${fight.foes.join(', ')} by "${fight.pressed}" (${fight.command})`);
      }
    }
    writeFileSync(join(to!, 'fights.json'), JSON.stringify(all, null, 1));
    console.log(`ten: ${this.ten(all).map(f => f.save).join(' ')}`);
  }
}
if (import.meta.main) { await FightsMet.main(process.argv.slice(2)); }
