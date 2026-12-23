import { describe, expect, it } from 'bun:test';
import { SceneModel } from '../../src/presentation/scene';
import type { Choice } from '../../src/presentation/screen-types';

// What a choice is called beside its subject (SceneModel.bare), its subject's name compared as text: the rule as it
// was written in patterns made of the name, which every row of a page had compiled afresh (OR-5350), says the same of
// every label.
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patterned = (label: string, name: string) => {
  const short = name.replace(/^(a|an|the|some) /i, '');
  const whom = new RegExp(`^(${SceneModel.telling.join('|')}) ${escape(name)}\\b|^\\w+ ${escape(name)},? (to|that) `);
  const asked = whom.test(label) ? label
    : label.replace(new RegExp(`^(\\w+) ${escape(name)}\\b(?!['’]s),? ?`), '$1 ');
  const cut = asked.replace(new RegExp(`\\s(${escape(name)}|${escape(short)})$`, 'i'), '').trim();
  const dangling = /\b(of|a|an|the|some|with|to|for|from|on|in|at|over|under|into|about|past|wad|handful|bundle)$/i;
  return (dangling.test(cut) && !/^Make much of$/.test(cut) ? asked : cut) || label;
};
const called = (label: string, name: string) => SceneModel.bare({ id: 'x', label } as Choice, name).label;

describe('a choice beside its subject', () => {
  it('leaves out the name it stands beside', () => {
    expect([['Ask Wat about Father', 'Wat'], ['Take a coil of rope', 'a coil of rope'], ['Take the Rope', 'the rope'],
      ['Make much of Fly', 'Fly'], ['Tell Wat the dead can rest', 'Wat'], ['Ask Wat to come along', 'Wat'],
      ['Gather a wad of sphagnum moss', 'sphagnum moss'], ['Read Wat’s letter', 'Wat'], ['Wait', 'Wat']]
      .map(([label, name]) => called(label!, name!))).toEqual(['Ask about Father', 'Take', 'Take', 'Make much of',
      'Tell Wat the dead can rest', 'Ask Wat to come along', 'Gather a wad of sphagnum moss', 'Read Wat’s letter',
      'Wait']);
  });
  it('says of every label the patterns\' own answer', () => {
    const names = ['Wat', 'the old man', 'An Ash', 'Mother Ash (dead)', 'Ash.', 'some rope', 'Élodie', 'a.b', 'to'];
    const firsts = ['Ask', 'Tell', 'Help', 'Take', 'Look at', 'Make much of', 'ask', '', 'Élan', 'Warn'];
    const joins = [' ', ', ', '  ', ' the ', ' a wad of ', ' over '];
    const lasts = ['', ' about home', ', about home', ' to come', ', that he may', "'s dog", '’s dog', 'on', ' ', ',',
      ' with', '.', ' and the old man', ' WAT', ' that'];
    const said = names.flatMap(n => [n, n.toUpperCase(), n.replace(/^\w+ /, '')].flatMap(as => firsts.flatMap(f =>
      joins.flatMap(j => lasts.map(l => ({ label: `${f}${j}${as}${l}`, name: n }))))));
    expect(said.filter(s => called(s.label, s.name) !== patterned(s.label, s.name))).toEqual([]);
    expect(said.filter(s => called(s.label, s.name) !== s.label).length).toBeGreaterThan(500);
  });
});
