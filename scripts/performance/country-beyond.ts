#!/usr/bin/env bun
// How often the reference lives and the walks cross a march (the owner, 1 December: "crossing to the country beyond is
// an artifact of when stories were separate countries … understand whether the country beyond is needed at all";
// doc/architecture/perf/country-beyond-1201.md). Measures, changes nothing: the
// world gate's own walkers are run as they run (the census walks, the leads' forty first hours, the five-expedition
// lives), every life they begin caught as it is begun, and each read after: the march-stones it stood at, the countries
// beyond it had drawn, the provinces it entered, and how far into the life it first stood at a march-stone.
//   bun scripts/performance/country-beyond.ts [walks,leads,lives]
import '../../src/boot/preload';
import { PlayTool } from '../../src/cli/play-tool';
import type { PlaySession } from '../../src/session/play-session';
import { WorldGrid } from '../../src/world/world-grid';
import { Countries } from '../../src/world/countries';
import { Provinces } from '../../src/world/provinces';
import { BoredomCensus } from '../boredom-census';
import { QuantityWalks } from '../quantity/walks';
import { QuantityLeads } from '../quantity/leads';
import { QuantityExpeditions } from '../quantity/expeditions';

interface Crossed { life: string; moves: number; hours: number; edges: string[]; countries: string[];
  provinces: string[]; first: number | null }

export class CountryBeyond {
  static readonly caught: PlaySession[] = [];
  static start = PlayTool.start.bind(PlayTool);
  static async started(...args: Parameters<typeof PlayTool.start>): ReturnType<typeof PlayTool.start> {
    const got = await this.start(...args);
    this.caught.push(got.journey.session);
    return got;
  }
  static catch(): void { PlayTool.start = this.started.bind(this); }
  // Each life read as soon as its walker is done with it, said, and let go: forty lives held at once outgrow a slot.
  static take(out: Crossed[], name: string, from: number): void {
    const lives = this.caught.splice(from);
    lives.forEach((s, i) => {
      const read = this.read(`${name}${lives.length > 1 ? ` #${i + 1}` : ''}`, s);
      out.push(read);
      console.log(JSON.stringify(read));
    });
  }
  static edge(room: string): boolean { return /__edge_(north|east|south|west)$/.test(room); }
  static read(life: string, s: PlaySession): Crossed {
    const c = s.campaign, w = c.world;
    const been = w.related('been').filter(r => r.args[0] === 'party').map(r => r.args[1]!);
    const at = c.history.findIndex(e => /^go\(/.test(e.action) && this.edge(e.action.split(',').at(-1)!.replace(')', '')));
    return { life, moves: c.history.length, hours: Math.round(BoredomCensus.minutes(s) / 6) / 10,
      edges: [...new Set(been.filter(r => this.edge(r)))],
      countries: c.installed.filter(id => id !== 'region' && WorldGrid.at(id)),
      provinces: Countries.provinces.filter(p => c.installed.includes(Provinces.install(p.id))).map(p => p.id),
      first: at < 0 ? null : at };
  }
  static async run(groups: string[]): Promise<Crossed[]> {
    this.catch();
    const out: Crossed[] = [];
    if (groups.includes('walks')) {
      let from = this.caught.length;
      await QuantityWalks.golden(); this.take(out, 'golden walk', from);
      for (const seed of ['iscoed', 'a1', 'thorn']) {
        from = this.caught.length; await QuantityWalks.gold(seed); this.take(out, `gold-follower ${seed}`, from);
      }
    }
    if (groups.includes('leads')) {
      for (const calling of QuantityLeads.callings) {
        for (const origin of QuantityLeads.origins) {
          const from = this.caught.length;
          await QuantityLeads.one(calling, origin);
          this.take(out, `leads ${calling} ${origin} (led, wandered)`, from);
        }
      }
    }
    if (groups.includes('lives')) {
      for (const seed of QuantityExpeditions.seeds) {
        const from = this.caught.length;
        await QuantityExpeditions.lives([seed]);
        this.take(out, `five expeditions ${seed}`, from);
      }
    }
    return out;
  }
}

if (import.meta.main) {
  const groups = (process.argv[2] ?? 'walks,leads,lives').split(',');
  await CountryBeyond.run(groups);
}
