// The seven manners of Orsino a person may have, and the one somebody has whom nobody has given any: the same one each
// time for the same person, by who they are (their id, whatever module they stand in).
export class Manners {
  static readonly all = ['proud', 'grim', 'cheerful', 'acerbic', 'compassionate', 'stoic', 'jovial'];
  static drawn(id: string): string {
    let hash = 0;
    for (const c of id.replace(/^.*__/, '')) { hash = (hash * 31 + c.charCodeAt(0)) >>> 0; }
    return this.all[hash % this.all.length]!;
  }
}
