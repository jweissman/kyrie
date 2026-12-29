import { Strangers } from './strangers';
import { Words } from './words';

// What a question led with is called on its row: a short title, whole within the row at a phone's width, its full
// words said when it is asked (the owner's playtest, 25 November: "important questions are long and so become
// elliptical with '...' at the end"). "Talk to Eogan — ask what is out in the country round" is "Eogan: what is out in
// the country round"; one that will not go into the room is its talk ("Talk to Eogan"), the question within it.
export class QuestionTitle {
  // The characters a row holds at 390 pixels, its mark and key beside it (as test/small/label-length counts them).
  static readonly room = 40;
  // Someone asked by what they are, not by the name the talk has for them ("Ask the drover's lad where his drove went",
  // in the talk to Oswy Tolley): the question is the matter, put to whom the talk names.
  private static readonly role =
    /^Ask (?:the|a|an) (?:[\w'’-]+ ){1,3}?(?=(?:who|what|where|when|why|how|whether|if|about) )/;
  // The word that only joins the matter to "Ask": "about" the king-barrow, and "for" the ten coin ("Ask Caw for the
  // ten coin for the corn-store" had been titled "Caw: for the ten coin for the corn-store").
  private static readonly leading = /^(?:about|for) /;
  // The words a matter begins with, straight after "Ask", where nobody is named.
  private static readonly matters = new Set('who what where when why how whether if about for'.split(' '));
  // Whether a row of a place would ask nobody in particular: "Ask whether she would come along", in a taproom of ten
  // (OR-12459). Under the talk itself, whose page names them, it stands as it is.
  private static unnamed(full: string, question: string): boolean {
    return full === question && this.matters.has(question.split(' ')[1] ?? '');
  }
  // Whether a talk led for a question is titled by it (asks): not where the question would not go into the room, and
  // the title is only whom it talks to (OR-12958).
  static put(full: string, talk: string, question: string): { title: string; asks: boolean } {
    const title = this.of(full, talk, question);
    return { title, asks: title !== talk && title !== Words.upper(this.whom(talk) ?? talk) };
  }
  // A talk led for what is done in it and not said ("Sell a silver sanctus-bell", Services.done): its press opens the
  // talk, so it says that it is one, and what for, as a way to a buyer does (Laden). Called by the act alone, it had
  // opened a page whose first row was the same words, lit (OR-13385). Alone where the two are too long for a line.
  static toward(talk: string, act: string): string {
    const who = this.whom(talk), matter = who ? act.replace(this.theirs(who), '') : act;
    const title = `${talk}, to ${matter.charAt(0).toLowerCase()}${matter.slice(1)}`;
    return who && title.length <= this.desk ? title : talk;
  }
  // The characters a row holds where there is room for its title (RowDepth.desk): narrower, its talk is drawn, and
  // what it is for beside it.
  static readonly desk = 55;
  // The name of whom it is done with, at the end of its words, said once already ("Sell the bell to Ziven").
  private static theirs(who: string): RegExp {
    const names = [who, ...this.parts(who)].map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(` (?:to|from|for|with) (?:${names.join('|')})$`);
  }
  // Each of somebody's names ("Absalom", "Gosse").
  private static parts(who: string): string[] { return who.split(' ').filter(w => /^[A-Z]/.test(w)); }
  // Whom a talk is to, as its row names them.
  private static whom(talk: string): string | undefined { return /^Talk to (.+)$/.exec(talk)?.[1]; }
  // Whoever is only heard in the dark is asked by no name: "Someone: Orabel about your sister" had told it (OR-13472).
  private static readonly name = /\b([Aa]sk) (?:[A-Z][\w'’-]* )+/;
  // full: the words the row would have; talk: the talk it is led within ("Talk to Eogan"); question: what is asked
  // ("Ask Eogan what is out in the country round", or "Ask what…" as it stands under the talk).
  static of(full: string, talk: string | undefined, question: string): string {
    if (Strangers.nameless(talk && this.whom(talk)) && this.name.test(question)) {
      return this.of(full.replace(this.name, '$1 '), talk, question.replace(this.name, '$1 '));
    }
    const nobody = this.unnamed(full, question);
    // Anything else said to somebody, too long for a row after their talk, is said within it, as a question that will
    // not go into the room is: "Talk to Absalom Gosse — tell Gosse you will take service with his company for the
    // season" had been one row (OR-12906).
    const long = full.length > this.room;
    if (!/^Ask /.test(question)) { return talk && long && full !== question ? talk : full; }
    if (!long && !nobody) { return full; }
    const who = talk && this.whom(talk);
    if (!who) { return full; }
    // Asked by one of their names ("Ask Gosse what has happened", in the talk to Absalom Gosse: titled "Absalom Gosse:
    // Gosse what has happened" in a cold play, 2 December, OR-7261).
    const names = [who, Words.bare(who), `the ${Words.bare(who)}`, ...this.parts(who)];
    const named = names.find(n => question.startsWith(`Ask ${n} `));
    const matter = (named ? question.slice(`Ask ${named} `.length)
      : question.replace(QuestionTitle.role, '').replace(/^Ask /, '')).replace(QuestionTitle.leading, '');
    const title = `${Words.upper(who)}: ${matter}`;
    if (matter !== question && title.length <= this.room) { return title; }
    return talk.length <= this.room ? talk : nobody && full.length <= this.room ? full : Words.upper(who);
  }
}
