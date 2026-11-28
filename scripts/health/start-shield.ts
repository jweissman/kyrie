#!/usr/bin/env bun
// The README's cold-start shield (the owner, 28 November: "a shield in the readme for the cold-state time … red until
// it's less than a second, ideally less than 20 milliseconds"), a shields.io endpoint (https://shields.io/badges/
// endpoint-badge): a new life to its first frame, as the experience gate measured it tonight (QUALITY_READINGS), else
// the CI baseline kept from a night's reading (HealthRead.start). Red at a second or more, amber under a second, green
// under 20 ms; labelled "cold start", never "health". The nightly's quality job writes it and its start-shield job
// pushes it to the badges branch, allowed to fail and gating nothing.
//   bun scripts/health/start-shield.ts <out.json>
import { writeFileSync } from 'node:fs';
import { HealthRead } from './read';
import type { StartReading } from './score';

export interface Shield { schemaVersion: 1; label: string; message: string; color: string }

export class StartShield {
  static readonly label = 'cold start';
  // shields.io's yellow (#dfb317) is the amber.
  static colour(ms: number): string { return ms >= 1000 ? 'red' : ms >= 20 ? 'yellow' : 'brightgreen'; }
  static message(ms: number): string { return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms)} ms`; }
  static of(start: StartReading | null): Shield {
    if (!start) { return { schemaVersion: 1, label: this.label, message: 'no reading', color: 'lightgrey' }; }
    return { schemaVersion: 1, label: this.label, message: this.message(start.ms), color: this.colour(start.ms) };
  }
  static main(args: string[]): number {
    const [out] = args;
    if (!out) { console.error('usage: bun scripts/health/start-shield.ts <out.json>'); return 1; }
    const start = HealthRead.start(), shield = this.of(start);
    writeFileSync(out, `${JSON.stringify(shield)}\n`);
    console.log(`${shield.label}: ${shield.message} (${shield.color}), from ${start?.source ?? 'no reading'}`);
    return 0;
  }
}

if (import.meta.main) { process.exit(StartShield.main(process.argv.slice(2))); }
