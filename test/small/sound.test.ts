import { describe, expect, it } from 'bun:test';
import { HeardProse } from '../../scripts/sound/heard';
import { Phones } from '../../scripts/sound/phones';
import { ReservedWords } from '../../scripts/sound/reserved-words';
import { Scansion } from '../../scripts/sound/scansion';
import { SoundCensus } from '../../scripts/sound/sound-census';
import { SoundHeld } from '../../scripts/sound/sound-held';
import kept from '../../ratchets.json';

// The game's prose heard, not read (OR-8555, OR-9502; the owner, 28 December: "our prose has monstrous mouthfeel and
// very little phonaesthetics -- we should try to find ways to measure sonority"; DR-525). A pronouncing dictionary says
// how each word is said; the rest is counting. What is held is what tells the game's prose from twelve books that are
// good in the mouth (scripts/sound/sound-census.ts): sentences all beats and shut syllables, and short ones that
// jingle; and the words kept back (data/editorial/reserved-words.json). Each count only falls.
const say = (word: string) => Phones.syllables(word)?.map(s => `${s.onset.join('')}.${s.vowel}${s.stress}.${s.coda.join('')}`);
const heard = (text: string) => HeardProse.parted(text).map(p => ({ file: 'here', line: 1, telling: 0, ...p }));
describe('the sound of the prose', () => {
  it('says a word by its syllables, a stressed short vowel keeping the consonant after it', () => {
    expect(say('ladder')).toEqual(['L.AE1.D', '.ER0.']);
    expect(say('radiance')).toEqual(['R.EY1.', 'D.IY2.', '.AH0.NS']);
    expect(say('lands')).toEqual(['L.AE1.NDZ']);
  });
  it('reads a name of two words run together as its parts, and says so of one it cannot read', () => {
    expect(say('Grovewatch')).toEqual(['GR.OW1.V', 'W.AA2.CH']);
    expect(say('salt-house')).toEqual(['S.AO1.LT', 'HH.AW2.S']);
    expect(Phones.of('Xqzvrk')).toBeUndefined();
    expect(Scansion.of('Xqzvrk waits by the ford.').unknown).toBe(1);
  });
  it('hears the owner\'s own sample: three beats on one short vowel, shut, and a jingle', () => {
    const [line] = heard('\'Then stand where the ladder lands.\'');
    expect(line!.kind).toBe('said');
    expect(line!.sounded).toMatchObject({ syllables: 7, beats: 3, long: 0, open: 0, flat: 3 });
    expect(line!.sounded.chimes).toEqual([['stand', 'lands']]);
    expect(SoundCensus.jingles(line!)).toBe(true);
  });
  it('takes a word said again for no jingle: the beat must begin on another sound', () => {
    expect(Scansion.of('It stops when you stop.').chimes).toEqual([]);
    expect(Scansion.of('The land beyond the lands.').chimes).toEqual([]);
    expect(Scansion.of('Some come out.').chimes).toEqual([['Some', 'come']]);
  });
  it('finds a sentence all beats and shut syllables leaden, and one with air in it not', () => {
    const [stone] = heard('Stone shelves run round it, bare but for the white rings where jars once stood.');
    const [gods] = heard('And the gods were glad, and they sat by the rivers of the morning and remembered.');
    expect(SoundCensus.leaden(stone!)).toBe(true);
    expect(SoundCensus.leaden(gods!)).toBe(false);
    expect(gods!.sounded.beats / gods!.sounded.syllables).toBeLessThan(0.35);
  });
  it('keeps words said in two halves about their speaker one sentence, and reads a slot as a name', () => {
    const parts = heard('\'If you\'re stopping,\' says {Actor}, \'take the horse\'s head.\' {Actor} looks up from the wheel.');
    expect(parts.map(p => `${p.kind}: ${p.sentence}`)).toEqual(['said: If you’re stopping, take the horse’s head.',
      'told: Robin looks up from the wheel.']);
  });
  it('counts three brief sentences running in one telling as staccato', () => {
    expect(SoundCensus.staccato(heard('It is cold. The door is shut. Nobody comes. You wait.')).length).toBe(1);
    expect(SoundCensus.staccato(heard('It is cold. The door at the end of the long passage is shut and barred.')).length)
      .toBe(0);
  });
  it('counts a word kept back past its allowance, with its plural and its -ed', () => {
    const over = ReservedWords.of(heard('The clerk chalked it on the slate. He chalks every ledger. More chalk, more '
      + 'chalk, and a moist seal.'));
    expect(over).toEqual([{ word: 'chalk', part: 'data', said: 4, most: 3, over: 1 }]);
  });
  it('is no worse in what every first hour meets than it was', async () => {
    const held = await SoundHeld.count();
    expect(held.leaden).toBeLessThanOrEqual(kept['sound.leaden'].value);
    expect(held.jingles).toBeLessThanOrEqual(kept['sound.jingles'].value);
    expect(held.reserved).toBeLessThanOrEqual(kept['sound.reserved'].value);
  });
});
