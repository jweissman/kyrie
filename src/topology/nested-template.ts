import { Template } from 'deem';

// A template that counts how far one is drawn inside another, so that one that goes into itself without end is refused
// by its name.
export class NestedTemplate extends Template {
  static readonly most = 40;
  private static within: string[] = [];
  static begin(): void { this.within = []; }
  override assembleProperties(options: Parameters<Template['assembleProperties']>[0] = {}):
  ReturnType<Template['assembleProperties']> {
    const { within, most } = NestedTemplate;
    if (within.length >= most) {
      const round = within.slice(within.lastIndexOf(this.type));
      throw new Error(`${this.type} goes into itself without end (${[...round, this.type].join(', in it ')}):`
        + ' hand down how much further it may go, and have a table of what ends for when that is nothing');
    }
    within.push(this.type);
    try { return super.assembleProperties(options); } finally { within.pop(); }
  }
}
