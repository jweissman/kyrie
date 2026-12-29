#!/usr/bin/env bun
// The owner's paintings brought into the corpus: the scenes (assets/bg), wherever in assets/bg they are kept, and the
// sitters painted for the talk page (assets/sittings; the owner, 28 December, DR-379). The scenes first (the owner, 24
// November: "I've carved out folders for each of the terrain ... make sure things still work with this arrangement,
// ideally even get helpful tags, terrain: cave based on being placed in terrain/cave"). Each painting has one id for
// good, its game copy assets/portraits/<id>.jpeg: data/paintings/sources.json keeps each id's file and digest, so a
// painting moved or renamed is followed by its bytes and keeps its id (scene-ruins-keep-dawn stays itself as
// keep-dawn.png), and one painted over in place keeps its id and is copied again. A new painting's id is scene- and
// its folder and name (terrain/desert/sphinx.png is scene-desert-sphinx; a name that begins with its terrain is not
// said twice). Under terrain/<t>/ a painting's terrain is <t>. assets/bg/old is the owner's set aside (ignored). A
// sitter's id is sitting- and its name (assets/sittings/smith.png is sitting-smith), never the bare name, which may be
// an old master's; what it shows and the callings it sits for are looked at and kept in data/paintings/seen.json.
//   bun scripts/bg-import.ts [--check]   writes sources.json and the new copies; --check writes nothing, and fails
//                                          where a painting is not yet brought in
// Then `bun scripts/paintings.ts assets/portraits` makes the registry and the page's copies, and each new painting
// wants looking at for data/paintings/seen.json (what it shows, its light and weather).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import seen from '../data/paintings/seen.json';

export interface Source { path: string; sha1: string; terrain?: string }
export class BgImport {
  static readonly root = resolve(import.meta.dir, '..');
  static readonly bg = join(this.root, 'assets/bg');
  static readonly sittings = join(this.root, 'assets/sittings');
  static readonly file = join(this.root, 'data/paintings/sources.json');
  static readonly set = new Set(['old']);
  static read(): Record<string, Source> {
    return existsSync(this.file) ? (JSON.parse(readFileSync(this.file, 'utf8')) as { sources: Record<string, Source> })
      .sources : {};
  }
  static pngs(): string[] { return [this.bg, this.sittings].flatMap(d => existsSync(d) ? this.under(d) : []); }
  private static under(dir: string): string[] {
    return readdirSync(dir).sort().flatMap(name => {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) { return dir === this.bg && this.set.has(name) ? [] : this.under(full); }
      return name.endsWith('.png') ? [relative(this.root, full)] : [];
    });
  }
  // A painting's terrain, by the folder it is kept in.
  static terrain(path: string): string | undefined { return /^assets\/bg\/terrain\/([^/]+)\//.exec(path)?.[1]; }
  // A new painting's id: scene-, its folder under assets/bg and its name, its terrain not said twice; a sitter's,
  // sitting- and its name.
  static id(path: string): string {
    const sitter = /^assets\/sittings\/([^/]+)\.png$/.exec(path)?.[1];
    if (sitter) { return `sitting-${sitter}`; }
    const parts = path.replace(/^assets\/bg\//, '').replace(/\.png$/, '').split('/').filter(p => p !== 'terrain');
    const name = parts.pop()!, folder = parts.at(-1);
    return `scene-${folder && !name.startsWith(`${folder}-`) ? `${folder}-` : ''}${name}`;
  }
  static sha1(path: string): string { return createHash('sha1').update(readFileSync(join(this.root, path))).digest('hex'); }
  // Every painting on disk matched to its id: by its digest, else by its path (painted over), else a new id.
  static match(known: Record<string, Source>): { sources: Record<string, Source>; fresh: string[]; gone: string[] } {
    // One digest may be two paintings' (the same image kept under two names): the one whose name it keeps, if any.
    const byDigest = new Map<string, string[]>();
    for (const [id, s] of Object.entries(known)) { byDigest.set(s.sha1, [...byDigest.get(s.sha1) ?? [], id]); }
    const byPath = new Map(Object.entries(known).map(([id, s]) => [s.path, id]));
    const sources: Record<string, Source> = {}, fresh: string[] = [], pngs = this.pngs(), there = new Set(pngs);
    // An id goes with its bytes to another name, but not where another picture has been painted under its own (Hector
    // painted again, and the one he was kept as Alazon): there the id is its name's still.
    for (const path of pngs) {
      const sha1 = this.sha1(path), terrain = this.terrain(path);
      const its = (byDigest.get(sha1) ?? []).map(i => ({ i, at: known[i]!.path }))
        .filter(({ i, at }) => !sources[i] && (at === path || !there.has(at))).map(({ i }) => i);
      let id = this.named(its, known, path) ?? byPath.get(path);
      if (!id || sources[id]) { id = this.free(this.id(path), sources, known); }
      if (!known[id] || known[id]!.sha1 !== sha1) { fresh.push(id); }
      sources[id] = { path, sha1, ...terrain ? { terrain } : {} };
    }
    return { sources, fresh, gone: Object.keys(known).filter(id => !sources[id]) };
  }
  // The id, or the first of it numbered that no other painting has; a copy no source yet claims is this painting's (the
  // corpus as it was before sources.json, every copy named scene-<name>).
  // Of the ids a digest is, the one whose old file's name ends as this one's does, else the first.
  private static named(ids: string[], known: Record<string, Source>, path: string): string | undefined {
    const name = path.split('/').pop()!;
    return ids.find(i => known[i]!.path.split('/').pop()!.endsWith(name)) ?? ids[0];
  }
  private static free(id: string, taken: Record<string, Source>, known: Record<string, Source>): string {
    let n = 2, out = id;
    while (taken[out] || known[out]) { out = `${id}-${n++}`; }
    return out;
  }
  static copy(id: string): string { return join(this.root, 'assets/portraits', `${id}.jpeg`); }
  // The game's copy: 1448 wide at most, as the corpus's scene copies are; of a sitter painted from further off than the
  // rest, the part of the picture that brings them near (scripts/sitters-cut.py, near in data/paintings/seen.json).
  static async write(id: string, path: string): Promise<void> {
    if ((seen as unknown as { paintings: Record<string, { near?: number[] }> }).paintings[id]?.near) {
      const name = path.split('/').pop()!.replace(/\.png$/, '');
      await Bun.$`python3 ${join(this.root, 'scripts/sitters-cut.py')} --nearer ${name}`;
      return;
    }
    const bytes = readFileSync(join(this.root, path));
    const image = new Bun.Image(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const { width } = await image.metadata();
    writeFileSync(this.copy(id), await (width > 1448 ? image.resize(1448) : image).jpeg({ quality: 88 }).bytes());
  }
  static async main(args: string[]): Promise<number> {
    if (!existsSync(this.bg)) { console.error(`assets/bg is not checked out here (a builder's worktree has no assets/): make a full one, FULL=1 /var/tmp/kyrie/tools/worktree.sh`); return 1; }
    const { sources, fresh, gone } = this.match(this.read());
    const copyless = Object.keys(sources).filter(id => !existsSync(this.copy(id)));
    // A painting new to sources.json with its copy already made is adopted as it is; one painted over is copied again.
    const known = this.read(), toWrite = [...new Set([...fresh.filter(id => known[id]), ...copyless])];
    console.log(`${Object.keys(sources).length} of the owner's paintings; ${toWrite.length} to copy`
      + `${gone.length ? `; ${gone.length} no longer there (their copies kept): ${gone.join(', ')}` : ''}`);
    for (const id of toWrite) { console.log(`  ${id}  ${sources[id]!.path}`); }
    if (args.includes('--check')) { return toWrite.length ? 1 : 0; }
    for (const id of toWrite) { await this.write(id, sources[id]!.path); }
    const kept = { about: 'Each of the owner\'s paintings by its id (a scene of assets/bg, a sitter of assets/sittings), its '
      + 'file and digest, and its terrain where its folder says one (scripts/bg-import.ts: a painting moved or renamed '
      + 'keeps its id by its bytes).', sources };
    writeFileSync(this.file, `${JSON.stringify(kept, null, 1)}\n`);
    return 0;
  }
}

if (import.meta.main) { process.exit(await BgImport.main(process.argv.slice(2))); }
