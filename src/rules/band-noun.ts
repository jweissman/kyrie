// One of a band by the band's own words: "the three Ebb cask-haulers", an Ebb cask-hauler; "two hard-faced men with
// cudgels", a hard-faced man; "a crew of Masons", a Mason. None where its words name no one of it ("the crowd"). By
// this one of them is numbered in a fight ("Footpad 2": Cast), told of after it ("the footpad": BandNames) and painted.
export class BandNoun {
  static one(label: string): string | undefined {
    const words = label.split(/, | who | whose | that /)[0]!.replace(/^(?:the|a|an) /i, '').replace(this.count, '')
      .replace(/^(?:crew|band|pair|gang|party|handful|company) of (?:the )?/i, '').replace(this.count, '')
      .replace(/ (?:of|from|on|in|at|under|by|with|out|off|assigned|sent|feeding|filing) .*$/, '').split(' ');
    const last = words.at(-1) ?? '', single = this.single(last);
    return single ? [...words.slice(0, -1), single].join(' ') : undefined;
  }
  // Whether a band is named by how many it is ("two footpads").
  static counted(label: string): boolean { return this.count.test(label); }
  private static readonly count = /^(?:two|three|four|five|six|seven|eight|nine|ten|\d+) /i;
  private static single(last: string): string | undefined {
    return /men$/.test(last) ? last.replace(/men$/, 'man') : /brethren$/i.test(last) ? last.replace(/rethren$/, 'rother')
      : /ies$/.test(last) ? last.replace(/ies$/, 'y') : /(?:ches|shes|sses|xes)$/.test(last) ? last.slice(0, -2)
        : /[^s]s$/.test(last) ? last.slice(0, -1) : undefined;
  }
}
