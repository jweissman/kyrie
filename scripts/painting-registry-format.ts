export class PaintingRegistryFormat {
  static text(registry: { about: string; count: number; paintings: unknown[] }): string {
    const rows = registry.paintings.map(painting => `  ${JSON.stringify(painting)}`);
    return `{\n "about": ${JSON.stringify(registry.about)},\n "count": ${registry.count},\n "paintings": [\n`
      + `${rows.join(',\n')}\n ]\n}\n`;
  }
}