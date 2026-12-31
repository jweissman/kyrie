import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { HeadsFile } from '../campaign/heads-file';
import { PackedLines } from '../../web/engine/packed-lines';
import { AtomicFile } from './atomic-file';

// The authored files a campaign reads through its bundle source, for the browser. The catalogs are imported by the
// engine directly, and the Orsino sources are only for the registry tools, so neither is bundled again; an adventure's
// own specs (data/adventures/<id>/specs) are its tests, which no page plays.
export class AssetCatalog {
  static readonly skipped = /^(catalog|sources|paintings|service)\/|^adventures\/[^/]+\/specs\//;
  // What a campaign's bundle source reads: Kyr and its manifests, and an opening's templates (data/openings/<id>/
  // after.kyrt, read as a life comes out of it: StockOpenings), which the page had not been given (CI, 24 November).
  // A module written as scene scripts (.scene, OR-5630; a person's own, .persona, OR-7445) and the phrases they are
  // lowered by (data/rules/scene.mercy).
  static readonly read = /\.(json|kyr|scene|persona)$|^rules\/scene\.mercy$|^openings\/.*\.kyrt$/;
  // The adventures' heads as made for this tree (HeadsFile), as the text the page's worker reads them from
  // (worker-boot): none where they are not made, which an engine's build makes first (SiteBuild.engine).
  static readonly heads = 'web/heads.generated.json';
  // The files under each directory, by repository path: data/, and for browser tests the fixtures too.
  static async files(root: string, dirs = ['data']): Promise<Record<string, string>> {
    const files: Record<string, string> = {};
    for (const dir of dirs) {
      const paths = (await readdir(join(root, dir), { recursive: true }))
        .filter(p => AssetCatalog.read.test(p) && !(dir === 'data' && AssetCatalog.skipped.test(p))).sort();
      for (const path of paths) { files[`${dir}/${path}`] = await readFile(join(root, dir, path), 'utf8'); }
    }
    return files;
  }
  // A file to a line, so that a page reads one without the rest (PackedLines).
  static packed(files: Record<string, string>): string {
    return PackedLines.written(Object.entries(files).map(([path, text]) => [path, JSON.stringify(text)]));
  }
  static async write(root: string) {
    await AtomicFile.write(join(root, 'web/bundles.generated.json'), this.packed(await this.files(root)));
    await AtomicFile.write(join(root, this.heads), JSON.stringify(new HeadsFile(root).read() ?? ''));
  }
}
