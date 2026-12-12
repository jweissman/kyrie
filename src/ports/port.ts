// A port the runtime declares and is given, never imports (OR-7212: the rules a pure leaf; OR-8593: the campaign's
// realiser): what it asks of the layers above it, each narrow and owned by the layer that asks, filled from above (the
// setting at a composition root, the resolver as it loads). Asked of before it is given, it says what it is and who
// gives it. Here beneath the rules and the campaign both, so that the composition root (src/Kyrie.ts) may give one
// without reaching the runtime's folders.
export class Port<T> {
  private value?: T;
  constructor(private readonly what: string, private readonly giver: string) {}
  provide(value: T): void { this.value = value; }
  // What it holds now, or none: for a fixture that stands in for a while and gives back what was there.
  provided(): T | undefined { return this.value; }
  get given(): T {
    if (this.value === undefined) { throw new Error(`The runtime was asked of ${this.what} before it was given: ${this.giver}`); }
    return this.value;
  }
}
