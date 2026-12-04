import { readFileSync, writeFileSync } from 'node:fs';

interface FeatureCatalog {
  pins: { files: Record<string, string>; describes: Record<string, string> };
  rows: Record<string, string>; byPrefix: Record<string, string>;
}
export class FeatureCatalogFormat {
  static readonly file = 'doc/architecture/features.json';
  static sorted(map: Record<string, string>): Record<string, string> {
    return Object.fromEntries(Object.entries(map)
      .sort(([first], [second]) => first < second ? -1 : first > second ? 1 : 0));
  }
  static format(text: string): string {
    const catalog = JSON.parse(text) as FeatureCatalog;
    catalog.pins.files = this.sorted(catalog.pins.files);
    catalog.pins.describes = this.sorted(catalog.pins.describes);
    catalog.rows = this.sorted(catalog.rows);
    catalog.byPrefix = this.sorted(catalog.byPrefix);
    return `${JSON.stringify(catalog, null, 1)}\n`;
  }
}

if (import.meta.main) {
  const formatted = FeatureCatalogFormat.format(readFileSync(FeatureCatalogFormat.file, 'utf8'));
  if (process.argv.includes('--write')) { writeFileSync(FeatureCatalogFormat.file, formatted); }
  else { process.stdout.write(formatted); }
}