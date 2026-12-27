import { ModuleSource } from './kyr-values';

// A module a generator writes whole into a world (the career's, the first aims, an old acquaintance's; OR-7970): its
// one file, what its lines declare as values beside it (ModuleSource.filed), and its manifest, which names both.
export class WrittenModule {
  static put(files: Record<string, string>, file: string, lines: () => string[], manifest: object) {
    const [, dir, name] = /^(.*)\/([^/]+)$/.exec(file)!;
    const { text, ir } = ModuleSource.filed(name!, ModuleSource.written(lines)), beside = `${name}.ir.json`;
    files[`${dir}/module.json`] = JSON.stringify({ version: 1, source: name, ...manifest,
      ...ir ? { ir: { [name!]: beside } } : {} });
    files[file] = text.join('\n');
    if (ir) { files[`${dir}/${beside}`] = ir; }
  }
}
