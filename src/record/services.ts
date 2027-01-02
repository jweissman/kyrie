// The acts had of somebody for coin or work, by name (TalkFocus sets them apart for trading; TalkOver holds a talk
// open for them).
export class Services {
  // A turn of a talk: something asked of somebody, or an answer given them. Its page is theirs: what they say to it,
  // and what can be said next. What else there is to tell waits for the next act that is none (OneVoice,
  // Outmatched.warned).
  static turn(op: { topic?: unknown; answers?: unknown } | undefined): boolean {
    return !!op && !!(op.topic || op.answers);
  }
  // What is told to one who has joined, and not said in a talk with them: to wait where they are, or that the company
  // parts with them (people.kyr). It stands on their own page (HeroPage), and no page of a place or a talk has it.
  static readonly orders: ReadonlySet<string> = new Set(['hold_here', 'part_with', 'pay_off']);
  // Any order given to one who goes along: these, to come on, and to go their own way.
  static readonly toCompany: ReadonlySet<string> = new Set([...this.orders, 'call_on', 'part_ways', 'send_off']);
  // What is bought of a counter: a thing, a good by the one, and as many of a good as the company lacks (OR-13425).
  static readonly wares: ReadonlySet<string> = new Set(['buy_item', 'buy_goods', 'buy_lot', 'buy_lights']);
  static readonly names: ReadonlySet<string> = new Set(['take_lodging', 'take_lodging_guest', 'take_lodging_on_word',
    'take_lodging_owed', 'settle_bed', 'take_healing', 'work_keep', 'sing_supper', 'sell', 'sell_valuable', 'sell_ware',
    'sell_finds', 'buy_goods', 'buy_lot', 'buy_lights', 'haggle', 'haggle_wares', 'train_member', 'learn_skill', 'learn_spell', 'learn_reward',
    // What a role lets the company do for a keeper, and a keeper for the company (roles.kyr).
    'play_to_room', 'work_trade', 'take_put_by', 'have_hurts_seen', 'ask_worth', 'learn_from',
    // What brings round a house that will not deal with them, beside what it will not sell (OR-13406).
    'pay_last', 'carry_water']);
  // What is done with somebody and not said to them (no Speaker in the rules: test/small/four-asks-what-it-says): a
  // talk opened never does it, so that a row led for one says that it is a talk, and what for (QuestionTitle.toward).
  static readonly done: ReadonlySet<string> = new Set(['take_lodging', 'take_lodging_guest', 'take_lodging_on_word',
    'take_lodging_owed', 'settle_bed', 'work_keep', 'sing_supper', 'sell', 'sell_valuable', 'sell_ware', 'sell_finds',
    'appraise', 'appraise_beyond', ...this.wares, 'haggle_wares', 'play_to_room', 'work_trade', 'train_member',
    'learn_skill', 'learn_spell', 'learn_reward', 'give', 'give_valuable', 'give_back', 'part_ways', ...this.orders]);
  // The words by the way (bonds.kyr's words that warm: DR-522). Said in a talk while it goes on, they are never what
  // it goes on for: with only one of them left to say, the talk is over (TalkOver), and no page is made for it.
  static readonly asides: ReadonlySet<string> = new Set(['praise', 'jest', 'hearten']);
  // What the company has to say or do of its own where somebody is: a thing one of its callings notices there
  // (roles.kyr's show_wrong), and what an old friend wants of them (first-aims.kyrt's tie_help, in whichever module a
  // life's tie is written to).
  static readonly own: ReadonlySet<string> = new Set(['show_wrong', 'tie_help']);
  // The ways with an answer kept back (services.kyr's plead_need, coin_down and press_for: DR-524). "Who is asking?"
  // is a question put to the company, and these are its answers to it: they are the page till one is given.
  static readonly answers: ReadonlySet<string> = new Set(['plead_need', 'coin_down', 'press_for']);
}
