// A life nobody chose, set out with at once, is told first who it is: whoever took "A new life, at once" had learnt
// that they were Mabel, a warrior, fifty presses in, from her own page (impatient-presser-v3-10, P52; OR-13013). Said
// with why the company came, on the opening's first page, and by the page shown while the world is made as by the
// opening after it (LoadingPage.opening, EngineCreation.introduced). So is whoever pressed "Set out now" on a step of
// creation before the name's; of a life made to its end nothing, its name being just given.
export class WhoYouAre {
  static line(name: string, calling: string): string {
    return `You are ${name}, ${/^[aeiou]/i.test(calling) ? 'an' : 'a'} ${calling.toLowerCase()}.`;
  }
  static beats(beats: readonly string[], unmet?: string): string[] {
    return unmet && beats.length ? [`${unmet} ${beats[0]!}`, ...beats.slice(1)] : [...beats];
  }
}
