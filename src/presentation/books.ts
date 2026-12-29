import type { Figure } from '../creation/protocol';
import type { Origin } from './source-links';

// The encyclopedia's whole content as the book in the frame reads it (OR-8504: every entity its own page), written
// at the site's build beside the book apart (encyclopedia/book.js: EncyclopediaData) and read as the books open.
// Every id is the entry's anchor (what a link from play names: species-rat, item-lantern); its words plain, each
// wikilink's label kept and its entry among its refs; its plate the ink print (EncyclopediaPlates).
// seen: what one meeting it sees or hears of it, said first (Entry.seen); text: its account.
export interface BookEntry { id: string; title: string; kind?: string; category?: string; seen?: string[];
  text?: string[]; parts?: [string, string][]; facts?: [string, string][]; rules?: string[]; refs?: string[];
  plate?: string; figure?: Figure;
  // Where it is read from, and each of its rules where that is an entry of its own (a creature's ability), for an
  // author's way to the line (SourceLinks, OR-9994): never drawn but where the author's server is.
  origin?: Origin; rulesFrom?: (Origin | null)[] }
export interface BookSection { id: string; title: string; category?: string; intro?: string[]; entries?: BookEntry[];
  sections?: BookSection[] }
// The plate a chapter opens with, printed in the books' ink (EncyclopediaPlates.opening, OR-10941): what it shows said
// in alt, its own size given so that the page is laid out before it comes.
export interface BookOpening { src: string; alt: string; width: number; height: number }
export interface BookChapter { id: string; title: string; lede: string[]; sections: BookSection[];
  opening?: BookOpening }
export interface BookData { chapters: BookChapter[]; trials?: Record<string, string> }
// A part of the book: one of the owner's ontology emblems and the chapters it holds.
export interface Part { id: string; title: string; emblem: string; chapters: string[] }
// A book of the encyclopedia: its title, what it is for, its emblem, and its subjects (the chapters it holds), most
// urgent first.
export interface Book { id: string; title: string; lede: string; emblem: string; chapters: string[] }
// A subject of a book: its title and what it is for, said on its card.
// urgency: how intolerable it is that a player does not know it, 1 the most (OR-8506), its book's order; why: the
// reason, said plainly.
export interface Subject { title: string; line: string; urgency: number; why: string }

// The encyclopedia as three books (OR-7716, OR-7788; the owner, 4, 5 and 8 December: "a players', a bestiary, a
// keeper's: PHB, MM, DMG"), and the way in asking which (the owner, 13 December: "when you enter, we ask which book are
// you after (maybe we gate the dmg _slightly_ to 'you have played at least one game past a few scenes') then bring you
// in, where you can navigate the various subjects as card selection"; OR-8503): the player's handbook, the bestiary
// and the referee's guide, each chapter in one, its subjects in the order of how intolerable it is not to know them
// (OR-8506: what decides a life first). The books differ by the kind of knowledge, not by the ontology; ancestries are
// the player's (creation asks for them), not the bestiary's. The one source of the books' names and subjects, for the
// book apart (EncyclopediaHtml) and the book in the frame (BookPages) alike.
export class Books {
  static readonly books: Book[] = [
    { id: 'players', title: 'The Player’s Handbook', emblem: 'ontology:calling',
      lede: 'What a life is made of, what can end it, and what it can do.',
      chapters: ['callings', 'conditions', 'arms', 'magic', 'perks', 'peoples', 'lives'] },
    { id: 'bestiary', title: 'The Bestiary', emblem: 'ontology:animal',
      lede: 'What lives in the world besides its peoples, and what each will do to whoever meets it.',
      chapters: ['creatures', 'plants'] },
    { id: 'referee', title: 'The Referee’s Guide', emblem: 'ontology:plane',
      lede: 'What the world keeps from a newcomer: its wonders, its far countries, its gods and its past.',
      chapters: ['wonders', 'lands', 'gods', 'history', 'planes', 'tongues'] }];
  // The book kept from a newcomer (the owner's "gate the dmg slightly"), and why, said where it is not yet open.
  static readonly kept = 'referee';
  static readonly keptSaid = 'The Referee’s Guide opens once a life has gone past its first few scenes.';
  // The name this browser keeps once a life in it has gone past its first few scenes (set by the reader as play goes,
  // in its channel), and how many moments of a life's chronicle that is.
  static readonly seasoned = 'kyrie.books.seasoned';
  static readonly scenes = 6;
  static past(chronicled: number): boolean { return chronicled >= this.scenes; }
  static readonly subjects: Record<string, Subject> = {
    callings: { title: 'Callings', line: 'What a person is trained to: each calling\'s statbox, its levels and its ways.', urgency: 1,
      why: 'Everything a life does is its calling\'s: not knowing it is playing blind.' },
    conditions: { title: 'Conditions', line: 'What can come over a body in a fight or after it, and how long it lasts.', urgency: 2,
      why: 'What is killing a body, and for how long: a fight is lost for not knowing it.' },
    arms: { title: 'Arms, gear and treasure', line: 'Weapons and armour, what an expedition lives by, what to bring back.', urgency: 3,
      why: 'What an expedition carries, wears and pays for: a delve is lost for want of it.' },
    magic: { title: 'Magic and prayer', line: 'Spells learnt by study and prayers granted, level by level.', urgency: 4,
      why: 'The spells and prayers a company casts, and those cast at it.' },
    perks: { title: 'Perks', line: 'The gift a life begins with, and the feats a calling offers as it goes on.', urgency: 5,
      why: 'The gifts a life was given, easy to forget and costly to.' },
    peoples: { title: 'Ancestries', line: 'Who lives in Imbar, and what each people is like to be born among.', urgency: 6,
      why: 'Who a life was born as, and who it meets: known in part at the making.' },
    lives: { title: 'Lives and skills', line: 'What a person did before setting out, and what they know how to do.', urgency: 7,
      why: 'What a life did before and knows how to do: worth knowing, seldom urgent.' },
    creatures: { title: 'Creatures', line: 'The beasts, monsters and strange folk: what each is, and how it fights.', urgency: 1,
      why: 'What will kill a company, and how it fights: the first thing to look up.' },
    plants: { title: 'Plants', line: 'What grows wild, where to look for it, and what it is good for.', urgency: 2,
      why: 'What heals, poisons or feeds on the road: useful, rarely deadly.' },
    wonders: { title: 'Wonders', line: 'The singular things of Imbar: instruments, engines, strange lights, relics.', urgency: 1,
      why: 'The singular things met in the world, and what befalls whoever meets them.' },
    lands: { title: 'Lands of rumour', line: 'Countries spoken of at the inns, as the folk who live near them tell it.', urgency: 2,
      why: 'The countries spoken of: where an expedition might go next.' },
    gods: { title: 'The gods', line: 'Each god by the domains it answers in, and what its shrines are kept for.', urgency: 3,
      why: 'Whose shrines these are, and what a priest prays to.' },
    history: { title: 'The old makers, and after', line: 'The peoples who made things here before, and the kingdoms after.', urgency: 4,
      why: 'Who made the old works the company delves.' },
    planes: { title: 'Imbar and the planes', line: 'The world under the sky, and the planes beyond it.', urgency: 5,
      why: 'What lies beyond the world, for the few who go.' },
    tongues: { title: 'Tongues', line: 'The languages of Imbar, who speaks each, and a few of their words.', urgency: 6,
      why: 'The languages names are in: curious, never pressing.' } };
  static subject(chapter: string): Subject | undefined { return this.subjects[chapter]; }
  static title(chapter: string): string { return this.subjects[chapter]?.title ?? chapter; }
  static book(chapter: string): Book | undefined { return this.books.find(b => b.chapters.includes(chapter)); }
  // An entry's own page in the book apart, from the game (EncyclopediaReading), of an id known to be in the book (a
  // wikilink's, a trial's); one that may not be (a thing in the pack) is asked of the front door (?id=), which looks.
  static entry(id: string): string { return `encyclopedia/${encodeURIComponent(id)}.html`; }
  static byId(id: string): Book | undefined { return this.books.find(b => b.id === id); }
  // The books a reader may open: all three once a life has gone past its first few scenes, else all but the kept one.
  static open(seasoned: boolean): Book[] { return this.books.filter(b => seasoned || b.id !== this.kept); }
  // The nine parts of the ontology (doc/design/encyclopedia-architecture.md (archived: docs-prune-2026-12-28),
  // OR-7171): each the owner's emblem and the
  // chapters it holds, the contents read top-down by them.
  static readonly parts: Part[] = [
    { id: 'wonder', title: 'Wonders and things', emblem: 'ontology:wonder', chapters: ['wonders', 'arms'] },
    { id: 'life', title: 'Folk and their lives', emblem: 'ontology:life', chapters: ['peoples', 'lives', 'tongues'] },
    { id: 'calling', title: 'Callings', emblem: 'ontology:calling', chapters: ['callings'] },
    { id: 'perk', title: 'Perks', emblem: 'ontology:perk', chapters: ['perks'] },
    { id: 'magic', title: 'Magic', emblem: 'ontology:magic', chapters: ['magic', 'conditions'] },
    { id: 'animal', title: 'Creatures', emblem: 'ontology:animal', chapters: ['creatures'] },
    { id: 'plant', title: 'Plants', emblem: 'ontology:plant', chapters: ['plants'] },
    { id: 'god', title: 'Gods and the old makers', emblem: 'ontology:god', chapters: ['gods', 'history'] },
    { id: 'plane', title: 'The world and the planes', emblem: 'ontology:plane', chapters: ['planes', 'lands'] }];
  static part(chapter: string): Part | undefined { return this.parts.find(p => p.chapters.includes(chapter)); }
}
