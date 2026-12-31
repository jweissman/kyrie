import { BundlePaths } from '../../src/campaign/bundle-source';
import { MemoryBundleSource } from '../../src/campaign/memory-bundle-source';
import { PackedLines } from './packed-lines';

// The script as it is written, or what it gives a page that read it in as one.
type Given = string | Uint8Array | Record<string, string>;
declare const KYRIE_TEXTS: string | undefined;
// The authored files' texts as the engine's worker has them: a script of their own beside the engine's, 20 MB that a
// new life on a world made ahead reads none of, named by the stamp of the engine it was built with, so that no other
// build's are ever read (SiteBuild.engine, OR-13481). Fetched the first time any of them is asked for, and otherwise
// once the engine has been asked nothing for a while (engine-worker.ts); a page opened from its file reads them in
// beside the engine (EngineClient.read), and every other process has them as it begins.
// Whoever asks for one waits until they are in. A fetch that fails is made again and no reading fails by it: a reading
// that failed would be taken for a file that is not there, a story left out or a world drawn otherwise than its seed's.
// Held as the bytes they are written in, each read as it is asked for (PackedLines, OR-14084).
// The page's watchdog says it where one is waited on too long, with a way to begin again (EngineWatchdog).
export class AuthoredTexts extends MemoryBundleSource {
  // What the script names them by, and how it is written.
  static readonly named = 'kyrieTexts';
  private static readonly head = `self.${AuthoredTexts.named}=`;
  // How long until a fetch that failed is made again, at first and at most.
  static again = 500;
  static readonly most = 15000;
  // Whether they are in: what may be left undone (a story near taken up while the player reads) is not begun before,
  // so that no press waits on a fetch it did not ask for (EngineTakeUp).
  held: boolean;
  private coming?: Promise<void>;
  private packed?: PackedLines<string>;
  constructor(files: Given | undefined, private readonly fetched: () => Promise<Given> = AuthoredTexts.beside) {
    super({});
    if (files) { this.take(files); }
    this.held = !!files;
  }
  // The script of them, from the JSON they are kept in (AssetCatalog.packed).
  static script(files: string): string { return `${AuthoredTexts.head}${files};\n`; }
  private take(files: Given): void {
    if (typeof files === 'string' || files instanceof Uint8Array) { this.packed = PackedLines.of(files); }
    else { this.give(files as Record<string, string>); }
  }
  // From file://, where nothing is fetched, a browser that lets a worker begin there lets it read in a script: the
  // opening had waited for ever on a fetch made again and again (the whole suite of 29 December).
  private static async beside(this: void): Promise<Given> {
    if (location.protocol === 'file:') {
      const scope = globalThis as unknown as { importScripts(src: string): void; kyrieTexts: Record<string, string> };
      scope.importScripts(new URL(KYRIE_TEXTS!, location.href).href);
      return scope.kyrieTexts;
    }
    const r = await fetch(new URL(KYRIE_TEXTS!, location.href));
    if (!r.ok) { throw new Error(`The authored texts: ${r.status}`); }
    return new Uint8Array(await r.arrayBuffer());
  }
  // Asked for, once, and in.
  ready(): Promise<void> { return this.coming ??= this.held ? Promise.resolve() : this.come(); }
  private async come(): Promise<void> {
    for (let wait = AuthoredTexts.again; !this.held; wait = Math.min(wait * 2, AuthoredTexts.most)) {
      try {
        this.take(await this.fetched());
        this.held = true;
      } catch { await new Promise(resolve => setTimeout(resolve, wait)); }
    }
  }
  override read(path: string): Promise<string> {
    return this.held ? this.kept(path) : this.ready().then(() => this.kept(path));
  }
  private kept(path: string): Promise<string> {
    const text = this.packed?.get(BundlePaths.normalize(path));
    return text === undefined ? super.read(path) : Promise.resolve(text);
  }
}
