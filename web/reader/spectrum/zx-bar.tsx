// A fighter's bar as the machine draws it: what is left of whoever is hurt (part, 0 to 1; none of one who is whole),
// and in active time how near they are to acting (ready, of eight). said: how hurt, to a reader, where no word of it
// stands beside the bar.
export class ZxBar {
  static View({ part, ready, said }: { part?: number | undefined; ready?: number | undefined; said?: string | undefined }) {
    return <span className="zx-foe-bar" {...said ? { role: 'img', 'aria-label': said } : { 'aria-hidden': true }}>
      {part !== undefined && <i className="zx-left" style={{ width: ZxBar.eighths(8 * part) }} />}
      {ready !== undefined && <i className="zx-ready" style={{ width: ZxBar.eighths(ready) }} />}</span>;
  }
  // A part in steps of an eighth, as the machine draws one by its characters.
  private static eighths(n: number): string { return `${Math.max(0, Math.min(8, Math.round(n))) * 12.5}%`; }
}
