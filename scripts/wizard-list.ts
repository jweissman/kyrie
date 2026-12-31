#!/usr/bin/env bun
// Compare the supplied index with the live wizard book. An offer proves availability only.
// Keep supplemental rows out of the SRD fidelity denominator.
import '../src/boot/preload';
import { readFileSync } from 'node:fs';
import aliases from '../data/catalog/aliases.json';
import { Creation } from '../src/rules/creation';
import { Canon } from '../src/canon/canon';
import { SrdManifest } from './srd-manifest';

const names = new Map<string, string>(Object.entries(aliases.abilities));
names.set('fireburst_greater', 'greater_fireburst');

export class WizardList {
  static read(text: string) {
    const rows = [];
    const navigation = new Set(['Discover more', 'Sorcerer spells list', 'Wizard spellbook', 'Magic spell guide']);
    let level = -1;
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim() || navigation.has(line.trim())) { continue; }
      const heading = /^(\d)(?:ST|ND|RD|TH)?-LEVEL /.exec(line);
      if (heading) { level = Number(heading[1]); continue; }
      const [source, school, title] = line.split('\t').map(s => s.trim());
      if (source === 'Source') { continue; }
      if (!source || !title || !school || level < 0) { throw new Error('Malformed wizard row ' + line); }
      const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      rows.push({ level, source, school: school.toLowerCase(), title, id: names.get(id) ?? id });
    }
    return rows;
  }
  static report(text: string) {
    const rows = this.read(text);
    return SrdManifest.wizard().map(({ level, mapped, total, strict }) => {
      const here = rows.filter(r => r.level === level);
      const extra = here.filter(r => r.source !== 'Core');
      const offered = new Set(Creation.spellbook('arcane', level));
      const matches = extra.filter(r => offered.has(r.id) && Canon.abilities[r.id]?.spell?.school === r.school);
      const ids = new Set(matches.map(r => r.id));
      const titles = new Set(extra.map(r => r.id));
      return { level, coreRows: here.length - extra.length, coreTitles: total, coreOffered: mapped.length,
        coreStrict: strict.length, supplementRows: extra.length, matchedRows: matches.length,
        supplementTitles: titles.size, offered: ids.size, matches: [...ids],
        remaining: [...titles].filter(id => !ids.has(id)) };
    });
  }
}

if (import.meta.main) {
  const report = WizardList.report(readFileSync('doc/design/wizard-spells.md', 'utf8'));
  if (process.argv.includes('--json')) { console.log(JSON.stringify(report, null, 2)); }
  else { console.table(report.map(({ matches: _m, remaining: _r, ...counts }) => counts)); }
}
