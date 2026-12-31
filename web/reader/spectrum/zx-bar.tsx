// A fighter's bar as the machine draws it: what is left of whoever is hurt (part, 0 to 1), in steps of an eighth, as the
// machine draws one by its characters. said: how hurt, to a reader, whom the bar tells nothing.
export class ZxBar {
  static View({ part, said }: { part: number; said?: string | undefined }) {
    const width = `${Math.max(0, Math.min(8, Math.round(8 * part))) * 12.5}%`;
    return <span className="zx-foe-bar" {...said ? { role: 'img', 'aria-label': said } : { 'aria-hidden': true }}>
      <i className="zx-left" style={{ width }} /></span>;
  }
}
