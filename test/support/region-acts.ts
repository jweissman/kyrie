import type { BundleSource } from '../../src/campaign/bundle-source';

// The acts an assembled world's region declares, by their ids within it (the compiled region's `region__<id>`), read
// from the values the assembler hands its compiler (`region/*.kyr.ir.json`): a spec that asks what the region offers
// pays for no session begun (OR-8414).
export class RegionActs {
  static declared(source: BundleSource): string[] {
    const files = (source as unknown as { files: Map<string, string> }).files;
    type Declared = { field?: { field: string; value: { id?: string } }; action?: { id?: string } };
    return [...files].filter(([path]) => /\/region\/[^/]+\.kyr\.ir\.json$/.test(path)).flatMap(([, text]) =>
      (JSON.parse(text) as { declared: Declared[] }).declared.flatMap(d => {
          const id = d.field?.field === 'action' ? d.field.value.id : d.action?.id;
          return id ? [id] : [];
        }));
  }
}
