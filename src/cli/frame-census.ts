import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Specimens } from '../../web/lookbook/specimens';
import { Ratchets } from '../../scripts/ratchet-ledger';

// What does not go through the one frame (OR-543, the lookbook's census; AGENTS.md: "every screen is an engine page",
// drawn "in one fixed, simple frame"): every page the clients draw that PageFrame.View (web/reader/page-frame.tsx) does
// not, and everything one client draws that the other does not. Read from the source and the lookbook's specimens, a
// divergence each:
// - a page: an element the page is (id="page") made anywhere but in PageFrame.View, by the file and line that make it
//   (the painted page's place, its book, a thing looked at; the Spectrum's screen, which marks the slots by PageFrame's
//   own marks but is a frame of its own), by its file and its component (no line, which every edit would move);
// - a phase drawn with no page at all: a phase's page (ReaderApp's) whose file neither draws PageFrame.View, nor makes
//   a page, nor hands it to the stage;
// - a client's: a specimen one client draws and the other does not (Specimen.apart).
// An instrument is none of these (instruments, below): the engine hints it and says that a client may leave it
// (PageHints.instrument), so a client that reads the same rows without it diverges in nothing. The lookbook holds such
// instruments alone since 28 December (DR-530), and how many it shows is no measure of the pages a player meets; they
// are listed beside the count, each with why.
// Its count is held by doc/lookbook/frame-census.json, which only falls (test/lookbook).
export interface Divergence { kind: 'page' | 'phase' | 'client'; at: string; what: string }
export class FrameCensus {
  static readonly root = join(import.meta.dir, '../..');
  static readonly file = 'doc/lookbook/frame-census.json';
  static readonly frame = 'web/reader/page-frame.tsx';
  static divergences(): Divergence[] {
    return [...FrameCensus.pages(), ...FrameCensus.phases(), ...FrameCensus.clients()];
  }
  // Every element made as the page (id="page") outside the frame, by the component that makes it.
  static pages(): Divergence[] {
    return FrameCensus.files('web/reader').filter(f => f !== FrameCensus.frame).flatMap(f => {
      const lines = readFileSync(join(FrameCensus.root, f), 'utf8').split('\n');
      return lines.flatMap((line, i) => /\bid="page"/.test(line) ? [{ kind: 'page' as const, at: f,
        what: `${FrameCensus.owner(lines, i)} makes its page itself (${FrameCensus.element(lines, i)}), not by PageFrame.View` }]
        : []);
    });
  }
  // The phases' pages (ReaderApp.page) that draw neither the frame nor a page of their own.
  static phases(): Divergence[] {
    const app = readFileSync(join(FrameCensus.root, 'web/reader/reader-app.tsx'), 'utf8');
    const body = app.slice(app.indexOf('private page(): ReactNode'));
    const named = [...new Set([...body.matchAll(/<(\w+)\.View\b/g)].map(m => m[1]!))];
    return named.flatMap(name => {
      const from = new RegExp(`import \\{[^}]*\\b${name}\\b[^}]*\\} from '\\./([^']+)'`).exec(app)?.[1];
      const path = from && `web/reader/${from}.tsx`, text = path ? readFileSync(join(FrameCensus.root, path), 'utf8') : '';
      // Play's page is the stage's (Stage.View), whose compositions are counted where they make their pages.
      return !path || /PageFrame\.View|id="page"|<Stage\.View/.test(text) ? []
        : [{ kind: 'phase' as const, at: path, what: `${name}, a phase's page, draws no frame` }];
    });
  }
  // A specimen drawn by one client alone, and why.
  static clients(): Divergence[] {
    return FrameCensus.apart(false);
  }
  // The instruments of the lookbook that one client alone draws: listed, and no divergence.
  static instruments(): Divergence[] { return FrameCensus.apart(true); }
  private static apart(instrument: boolean): Divergence[] {
    return Specimens.all.filter(s => (s.kind === 'instrument') === instrument).flatMap(s => Specimens.dresses.flatMap(d => s.draw[d] ? []
      : [{ kind: 'client' as const, at: `lookbook:${s.id}`, what: `${s.title}: drawn by ${d === 'mono' ? 'the Spectrum'
        : 'the painted page'} alone. ${s.apart?.[d] ?? ''}`.trim() }]));
  }
  // The class whose method the line is in (the nearest class above it), and the element's own name and class.
  private static owner(lines: string[], at: number): string {
    const cls = lines.slice(0, at + 1).findLast(l => /^export class \w+/.test(l))?.match(/class (\w+)/)?.[1] ?? '?';
    const method = lines.slice(0, at + 1).findLast(l => /^ {2}(?:private )?static (\w+)\(/.test(l))
      ?.match(/static (\w+)\(/)?.[1];
    return method ? `${cls}.${method}` : cls;
  }
  private static element(lines: string[], at: number): string {
    const near = lines.slice(Math.max(0, at - 6), at + 1).join(' ');
    const tag = [...near.matchAll(/<(\w+)\s+className=[{"`]+([\w-]+)/g)].at(-1);
    return tag ? `<${tag[1]} class="${tag[2]}">` : 'an element';
  }
  static files(dir: string): string[] {
    return readdirSync(join(FrameCensus.root, dir), { withFileTypes: true }).flatMap(e => e.isDirectory()
      ? FrameCensus.files(`${dir}/${e.name}`) : e.name.endsWith('.tsx') ? [`${dir}/${e.name}`] : []).sort();
  }
  static kept(): { count: number } {
    const entry = Ratchets.read(join(FrameCensus.root, 'ratchets.json'))['frame-census'];
    if (!entry || entry.direction !== 'min') { throw new Error('Missing frame-census ratchet'); }
    return { count: entry.value };
  }
  static text(): string {
    const divergences = FrameCensus.divergences();
    return `${JSON.stringify({ about: 'What does not go through the one frame (src/cli/frame-census.ts): written by '
      + '`bin/kyrie lookbook`; its count only falls (test/lookbook).', count: this.kept().count, divergences },
    null, 1)}\n`;
  }
}
