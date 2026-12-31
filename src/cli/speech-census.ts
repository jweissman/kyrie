import type { Module, Operator } from 'kyr-lang';

// The speech census (OR-9500; the owner, 21 December: "I'd rather expand conversation to handle multiple speakers than
// have conversation that isn't semantically conversation in the engine!"). Each act of a module whose words address a
// person (asking, telling, offering them something) and that is not said in their talk: neither a Topic nor spoken
// with them (a Speaker, or a word of the rules said to whoever it binds: Operator.addressee). Such an act is dialogue
// narrativized: what is said to someone, done as a deed of the place. Opening and leaving a talk are the talk itself,
// and are not counted; an act that must stay outside a talk says why (kept). test/consequence-census holds the count
// on s0 as a ratchet that only falls.
export interface Addressed { id: string; label: string; kernel: boolean; kept?: string }
export class SpeechCensus {
  // Words said to someone, as an act's label opens: "Ask Wenna how to get out", "Tell {companion} not to wait".
  static readonly address = new RegExp(`^(${['Ask', 'Tell', 'Offer', 'Beg', 'Plead', 'Promise', 'Warn', 'Thank', 'Persuade',
    'Urge', 'Bargain', 'Invite', 'Greet', 'Remind', 'Implore', 'Answer', 'Reassure', 'Apologi[sz]e', 'Insist', 'Accuse',
    'Convince', 'Call to'].join('|')})\\b`);
  // The talk's own frame, not something said within it.
  static readonly frame: ReadonlySet<string> = new Set(['talk_to', 'take_leave']);
  // The rules' acts that stay outside a talk, each with why.
  static readonly kept: Readonly<Record<string, string>> = {
    hold_here: 'an order to one who has joined stands on their own page, not in a talk (Services.orders)',
    part_with: 'as hold_here: the company parts with them on their own page (Services.orders)',
    pay_off: 'as part_with, of one on a share (Services.orders)',
    talk_round: 'said before a danger where it stands (OR-8662): no talk is held with a band that bars the way',
    face_down: 'said before a danger where it stands (OR-8662): no talk is held with a band that bars the way',
    pass_off: 'said before a danger where it stands (OR-8662): no talk is held with a band that bars the way',
  };
  // The authored acts that stay outside a talk (OR-9641), by their name within their module (whatever the namespace
  // their installation gives it), each with why.
  static readonly keptAuthored: Readonly<Record<string, string>> = {
    parley: 'called across to the band watching the way in (OR-8662): no talk is held with them until they let you by',
    talk_toll: 'said before the band that holds the road (OR-8662): no talk is held with a band that bars the way',
  };
  // Every act of the module that addresses someone outside their talk, the rules' own (kernel) and the authored.
  static census(module: Pick<Module, 'actions'>): Addressed[] {
    return module.actions.filter(a => this.outside(a)).map(a => ({ id: a.id, label: a.name,
      kernel: !a.id.includes('__'), ...this.why(a.id) ? { kept: this.why(a.id) } : {} }));
  }
  private static why(id: string): string | undefined {
    return id.includes('__') ? this.keptAuthored[id.slice(id.lastIndexOf('__') + 2)] : this.kept[id];
  }
  // What the ratchet counts: those addressed outside a talk with no reason given.
  static counted(module: Pick<Module, 'actions'>): Addressed[] { return this.census(module).filter(a => !a.kept); }
  private static outside(a: Operator): boolean {
    return !a.topic && !a.speaker && !a.addressee && !a.recalls && !this.frame.has(a.schema ?? a.id)
      && this.address.test(a.name);
  }
}
