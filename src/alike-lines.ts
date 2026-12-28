import { Counted } from './counted';

// Lines told alike of several of one kind, said once in the plural (the lead's look at play-1204's fight sheet: "The
// banshee squares up to Naivara, to strike again and again." three times over, once the band's members were said by
// their kind rather than by their place in it, OR-7456): "The banshees square up to Naivara, to strike again and
// again." A line said once, or one whose subject is not "The <kind> <verb>s", is left as it is.
export class AlikeLines {
  static said(lines: readonly string[]): string[] {
    const counts = new Map<string, number>();
    for (const l of lines) { counts.set(l, (counts.get(l) ?? 0) + 1); }
    const out: string[] = [];
    for (const l of lines) {
      if (out.includes(l) || out.includes(this.plural(l))) { continue; }
      out.push((counts.get(l) ?? 1) > 1 ? this.plural(l) : l);
    }
    return out;
  }
  // "The great rat bites Wenna." → "The great rats bite Wenna."; none such, the line as it is.
  static plural(line: string): string {
    const m = /^The ([a-z][a-z' -]*?) ([a-z]+?)(ies|sses|shes|ches|xes|oes|s) (.*)$/.exec(line);
    if (!m) { return line; }
    const [, kind, stem, end, rest] = m as unknown as [string, string, string, string, string];
    const verb = end === 'ies' ? `${stem}y` : end === 's' ? stem : `${stem}${end.slice(0, -2)}`;
    // And what is said of it in the line is of them: "The pseudodragons paw the ground, gathering itself to charge"
    // (OR-12981).
    return `The ${Counted.plural(kind)} ${verb} ${rest.replace(/\bitself\b/g, 'themselves').replace(/\bits\b/g, 'their')}`;
  }
}
