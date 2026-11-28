#!/usr/bin/env bun
// The generic layers' direct reads of Canon, by the port each is meant to come through (platform separation's stage 3,
// doc/architecture/mission-22-beta/canon-ports.md): the runtime and the player (scripts/layers.ts) reach for the
// Westernesse canon where they should be given a domain. Each of Canon's members is classed under one of the three
// ports the design names, or as the fantasy rules' own (creatures, materials, coins, wonders: later groups), and each
// port's count may only fall (test/small/canon-ports, against doc/architecture/mission-22-beta/canon-ports.json). A
// member no class names is counted as unclassified, which holds at none: classify a new read before it lands.
//   bun scripts/canon-ports.ts [--write]
import { readFileSync, writeFileSync } from 'node:fs';
import { Glob } from 'bun';
import { Layers } from './layers';

export type Port = 'rule constants' | 'resolution' | 'character ontology' | 'fantasy rules' | 'unclassified';
export class CanonPorts {
  static readonly file = 'doc/architecture/mission-22-beta/canon-ports.json';
  static readonly ports: Record<Exclude<Port, 'unclassified'>, readonly string[]> = {
    // The numbers and named ids the mechanics turn on (src/ports/rule-constants.ts).
    'rule constants': ['rules'],
    // What kind of thing an id is, and its canonical id in a family.
    resolution: ['resolve', 'isSpecies', 'isDevice', 'isAncestry', 'isBody', 'soul'],
    // What a character is made of: their people, calling, background, traits, skills, abilities and conditions.
    'character ontology': ['ancestries', 'classes', 'backgrounds', 'traits', 'skills', 'abilities', 'conditions'],
    // The fantasy rules' own families, for later groups: bodies and creatures, materials, the economy, wonders, belief.
    'fantasy rules': ['creature', 'species', 'catalogued', 'defended', 'variations', 'temperament', 'habitats',
      'materials', 'coins', 'coinScale', 'wonders', 'domains'],
  };
  static portOf(member: string): Port {
    const found = Object.entries(this.ports).find(([, members]) => members.includes(member));
    return (found?.[0] as Port | undefined) ?? 'unclassified';
  }
  // Whether a file is of the generic layers: the runtime or the player, never the language, the setting or a client.
  static generic(file: string): boolean {
    const layer = Layers.of(file);
    return layer === 'runtime' || layer === 'player';
  }
  // Each read, as "port member file".
  static reads(): { port: Port; member: string; file: string }[] {
    const out: { port: Port; member: string; file: string }[] = [];
    for (const file of [...new Glob('src/**/*.ts').scanSync('.')].sort()) {
      if (!this.generic(file)) { continue; }
      for (const m of readFileSync(file, 'utf8').matchAll(/\bCanon\.(\w+)/g)) {
        out.push({ port: this.portOf(m[1]!), member: m[1]!, file });
      }
    }
    return out;
  }
  // Each port's reads, every port named (a port at none says so).
  static count(): Record<Port, number> {
    const out = Object.fromEntries([...Object.keys(this.ports), 'unclassified'].map(p => [p, 0])) as Record<Port, number>;
    for (const r of this.reads()) { out[r.port] += 1; }
    return out;
  }
  // Where a port's reads are: by the directory under src (the engine's root files as "root").
  static places(port: Port): Record<string, number> {
    const out: Record<string, number> = {};
    for (const r of this.reads().filter(x => x.port === port)) {
      const at = /^src\/[^/]+$/.test(r.file) ? 'root' : r.file.split('/')[1]!;
      out[at] = (out[at] ?? 0) + 1;
    }
    return out;
  }
  static main(args: string[]): number {
    const counts = this.count();
    for (const [port, n] of Object.entries(counts) as [Port, number][]) {
      const at = Object.entries(this.places(port)).sort((a, b) => b[1] - a[1]).map(([d, k]) => `${d} ${k}`).join(', ');
      console.log(`${String(n).padStart(4)}  ${port.padEnd(20)} ${at}`);
    }
    console.log(`${Object.values(counts).reduce((a, b) => a + b, 0)} in all`);
    if (args.includes('--write')) {
      writeFileSync(this.file, `${JSON.stringify({ about: 'The generic layers\' direct Canon reads, by the port each '
        + 'is meant to come through (scripts/canon-ports.ts; doc/architecture/mission-22-beta/canon-ports.md); each '
        + 'may only fall (test/small/canon-ports).', counts }, null, 1)}\n`);
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(CanonPorts.main(process.argv.slice(2))); }
