import type { Choice } from './choice-list';
import type { Armed } from '../frame/talk-question';

// What a choice asks before it is done (GRAMMAR.md: a grave act asks once): what it cannot undo, or how a fight would
// go; and what it says when chosen once. One rule for every client: the page and the terminal had each read the same
// fields their own way (the page's Act.asks, the terminal's own copy).
export class Grave {
  static asks(c: Pick<Choice, 'grave' | 'marks'>): string | undefined {
    return c.grave ?? c.marks?.find(m => m.ask)?.said;
  }
  // What a choice says when chosen once, whole, as every client prints it (OR-1455: the Spectrum had said it in its own
  // words, without what cannot be undone); none where it does not ask.
  static said(c: Pick<Choice, 'grave' | 'marks'>): string | undefined {
    const asks = this.asks(c);
    return asks ? this.asked(asks, !!c.grave) : undefined;
  }
  // What its row says once it is chosen, where the row has no room for all of it (the telling has: SceneTold.asking).
  static readonly again = 'Choose it again to do it';
  static asked(said: string, grave: boolean): string {
    const whole = `${said.charAt(0).toUpperCase()}${said.slice(1)}${/[.!?]$/.test(said) ? '' : '.'}`;
    return `${whole}${grave ? ' It cannot be undone.' : ''} ${this.again}.`;
  }
  // Whether this row is the one chosen once, as the question says.
  static armed(c: Pick<Choice, 'command'>, question?: { armed?: Armed }): string | undefined {
    return c.command && question?.armed?.command === c.command ? question.armed.said : undefined;
  }
  // What a press on a row sends (OR-2802), the same for every client: a grave act not chosen once is armed (the
  // session's focus:arm, taking no time, read by Focusing.parse), its question then saying it (Question.armed);
  // chosen again, it is done.
  static press(c: Pick<Choice, 'grave' | 'marks' | 'command'>, question?: { armed?: Armed }): string | undefined {
    const command = c.command;
    return command && this.asks(c) && question?.armed?.command !== command ? this.arming(command) : command;
  }
  // The session's command that arms it (Focusing.arm writes the same; test/small/armed-once holds them one).
  static arming(command: string): string { return `focus:arm:${command}`; }
}
