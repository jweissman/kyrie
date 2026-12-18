// The same command twice back to back, by a hand (the owner, 28 November, evening, OR-2226: "the engine itself should
// also reject duplicate back to back commands within a certain timeframe (could be hinted to presentation layer as
// 'this must be long-pressed [again etc]')"). A command from a hand (a press on the page, a pick in the terminal) that
// repeats the act last answered, within `window` of its answer, is refused: a double press, a finger's second tap on
// the page just drawn, Enter struck twice. Unless repeating is meant: the frame says, of the act just done where it is
// offered again, that it is held to be done again (Repeat, the engine's Press: "Long-press again to repeat"), and a
// command sent by that hold says it is meant (again). A command of no hand (a replay, a script, a journey's legs, a
// driver of the page) is never refused, and a command of the session's own (a focus, an aim followed) is no act.
// The window, half a second from the answer: a double press's second comes within the platforms' own double-press
// times (Windows 500 ms, Android 300 ms, iOS about 350 ms; people's own are 100 to 250 ms between the two), and the
// engine answers an act in milliseconds (the quality gate's decision median under 15 ms), so its second arrives some
// 70 to 480 ms after the first's answer; a repeat meant is read first (a reaction is 250 ms at least, a reading
// longer), never inside half a second of what it repeats.
export class RepeatGuard {
  static readonly window = 500;
  static readonly hint = 'Long-press again to repeat';
  // Said by a client that cannot hold (the terminal), where a repeat is refused.
  static readonly said = 'Just done: choose it again in a moment to repeat it.';
  private last?: { command: string; at: number };
  constructor(private readonly clock: () => number = RepeatGuard.now) {}
  static now(): number { return performance.now(); }
  // An act answered: the one a hand's next command is weighed against.
  answered(command: string) { this.last = { command, at: this.clock() }; }
  // A command of the session's own between (a focus, an aim followed): no act, so none a press repeats, and itself
  // never refused (asked to go on twice, a speaker's turns read one by one: Low Water's Isaura, whose second go on
  // had been refused as a double press once a focus was taken for an act answered, OR-10201).
  between() { this.last = undefined; }
  // The act last answered, to be taken back to where the act since is taken back (PlaySession.retract).
  mark() { return this.last; }
  back(last: ReturnType<RepeatGuard['mark']>) { this.last = last; }
  // Whether a hand's command is refused: the act last answered, again, within the window, and not meant.
  refuses(command: string, again = false): boolean {
    return !again && this.last?.command === command && this.clock() - this.last.at < RepeatGuard.window;
  }
  // The act last answered, where it is offered again (offered): what the frame says is held to be done again.
  again(offered: (command: string) => boolean): string | undefined {
    const last = this.last?.command;
    return last && offered(last) ? last : undefined;
  }
}
