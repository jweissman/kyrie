// A read-only census of the Kyr written beside the scene scripts (OR-9161): in every folder of data/ that holds a
// script (.scene), the Kyr statements an author writes there, its .kyr files' lines and its scripts' ```kyr fences'
// lines, neither blank nor a comment. The oubliette is its script alone (OR-8097), at none; the count of each folder
// is held by a ratchet that only falls (ratchets.json's script-kyr.<folder>, test/small/script-kyr), so that Kyr comes
// back into no script's folder, and a folder that goes over to the dialect writes its fall back by --write.
//   bun scripts/census/script-kyr.ts [--write]
import { readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { Ratchets } from '../ratchet-ledger';
import { Texts } from '../texts';

export class ScriptKyr {
  static readonly root = resolve(import.meta.dir, '..', '..');
  static readonly data = join(ScriptKyr.root, 'data');
  // A line that says something: neither blank nor a `//` comment.
  static said(line: string): boolean {
    const t = line.trim();
    return t !== '' && !t.startsWith('//');
  }
  // The lines inside a script's ```kyr fences.
  static fenced(text: string): string[] {
    const out: string[] = [];
    let open = false;
    for (const line of text.split('\n')) {
      if (!open && /^\s*```kyr\s*$/.test(line)) { open = true; continue; }
      if (open && /^\s*```\s*$/.test(line)) { open = false; continue; }
      if (open) { out.push(line); }
    }
    return out;
  }
  // Each folder of data/ holding a script, by its path under data/, with its count of Kyr lines.
  static census(dir = ScriptKyr.data): Record<string, number> {
    const out: Record<string, number> = {};
    const names = readdirSync(dir), files = names.filter(n => statSync(join(dir, n)).isFile());
    if (files.some(n => n.endsWith('.scene'))) {
      out[relative(ScriptKyr.data, dir)] = files.reduce((n, f) => {
        const text = Texts.read(join(dir, f));
        if (f.endsWith('.kyr')) { return n + text.split('\n').filter(ScriptKyr.said).length; }
        if (f.endsWith('.scene')) { return n + ScriptKyr.fenced(text).filter(ScriptKyr.said).length; }
        return n;
      }, 0);
    }
    for (const n of names) {
      if (statSync(join(dir, n)).isDirectory()) { Object.assign(out, ScriptKyr.census(join(dir, n))); }
    }
    return out;
  }
}

if (import.meta.main) {
  const now = ScriptKyr.census();
  if (process.argv.includes('--write')) {
    const file = join(ScriptKyr.root, 'ratchets.json'), kept = Ratchets.read(file);
    for (const key of Object.keys(kept)) { if (key.startsWith('script-kyr.')) { delete kept[key]; } }
    Ratchets.write(file, { ...kept, ...Ratchets.falling('script-kyr', now) });
  }
  for (const [folder, n] of Object.entries(now).sort(([a], [b]) => a.localeCompare(b))) { console.log(`${n}\t${folder}`); }
  console.log(`${Object.values(now).reduce((a, b) => a + b, 0)}\tin ${Object.keys(now).length} script folders`);
}
