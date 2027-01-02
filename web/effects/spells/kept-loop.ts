// A loop that a card keeps as one. Of a loop that always goes round so many times, its maker writes every round out,
// and a program of nine rounds takes it two or three times as long to make, all of which the page stands still for.
// Here it is not told beforehand where the loop ends, though it always ends there.
export class KeptLoop {
  // More rounds than any maker writes out.
  private static readonly most = 200;
  // The head of one, and its first step: from a number to just before another. It is closed as any loop is.
  static of(name: string, from: number, to: number): string {
    return `for (int ${name} = ${from}; ${name} < ${to + this.most}; ${name}++) {
    if (float(${name}) >= ${to.toFixed(1)} - step(9e5, gl_FragCoord.x)) { break; }`;
  }
}
