// An aim's own words, as whatever names it says them (Objective … "…"): its first clause, whether a sentence of it bids
// something done, and the words that finish "You mean to…" of a company that follows it (ObservationText.label).
export class AimWords {
  // Its first clause: what the aim is, before what it says of it. A comma or a point within a number ends no clause
  // ("Follow your aim to keep 9", of 9,000 coin: OR-12953).
  static title(aim: string): string {
    return /^(?:[^,;:.!?]|(?<=\d)[,.:](?=\d))+/.exec(aim)?.[0]?.trim() ?? aim;
  }
  // Whether a sentence leads with what to do: its first word one of the verbs an aim bids by. A closed list, as the
  // articles are: a name leads as a verb does ("Linnet Pennard is in labour", "Slay Avarrax"), and an aim whose verb
  // is not known is said by taking it up, never by its words as a statement.
  static doing(sentence: string): boolean {
    return this.verbs.has(sentence.split(/\s+/)[0]!.toLowerCase());
  }
  static readonly verbs = new Set(['answer', 'ask', 'be', 'beg', 'bring', 'burn', 'buy', 'call', 'carry', 'catch',
    'claim', 'clear', 'climb', 'come', 'cross', 'cut', 'deal', 'decide', 'defend', 'deliver', 'dig', 'do', 'draw', 'drive',
    'earn', 'escape', 'feed', 'fetch', 'find', 'follow', 'free', 'get', 'give', 'go', 'guard', 'have', 'hear', 'help',
    'hire', 'hold', 'hunt', 'investigate', 'join', 'keep', 'kill', 'lay', 'lead', 'learn', 'leave', 'lie', 'lift',
    'light', 'listen', 'look', 'make', 'meet', 'mend', 'move', 'open', 'pay', 'pick', 'play', 'plead', 'prise',
    'protect', 'prove', 'put', 'quiet', 'reach', 'read', 'recover', 'rescue', 'rest', 'return', 'ride', 'ring', 'run',
    'save', 'search', 'see', 'seek', 'sell', 'send', 'set', 'settle', 'show', 'shut', 'slay', 'sleep', 'smoke',
    'spare', 'speak', 'spring', 'stand', 'stay', 'steal', 'stop', 'swim', 'take', 'talk', 'taste', 'tell', 'test',
    'throw', 'track', 'turn', 'visit', 'wait', 'wake', 'walk', 'warn', 'watch', 'win', 'work', 'write']);
  // What whoever follows it means to do: "go through the broken wall of the founder's vault into the old workings". One
  // that says only how things stand is seen to.
  static meant(aim: string): string {
    const bids = aim.split(/(?<=[.!?])\s+/).find(s => this.doing(s)), said = this.title(bids ?? aim);
    return `${bids ? '' : 'see to this: '}${said.charAt(0).toLowerCase()}${said.slice(1)}`;
  }
}
