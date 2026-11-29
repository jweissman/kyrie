import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Finding } from './kyr-lint';

// A weapon is its base with what varies it laid over it (the owner, 29 November, night: "we shouldn't have 'dagger'
// and 'fine dagger' or '+1 great dagger' defined differently, they're all just 'dagger' with different effects"): an
// entry of the item catalog outside the arms (data/catalog/items/arms.json) whose weapon is an arm's own, damage, kind
// of harm, kind and weight, and which does nothing when it lands (no hooks), only restates the base's stats, and is
// named as the base and its overlays instead (dagger/ironglass: data/catalog/item-variations.json). The arms restate
// one another where the SRD's weapons are alike (a longsword and a scimitar), and are let be; the natural weapons are
// bodies'. The entries found when the lint was written are its baseline
// (doc/architecture/mission-22/restated-weapons-baseline.json), which only shrinks.
interface Entry { weapon?: Record<string, unknown> & { natural?: boolean }; hooks?: unknown }
export class RestatedWeaponLint {
  static readonly baseline = 'doc/architecture/mission-22/restated-weapons-baseline.json';
  private static readonly dir = 'data/catalog/items';
  private static items(root: string, file: string): Record<string, Entry> {
    return (JSON.parse(readFileSync(join(root, this.dir, file), 'utf8')) as { items: Record<string, Entry> }).items;
  }
  private static said(w: Record<string, unknown>): string {
    return JSON.stringify(Object.keys(w).sort().map(k => [k, w[k]]));
  }
  // Each entry that restates an arm, as `<file> <id>: <arm>`.
  static uses(root: string): string[] {
    const arms = new Map<string, string>();
    for (const [id, i] of Object.entries(this.items(root, 'arms.json'))) {
      if (i.weapon && !i.weapon.natural && !arms.has(this.said(i.weapon))) { arms.set(this.said(i.weapon), id); }
    }
    const files = readdirSync(join(root, this.dir)).filter(f => f.endsWith('.json')
      && !['arms.json', 'natural.json'].includes(f)).sort();
    return files.flatMap(file => Object.entries(this.items(root, file))
      .filter(([, i]) => i.weapon && !i.weapon.natural && !i.hooks && arms.has(this.said(i.weapon)))
      .map(([id, i]) => `${file} ${id}: ${arms.get(this.said(i.weapon!))}`));
  }
  static findings(uses: string[], known: string[]): Finding[] {
    const left = [...known], out: Finding[] = [];
    for (const use of uses) {
      const i = left.indexOf(use);
      if (i >= 0) { left.splice(i, 1); continue; }
      out.push(this.finding(`${use} restates the base weapon's stats: name it the base with its overlays laid over it`
        + ' (data/catalog/item-variations.json)'));
    }
    return [...out, ...left.map(use => this.finding(`${use} is in ${this.baseline} but restates no base any longer:`
      + ' take it out of the baseline'))];
  }
  static run(root: string): Finding[] {
    const known = existsSync(join(root, this.baseline))
      ? JSON.parse(readFileSync(join(root, this.baseline), 'utf8')) as string[] : [];
    return this.findings(this.uses(root), known);
  }
  private static finding(message: string): Finding {
    return { level: 'error', check: 'restated-weapon', where: this.dir, message };
  }
}
