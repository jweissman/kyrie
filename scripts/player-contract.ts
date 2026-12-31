#!/usr/bin/env bun
// The player's reach into the campaign (OR-10374; DR-350): every file of the player layer (src/session, presentation,
// ui, frame, narrative, creation) that imports anything of src/campaign, a type or a value, counted by its folder. The
// layers allow it (the runtime is beneath the player: scripts/layers.ts), so nothing else holds how wide it is; each
// folder's count only falls (ratchets.json, test/small/player-contract), as its files come to read the contract.
// The runtime's named contracts are counted apart (contracts): its processes (src/process), the record of
// each command (src/record) and the time it keeps (src/time): a file that reads one is no file of the campaign's, nor
// one fewer. The player imports a contract by its
// index alone, and what each exports is the list here, so that nothing is let out through it unsaid. A module moved
// out of src/campaign takes its importers off the count only where nothing it is made of is the campaign's: those
// folders (beneath) import none of it, in themselves nor through what they import (above), so that a fall is a
// dependency gone and never a campaign's file under another name (OR-10487).
//   bun scripts/player-contract.ts [--list]      --list: each file, with the modules of src/campaign it imports
import { existsSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { Layers } from './layers';
import { Texts } from './texts';

export class PlayerContract {
  static files(): string[] {
    return Layers.files(join(Layers.root, 'src')).map(f => relative(Layers.root, f))
      .filter(f => Layers.of(f) === 'player').sort();
  }
  // The modules of src/campaign a file's text imports, by their paths from the root.
  static reached(file: string, text: string): string[] {
    const targets = Layers.imports(text).map(spec => normalize(join(dirname(file), spec)).replace(/\.ts$/, ''));
    return [...new Set(targets.filter(t => t.startsWith('src/campaign/')))].sort();
  }
  static census(): Record<string, string[]> {
    return Object.fromEntries(this.files().map(f => [f, this.reached(f, Texts.read(join(Layers.root, f)))] as const)
      .filter(([, to]) => to.length));
  }
  // The contracts, and the names each exports.
  static readonly contracts: Readonly<Record<string, readonly string[]>> = {
    'src/process': ['Acquainted', 'Acts', 'Asking', 'ChainLink', 'Coming', 'Comings', 'Companions',
      'ContestedOpening', 'Dealing', 'Demands', 'Failing', 'Hand', 'Keepers', 'LegBars', 'Lights', 'LineKept', 'ProcessChain', 'ProcessStep',
      'ProcessSupply', 'ProcessTarget', 'ProcessView', 'ProcessWait', 'ProcessWaits', 'Processes', 'Provocation',
      'Recourse', 'Recourses', 'RefusalReasons', 'Sellers', 'SpellCast', 'Spells', 'Stake', 'Stakes', 'Ware', 'WayBars',
      'WayFind', 'WayFinds', 'WayInfo', 'WayOn', 'WayOpening', 'WayStatus', 'Ways'],
    'src/record': ['ActConsequence', 'Bodily', 'CampaignEvent', 'Condition', 'ConsequencesRead', 'CreatureDelta',
      'Health', 'Held', 'InertAct', 'JourneyLeg', 'Services', 'SpellAct', 'SpellActs', 'Thing', 'ToldPlaces',
      'ToldWitness'],
    'src/time': ['ActionTime', 'Calendar', 'CalendarStart', 'FictionalTime', 'Night'],
  };
  // Those that stand beneath the campaign (src/process reads the campaign's view, so it is not one).
  static readonly beneath: readonly string[] = ['src/record', 'src/time'];
  static exported(contract: string, text = Texts.read(join(Layers.root, contract, 'index.ts'))): string[] {
    return [...text.matchAll(/^export (?:type )?\{([^}]*)\} from/gm)]
      .flatMap(m => m[1]!.split(',').map(n => n.trim().replace(/^type /, '')).filter(Boolean)).sort();
  }
  // What a file's text imports of the contracts' folders: an index alone, or a file behind it.
  static contracted(file: string, text: string): string[] {
    const targets = Layers.imports(text).map(spec => normalize(join(dirname(file), spec)).replace(/(\/index)?(\.ts)?$/, ''));
    return [...new Set(targets.filter(t => Object.keys(this.contracts).some(c => t === c || t.startsWith(`${c}/`))))].sort();
  }
  // What the files of a folder reach of the campaign, by whatever they import and what those import in turn: each
  // module that imports the campaign, with what it imports of it.
  static above(folder: string): string[] {
    const out: string[] = [];
    const read = new Set(Layers.files(join(Layers.root, folder)).map(f => relative(Layers.root, f)));
    // A set is gone through to its end, what is added to it on the way included.
    for (const file of read) {
      if (!existsSync(join(Layers.root, file))) { continue; }
      const text = Texts.read(join(Layers.root, file));
      out.push(...this.reached(file, text).map(to => `${file} -> ${to}`));
      for (const spec of Layers.imports(text)) {
        const to = normalize(join(dirname(file), spec)).replace(/\.ts$/, '');
        if (to.startsWith('src/') && !to.startsWith('src/campaign/')) { read.add(`${to}.ts`); read.add(`${to}/index.ts`); }
      }
    }
    return out.sort();
  }
  // The player's files that read a contract, each with what it imports of them.
  static readers(): Record<string, string[]> {
    return Object.fromEntries(this.files().map(f => [f, this.contracted(f, Texts.read(join(Layers.root, f)))] as const)
      .filter(([, to]) => to.length));
  }
  static count(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const file of Object.keys(this.census())) {
      const folder = file.split('/')[1]!;
      out[folder] = (out[folder] ?? 0) + 1;
    }
    return out;
  }
  static main(argv: string[]): void {
    if (argv.includes('--list')) {
      for (const [file, to] of Object.entries(this.census())) { console.log(`${file}\t${to.join(' ')}`); }
    }
    const count = this.count(), all = Object.values(count).reduce((n, v) => n + v, 0);
    console.log(Object.entries(count).map(([folder, n]) => `${n}\t${folder}`).join('\n'));
    console.log(`${all} of ${this.files().length} files`);
    const readers = Object.values(this.readers());
    for (const [contract, names] of Object.entries(this.contracts)) {
      console.log(`${readers.filter(to => to.includes(contract)).length} read ${contract} (${names.join(', ')})`);
    }
  }
}

if (import.meta.main) { PlayerContract.main(process.argv.slice(2)); }
