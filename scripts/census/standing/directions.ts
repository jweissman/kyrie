// Where a line sends the company in plain words (standing-words.ts, nowhere): "ask at the inn", "a notice by the
// well", "or by the chain". A sentence that gives the place by its reference ({house}) is ToldNames' to hold, and is
// not read here; nor are plain words that send nobody ("the inn's smoke goes over its roof").
export interface Direction { noun: string; text: string }
export class Directions {
  static readonly nouns = 'inn|tavern|alehouse|taproom|shop|store|shrine|market|well|smithy|forge|mill|ferry|gate|ladder|'
    + 'rope|chain|stairs?|door|hatch|lever|winch|boat|bridge|notice|board|landing|barn|cellar|tower|post';
  private static readonly frames = [
    new RegExp(`\\b(?:ask|try|enquire|inquire|knock|call|go|see|read|wait|sleep)\\b(?: (?!the\\b)\\w+){0,2} `
      + `(?:at|by|on|to|in|down|up) the (?:\\w+ )?(${Directions.nouns})\\b`, 'gi'),
    new RegExp(`\\b(notice|bill|board) (?:is )?(?:nailed |pinned )?(?:by|on|at|to) the\\b`, 'gi'),
    new RegExp(`\\bor by the (?:\\w+ )?(${Directions.nouns})\\b`, 'gi')];
  static of(text: string): Direction[] {
    return text.split(/(?<=[.!?]['’]?)\s+/).filter(s => !s.includes('{')).flatMap(s => this.frames.flatMap(f =>
      [...s.matchAll(f)].map(m => ({ noun: m[1]!.toLowerCase(), text: s }))));
  }
}
