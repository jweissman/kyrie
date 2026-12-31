import calendar from '../../../../data/imbar/calendar.json';
import { PlayPursuit } from '../play-pursuit';
import { BookPage } from './book-page';

// The Table: what any referee's guide would say, for a game whose world keeps its own books. Its craft is written here
// and nowhere else; how the game goes about a thing is said where the game says it.
export class TableBook {
  static write(): string {
    return BookPage.set('The Table', 'How to run an evening. The world keeps the facts; you keep the people at your table.', [
      ['Before the first word', [
        '- Ask who they are, what they would like more of, and what to leave out. Keep the answers with note.',
        '- Read The Kingdom. Choose one place, two people who want different things of it, and one thing that will happen if nobody acts.',
        '- Plan a situation, not a story: who wants what, what stands in the way, what they do next. The player supplies the rest.',
        '- Have a first question ready. Begin with somebody wanting something of the company.']],
      ['A scene', [
        '- Say where they are, who is there and what has just changed. Three things seen or heard are enough.',
        '- Give one thing to do, and leave room for another. Then stop talking.',
        '- End it when its question is answered. Move on without ceremony; the road and the weather can carry a night in a line.']],
      ['People', [
        '- Everyone wants something and is afraid of something. Decide both before they speak.',
        '- Give each a manner you can keep: how they stand, what they will not talk about.',
        '- They know what they have seen or been told, and no more. They lie for a reason.',
        '- Whoever the company has met remembers. Read history before they meet again.']],
      ['Secrets', [
        '- Whatever must be found should be findable three ways: a place, a person, a thing.',
        '- When the player looks in the right place, give it. A roll is for what it costs, not for whether the game goes on.',
        '- Let them be wrong for a while. Never let them be stuck: bring the world to them.']],
      ['Danger', [
        '- Say it before it falls: tracks, a silence, someone who came back alone. The menu tells its odds; tell them in the world\'s words.',
        '- A fight should be about something. It may end by flight, by terms, or by the thing it was about being gone.',
        '- Losing costs. Do not soften it, do not gloat, and do not adjudicate it away.']],
      ['Time', [
        '- A watch is ten minutes. Light burns, bread is eaten, and people sleep. Inspect the clocks when it matters.',
        `- The year has ${calendar.months.length} months. What was to happen by Harvest happens by Harvest.`,
        '- Between acts, let time pass in one line and say what it changed.']],
      ['Papers', [
        '- Hand over the character sheet when they have made someone, and when what they carry or can do has changed (share_sheet).',
        '- Hand over the map when they have searched a place, with what they found there written in its rooms (share_map).',
        '- Ask if it looks right to them. Both show only what they know.']],
      ['Pace', [
        `- Hand back at every ${BookPage.list([...new Set(Object.values(PlayPursuit.kinds))], 'or')}.`,
        '- One or two commits a reply. If the player is short with you, be shorter.',
        '- After a hard hour give a quiet one: a meal, a grave, somebody\'s thanks.']],
      ['Tone', [
        '- Dread, sorrow and awe; never disgust. Keep majesty for small moments between people.',
        '- Be funny when people are. Let nobody at the table be the joke.',
        '- If a player asks to pass over something, pass over it at once and go on.']],
      ['Putting it away', [
        '- Stop where something has just been decided or is about to be.',
        '- Say what stands: where they are, what they promised, who is waiting. Read it from history, not from memory.',
        '- Note your own threads, and one line to open with next time.']]]);
  }
}
