#!/usr/bin/env bun
// The knowledge boundary's one door (OR-527; platform-separation.md, the trust thread, point 3, adopted by the owner
// on 25 November): only the projector reads the authoritative world for what the company knows and perceives
// (src/presentation/knowing.ts, with the parts the manifest names), and the player (every folder of its layer), the
// page and the terminal read what it gives them. Every other read of the world as it is, from those layers, is
// counted here by file and by kind, and each count may only fall (test/small/knowledge-door, against ratchets.json):
//   world      the campaign's world reached for (`campaign.world`, `c.world`, `context.world`)
//   facts      a world asked a question (`world.test(…)`, `w.related(…)`, `world.one(…)`)
//   creatures  the creature store read (`tickState.creatures`, `readout.creatures`)
//   rules      the module's rules read back (`module.rules`, `.observations`, `.pursuits`, `.relations`)
// Comments are not counted. A fall is written back with --write so that the count holds the gain.
//   bun scripts/knowledge-door.ts [--write] [--kinds]
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Glob } from 'bun';
import { Ratchets } from './ratchet-ledger';
import { KnowledgeRatchets } from './knowledge-ratchets';
import { Layers } from './layers';

export type DoorKind = 'world' | 'facts' | 'creatures' | 'rules';
export type DoorCounts = Record<string, Partial<Record<DoorKind, number>>>;
export interface DoorFile {
  about: string;
  // The projector and its parts, and the diagnostic tools, whose reads are the door's own: by file, why.
  manifest: Record<string, string>;
  // The exported calls through which what the company knows and perceives crosses into the player layer.
  crossing: string[];
  counts: DoorCounts;
}
export class KnowledgeDoor {
  static readonly file = 'ratchets.json';
  // The player layer, every folder of it as scripts/layers.ts places them (session, presentation, ui, frame,
  // narrative, creation: OR-8610), the terminal's client parts and the page. It had been presentation and ui alone,
  // so that a reading moved to narrative left the count without being mended.
  static readonly scope = ['src/cli/runner*.ts', 'src/cli/play-*.ts', 'src/cli/playtext.ts', 'web/**/*.{ts,tsx}'];
  // Readings the runtime makes only for the screen, counted as the player layer's (OR-8610): each sits beneath the
  // player so that the screen and the narrator ask it one way (test/small/cycles), and only the player layer and the
  // clients import it (test/small/knowledge-door holds that). Its reads are counted at its own file, the one place
  // every screen that asks it reaches the world through.
  static readonly forScreen: Record<string, string> = {
    'src/campaign/night-sky.ts': 'the night sky as the company reads it, for the sky instrument and the night\'s telling',
    'src/campaign/place-shelter.ts': 'a place\'s shelter, for the narrator and the tellings',
    'src/campaign/valuable.ts': 'whether a thing is a treasure, for the projector and what is owed the company',
  };
  static files(root = '.'): string[] {
    const player = [...new Glob('src/*/**/*.ts').scanSync(root)].filter(f => Layers.of(f) === 'player');
    const clients = this.scope.flatMap(g => [...new Glob(g).scanSync(root)]);
    return [...new Set([...player, ...Object.keys(this.forScreen), ...clients])].sort();
  }
  static readonly kinds: Record<DoorKind, RegExp> = {
    world: /\b(?:campaign|c|context)\.world\b(?!\s*[(:])/g,
    facts: /\b(?:world|w)\.(?:test|one|related|relatedTo|relates|measured|measuresOf|of|number|apply)\(/g,
    creatures: /\b(?:tickState|readout)\.creatures\b/g,
    rules: /\bmodule\.(?:rules|observations|pursuits|relations)\b/g,
  };
  static read(root = '.'): DoorFile {
    const manifest = {
      'src/presentation/knowing.ts': 'the one knowledge projector',
      'src/presentation/player-view.ts': 'perceived state',
      'src/presentation/perceived-parts.ts': 'perceived state, part by part (OR-8596)',
      'src/presentation/player-revision.ts': 'the one projected revision',
      'src/presentation/company-knowledge.ts': 'what the company knows',
      'src/presentation/company-map.ts': 'what the company remembers',
      'src/presentation/outcome.ts': 'what an action foretells',
      'src/presentation/bonds-shown.ts': 'bonds derived by the projector',
      'src/presentation/campaign-reading.ts': 'the revision cache identity',
      'src/presentation/company-lodging.ts': 'lodging projection',
      'src/presentation/company-senses.ts': 'perceived company senses',
      'src/presentation/known-country.ts': 'projected country knowledge',
      'src/presentation/presence.ts': 'projected presence',
      'src/presentation/telling.ts': 'projected telling and moved consequences',
      'src/presentation/known-ways.ts': 'projected known ways',
      'web/engine/kept-game.ts': 'kept player revision persistence',
      'src/cli/runner-fidelity.ts': 'promise-fidelity replay instrumentation',
    };
    // The calls the projection crosses by (kept from the census of OR-527 when its JSON became generated).
    const crossing = [
      "Knowing.of(campaign): the projection of one player revision (here, present, inView, visited, marvels, knows, foresees, taught, teaches); Knowing.here(campaign), where the company stands, for what works the rows out",
      "PlayerView.observe(campaign): what is perceived now (the snapshot)",
      "PlayerView.chronicle(campaign): what has happened, as the company has it",
      "PlayerFrame.of(campaign): the rows, legal by the runtime and worded and warranted by the projection",
      "CompanyKnowledge.of(campaign, actor, labels): what was learnt",
      "CompanyMap.of(campaign, actor, travel): the places remembered and the ways known",
      "KnownCountry.of(world, actor): what the company knows of the country, for its map and its journeys (told, sighted, directions, looked, wayfinding, aimed)",
      "CompanySenses (capable, standing, passages, acquainted, toldAt, family, label, noticer, growing, observations): what the company perceives of itself and about it, for the narrator and the glance's perception",
      "PlayerFrame.knowing: the revision's projection, as the frame's consumers read it",
      "BondsShown.of(campaign): whom the company holds a bond with, for the book's bonds on the character's page (Screen.bonds)",
    ];
    return { about: 'knowledge reads held by ratchets.json', manifest, crossing,
      counts: KnowledgeRatchets.counts(Ratchets.read(join(root, 'ratchets.json'))) };
  }
  // Each file's reads outside comments, by kind: "src/presentation/glance.ts" → { world: 12, facts: 3 }.
  static count(root = '.', manifest = this.read(root).manifest): DoorCounts {
    const out: DoorCounts = {};
    for (const f of this.files(root).filter(f => !(f in manifest))) {
      const lines = readFileSync(`${root}/${f}`, 'utf8').split('\n').filter(l => !l.trim().startsWith('//'));
      const counts: Partial<Record<DoorKind, number>> = {};
      for (const [kind, re] of Object.entries(this.kinds) as [DoorKind, RegExp][]) {
        const n = lines.reduce((a, l) => a + [...l.matchAll(re)].length, 0);
        if (n) { counts[kind] = n; }
      }
      if (Object.keys(counts).length) { out[f] = counts; }
    }
    return out;
  }
  // Who imports a reading made for the screen from beneath the player layer, as "importer -> reading": none may, or
  // it is no longer the screen's alone and its reads leave the door's count.
  static beneath(root = '.'): string[] {
    const sources = [...new Glob('{src,web/engine}/**/*.{ts,tsx}').scanSync(root)];
    return Object.keys(this.forScreen).flatMap(reading => {
      const name = reading.replace(/^.*\//, '').replace(/\.ts$/, ''), importing = new RegExp(`from '[./]*(?:campaign/)?${name}'`);
      return sources.filter(f => f !== reading && !(f in this.forScreen) && !['player', 'client'].includes(Layers.of(f) ?? '')
        && importing.test(readFileSync(`${root}/${f}`, 'utf8'))).map(f => `${f} -> ${reading}`);
    });
  }
  static total(counts: DoorCounts, kind?: DoorKind): number {
    return Object.values(counts).reduce((a, c) => a + Object.entries(c)
      .filter(([k]) => !kind || k === kind).reduce((b, [, n]) => b + n, 0), 0);
  }
  static main(args: string[]): number {
    const kept = this.read(), counts = this.count('.', kept.manifest);
    if (args.includes('--kinds') || !args.includes('--write')) {
      for (const [f, c] of Object.entries(counts)) {
        console.log(`${String(this.total({ [f]: c })).padStart(4)}  ${f}  ${JSON.stringify(c)}`);
      }
    }
    const by = (Object.keys(this.kinds) as DoorKind[]).map(k => `${k} ${this.total(counts, k)}`).join(', ');
    console.log(`outside the door: ${this.total(counts)} (${by}); was ${this.total(kept.counts)}`);
    if (args.includes('--write')) {
      Ratchets.update(KnowledgeRatchets.improvements(Ratchets.read('ratchets.json'), counts));
      console.log('written: ratchets.json');
    }
    return 0;
  }
}

if (import.meta.main) { process.exit(KnowledgeDoor.main(process.argv.slice(2))); }
