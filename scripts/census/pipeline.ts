// The parts the content pipelines share (the owner, 17 December: "a content pipeline … for spells, monsters, gear etc";
// item-pipeline, spell-pipeline, creature-pipeline, content-flow): a kind of content read stage by stage, each stage's
// count a ratchet that only rises, and the kinds stuck before each stage, which is the queue a content builder reads.
export interface Staged<S extends string> {
  id: string; name: string; group: string; stages: S[];
  // The reason it lacks each stage it has not reached, in a few words; none for a stage the census cannot read for it.
  why: Partial<Record<S, string>>;
}
// A pipeline's stages in order, the first being defined, and the stage each is read after (useful after placed):
// a kind is stuck before a stage it lacks once it has the one before it.
export interface Flow<S extends string> { stages: readonly S[]; after: Partial<Record<S, S>> }
export class Pipeline {
  static counts<S extends string>(stages: readonly S[], readings: readonly { stages: S[] }[]): Record<S, number> {
    return Object.fromEntries(stages.map(s => [s, readings.filter(r => r.stages.includes(s)).length])) as
      Record<S, number>;
  }
  // Each count as a ratchet that only rises (ratchets.json's <prefix>.<stage>).
  static rising(prefix: string, counts: Record<string, number>): Record<string, { direction: 'max'; value: number }> {
    return Object.fromEntries(Object.entries(counts).map(([stage, value]) =>
      [`${prefix}.${stage}`, { direction: 'max' as const, value }]));
  }
  // The stages a kind is stuck before: each it lacks whose earlier stage it has.
  static stuck<S extends string>(flow: Flow<S>, reading: { stages: S[] }): S[] {
    return flow.stages.filter(s => !reading.stages.includes(s)
      && (!flow.after[s] || reading.stages.includes(flow.after[s])));
  }
  // A table of counts: a row for each group and one for all, a column for each stage, then for each way named.
  static table<R extends { group: string }>(readings: readonly R[], stages: readonly string[], ways: readonly string[],
    has: (r: R, column: string) => boolean): string {
    const groups = [...new Set(readings.map(r => r.group))], wide = Math.max(12, ...groups.map(g => g.length + 1));
    const columns = [...stages.slice(1).map(name => ({ name, width: 11 })),
      ...ways.map(name => ({ name, width: Math.max(8, name.length + 1) }))];
    const rows = [...groups.map(g => [g, readings.filter(r => r.group === g)] as const), ['all', readings] as const];
    const head = this.line([''.padEnd(wide), stages[0]!], columns.map(c => c.name.padStart(c.width)), stages.length - 1);
    return [head, ...rows.map(([label, rs]) => this.line([label.padEnd(wide), String(rs.length)],
      columns.map(c => String(rs.filter(r => has(r, c.name)).length).padStart(c.width)), stages.length - 1))].join('\n');
  }
  // A row: its label and first count, its stages, then its ways past a bar.
  private static line([label, first]: [string, string], cells: string[], stages: number): string {
    return `${label} ${first.padStart(7)}${cells.slice(0, stages).join('')}`
      + (cells.length > stages ? `  |${cells.slice(stages).join('')}` : '');
  }
  // The negative space: for each stage, the count of kinds stuck before it and the first few, each with its reason. A
  // kind the census cannot read a stage for is counted apart and not listed.
  static queue<S extends string>(flow: Flow<S>, readings: readonly Staged<S>[], limit = 10): string {
    const out: string[] = [];
    for (const stage of flow.stages.slice(1)) {
      const stuck = readings.filter(r => this.stuck(flow, r).includes(stage)), read = stuck.filter(r => r.why[stage]);
      if (!stuck.length) { continue; }
      const unread = stuck.length - read.length;
      out.push(`  not ${stage}: ${read.length}${unread ? `, and ${unread} it cannot be read for` : ''}`);
      for (const r of read.slice(0, limit)) { out.push(`    ${r.group.padEnd(12)} ${r.id.padEnd(28)} ${r.why[stage]}`); }
    }
    return out.join('\n');
  }
}
