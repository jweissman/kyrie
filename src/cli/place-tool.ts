import type { DeemValue } from 'deem';
import { PlaceInheriting } from '../topology/place-inheriting';
import { PlaceTemplates } from '../topology/place-templates';
import { PlaceFiles } from './place-file';
import { PlacePrint } from './place-print';

// `bin/kyrie deem place` (OR-13782): a place drawn by a file of templates, printed so that its author can judge it.
export class PlaceTool {
  static readonly usage = 'bin/kyrie deem place <file.json> [<template>] [--keys a,b,c]'
    + ' [--depth n] [--given name=value ...]';
  static lines(rest: readonly string[], columns: number): string[] {
    const valued = ['--keys', '--depth', '--given'], [file, asked] = rest.filter((a, i) =>
      !a.startsWith('--') && !valued.includes(rest[i - 1] ?? ''));
    if (!file) { return [this.usage]; }
    const { tables, templates, making } = PlaceFiles.read(file), places = new PlaceTemplates(tables, templates, making);
    const template = asked ?? PlaceInheriting.alone(tables, templates).find(t => PlaceTemplates.plain in templates[t]!);
    if (!template || !templates[template]) {
      const none = asked ? `no template ${asked}` : 'none drawn by itself';
      return [`${file} has ${none}: ${Object.keys(templates).join(', ')}`];
    }
    const drawing = { given: this.given(rest), depth: Number(this.after(rest, '--depth')[0] ?? 1) };
    const keys = (this.after(rest, '--keys')[0] ?? 'a').split(',');
    const blocks = keys.map(key => PlacePrint.drawn(key, places.shown(key, template, drawing)));
    return [`${template}, of ${file}`, '', ...PlacePrint.beside(blocks, columns), '', PlacePrint.marks, '',
      ...PlacePrint.counted(places, template, drawing)];
  }
  private static after(rest: readonly string[], flag: string): string[] {
    return rest.filter((_, i) => rest[i - 1] === flag);
  }
  // Each value a number where it is one.
  private static given(rest: readonly string[]): Record<string, DeemValue> {
    return Object.fromEntries(this.after(rest, '--given').map(g => g.split('=') as [string, string])
      .map(([name, value]) => [name, value.trim() && !Number.isNaN(Number(value)) ? Number(value) : value]));
  }
}
