import { describe, expect, it } from 'bun:test';
import { TalkLines } from '../../src/frame/talk-lines';
import { ToldLines } from '../../src/presentation/told-lines';
import { ScreenEconomy } from '../../src/presentation/screen-economy';
import type { Exchange, ExchangeLine } from '../../src/presentation/narrator';
import type { Frame } from '../../src/creation/protocol';
import type { Choice } from '../../src/presentation/choice-list';
import { Act } from '../../web/reader/stage/act';
import type { ReaderApp } from '../../web/reader/reader-app';

// A screen gives little at once (the owner, 29 November, after playing mono: "Most of the 'you know now' and 'an aim
// to take up' should be optional … If we're letting you take up that aim, and it's in the recommended action list, why
// also mention it in narration? … a separate 'engine log' where you can see game history"). The brothers' letter
// given: the reply, the way drawn, the rope taken, then "You know now", "An aim to take up" and "A new aim" had put the
// rows under a laptop window's foot (scripts/quality/screen-census holds the first hours' counts).
const given = (lines: ExchangeLine[], noted: Exchange['noted'] = [], aims: Exchange['aims'] = []) =>
  ({ leaf: { exchange: { lines, notes: [], noted, aims, tone: 'act' } } }) as unknown as Frame;
const letter: ExchangeLine[] = [{ kind: 'telling', text: 'Samwise reads it twice by the door.' },
  { kind: 'speech', text: '‘The old Prior’s hand. There is a bed in the back.’' },
  { kind: 'event', text: 'You take the shrine’s coil of rope.' }];
const notes: Exchange['noted'] = [{ kind: 'learned', text: 'A slot goes down between the stones' },
  { kind: 'offered', text: 'A stair goes down into the dark' }, { kind: 'tally', text: '+1 coil of rope' }];
const aims = [{ id: 'errand', text: 'The brothers want the old writing read' }];

describe('the screen\'s economy', () => {
  it('says nothing known now nor any aim under an answer, the Book\'s news and the menu\'s offer', () => {
    const lines = TalkLines.lines(given(letter, notes, aims), { id: 'samwise#talk' } as Choice, '');
    expect(lines.map(l => l.kind)).toEqual(['telling', 'speech', 'event']);
  });
  it('says one of them where the answer is a sentence at most, and never what was got', () => {
    const lines = TalkLines.lines(given([{ kind: 'speech', text: '‘Well?’' }], notes), { id: 'samwise#talk' } as Choice, '');
    expect(lines.map(l => [l.kind, l.text])).toEqual([['speech', '‘Well?’'], ['learned', notes![0]!.text]]);
  });
  it('leaves an engine update out of the flow, in every client', () => {
    const update = { kind: 'event' as const, text: 'Oswy gains 300 experience: the brothers’ errand, seen through.',
      update: true as const };
    expect(ScreenEconomy.updated(update)).toBe(true);
    const tagged = ScreenEconomy.parted(update)[0]!;
    expect(ToldLines.said([letter[0]!, tagged]).map(l => l.text)).toEqual([letter[0]!.text]);
    expect(ToldLines.said([letter[0]!, tagged], true).map(l => l.text)).toEqual([letter[0]!.text]);
    expect(TalkLines.lines(given([letter[0]!, tagged]), { id: 'samwise#talk' } as Choice, '').map(l => l.text))
      .toEqual([letter[0]!.text]);
    // Known by what the line was made as, never its words (OR-5203: test/small/update-typed): the same words made as no
    // update are said.
    expect(ScreenEconomy.parted({ kind: 'event', text: update.text })[0]!.update).toBeUndefined();
  });
  it('keeps the log, where the engine\'s updates are, within the Book beside the notes', () => {
    const app = { state: { frame: { screen: { surfaces: ['the_journal'], party: [] } } } } as unknown as ReaderApp;
    expect(Act.named(app).story![0]).toBe('Log');
  });
  it('counts a sentence\'s clauses and its senses', () => {
    expect(ScreenEconomy.clauses('Haze’s dart kills the first rat.')).toBe(1);
    expect(ScreenEconomy.clauses('Gulls sit along it in a row, facing the wind, over the slap of water on stone.')).toBe(3);
    expect(ScreenEconomy.senses('Far below, water drips into water.')).toEqual(['sound']);
    expect(ScreenEconomy.senses('‘Well?’')).toEqual(['sound']);
    expect(ScreenEconomy.senses('A cold draught, and the slap of water.')).toEqual(['sound', 'touch']);
    // A ring worn is seen, not heard (OR-9440); a ring that sounds still is.
    expect(ScreenEconomy.senses('Odo takes a ring of green bronze from the oak’s roots.')).toEqual(['sight']);
    expect(ScreenEconomy.senses('A bell rings far off.')).toEqual(['sound']);
  });
  it('reads by which sense a presence, a snore, a breath and a load reach the company', () => {
    expect(['The rats are here.', 'The snoring stops.', 'The breathing in the robbers’ camp is quick and high.',
      'What you carry drags at you: you will go at half your pace.', 'Stay, and in a few minutes it will be on you.']
      .map(s => ScreenEconomy.senses(s))).toEqual([['sight'], ['sound'], ['sound'], ['touch'], []]);
  });
  // The first hours' census had counted eleven sentences said aloud as reaching nobody: a speech's first alone was
  // heard.
  it('hears a speech to its end, and what is told after it by its own words', () => {
    const line = '‘You’re back. Tell me,’ says Finnan. The room goes quiet.';
    expect(ScreenEconomy.heard(line)).toEqual([{ text: '‘You’re back.', senses: ['sound'] },
      { text: 'Tell me,’ says Finnan.', senses: ['sound'] }, { text: 'The room goes quiet.', senses: ['sound'] }]);
    expect(ScreenEconomy.heard('‘Well?’ His leg is tied up in a shirt.').map(s => s.senses)).toEqual([['sound'], []]);
  });
  // A place's line reaches by the sense its author declared, but for what it tells of long ago, which nobody sees.
  it('knows a history from a look', () => {
    for (const told of ['The Barrow-Kin burned their first dead and walled the ashes in here.',
      'Once it let the sun down the passage one morning a year.', 'She went down for the first king’s crown.']) {
      expect([told, ScreenEconomy.history(told)]).toEqual([told, true]);
    }
    for (const seen of ['Skins are stretched on frames by the door.', 'A rotted pouch lies under a fallen stone.',
      'The slabs are rough with spirals and lines like roads.', 'The stair ends at a cold stone door.']) {
      expect([seen, ScreenEconomy.history(seen)]).toEqual([seen, false]);
    }
  });
});
