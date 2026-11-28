import { writeFileSync } from 'node:fs';
import type { Snapshot } from './read';
import { HealthScoreModel } from './score';

// The README's health shield, a shields.io endpoint (https://shields.io/badges/endpoint-badge): the headline when it
// is verified, "unverified" when it is not (never the provisional number), and the world-start penalty beside it.
// The nightly's quality job writes it and its badge job pushes it to the badges branch; the night's greenness never
// waits on it (the owner).
export interface Shield { schemaVersion: 1; label: string; message: string; color: string }

export class HealthShield {
  static readonly bands: [number, string][] = [[80, 'brightgreen'], [60, 'yellow'], [40, 'orange'], [0, 'red']];
  static of(snapshot: Snapshot): Shield {
    const s = snapshot.components;
    const color = !s.verified ? 'lightgrey' : this.bands.find(([floor]) => s.headline >= floor)![1];
    const message = `${s.verified ? this.number(s.headline) : 'unverified'} · ${HealthScoreModel.said(s.start)}`;
    return { schemaVersion: 1, label: 'health', message, color };
  }
  static number(n: number): string { return n.toFixed(2).replace(/\.?0+$/, ''); }
  static write(path: string, snapshot: Snapshot): void {
    writeFileSync(path, `${JSON.stringify(this.of(snapshot))}\n`);
  }
}
