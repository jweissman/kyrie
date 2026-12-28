// A fixed piece of work no change to the game can make faster or slower, read in the same job as the start and set
// under it (Quality.ratio): what a start does most, objects made, keyed and copied, and text written and read back,
// over the same rows every time. The start had been set over a rehearsed fight, which the game's own rules change: over
// 22 December the fight went from about 3 ms to 5 as the SRD's spells came in, and the ratio's fall, 1363 to 718, was
// read as a start made half (OR-7850, closed on it and opened again); the start's own reading had not moved. It imports
// nothing of the engine, and its work is never changed: a change to it is a new measure, its baseline read again.
export class SteadyReckoning {
  static readonly runs = 7;
  static readonly rows = 6000;
  // One run whole; what it comes to is returned, so that none of it can be left out.
  static worked(): number {
    const rows = Array.from({ length: this.rows }, (_, i) => ({ id: `row_${i % 997}_${i}`, kind: i % 13,
      args: [`a${i % 89}`, `b${i % 31}`], held: { at: i * 7 % 4093, said: `The ${i % 211}th of its kind` } }));
    const byKind = new Map<string, typeof rows>();
    for (const r of rows) {
      const key = `${r.kind}/${r.args[0]}`, group = byKind.get(key);
      if (group) { group.push(r); } else { byKind.set(key, [r]); }
    }
    let total = 0;
    for (const [key, group] of byKind) {
      const read = JSON.parse(JSON.stringify(group)) as typeof rows;
      read.sort((a, b) => a.held.at - b.held.at || (a.id < b.id ? -1 : 1));
      for (const r of read) { total += /(\d+)th/.exec(r.held.said)![1]!.length + r.id.length; }
      total += structuredClone(read).length + key.length;
    }
    return total;
  }
  // One run, in milliseconds: read between a walk's turns too (ReckonedBeside).
  static timed(): number {
    const t = performance.now();
    this.worked();
    return performance.now() - t;
  }
  // The median run, warm, in milliseconds.
  static read(): number {
    for (let i = 0; i < this.runs; i++) { this.worked(); }
    const times = Array.from({ length: this.runs }, this.timed.bind(this));
    return Math.round(times.sort((a, b) => a - b)[Math.floor(this.runs / 2)]! * 100) / 100;
  }
}

if (import.meta.main) { console.log(SteadyReckoning.read()); }
