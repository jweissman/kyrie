// A port the rules declare and are given, never import (OR-7212: the rules a pure leaf): what they ask of the layers
// above them, each narrow and owned here, filled from above (the setting at a composition root, the resolver as it
// loads). Asked of before it is given, it says what it is and who gives it.
export class Port<T> {
  private value?: T;
  constructor(private readonly what: string, private readonly giver: string) {}
  provide(value: T): void { this.value = value; }
  // What it holds now, or none: for a fixture that stands in for a while and gives back what was there.
  provided(): T | undefined { return this.value; }
  get given(): T {
    if (this.value === undefined) { throw new Error(`The rules were asked of ${this.what} before it was given: ${this.giver}`); }
    return this.value;
  }
}
