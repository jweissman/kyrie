import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ScreenEconomy } from '../../src/presentation/screen-economy';
import { Sentences } from '../../src/presentation/sentences';
import joins from '../../data/voice/join.json';
import barrow from '../../data/generation/deep/barrow.json';

// Lines of a first hour, kept to one thing said and to what is there to be seen (the world gate's nightly, 26 December:
// 93 sentences of 498 reached the company by no sense, and a talk's answer told 3.7 sentences on the mean, against
// three). A hireling's joining is told in one sentence, for "Hamo joins you." comes after it; the barrow's first level
// says what its slabs show, not what was once done there; and the sister's pin says what is on it.
const unseen = (text: string) => Sentences.split(text)
  .filter(s => !ScreenEconomy.senses(s).length || ScreenEconomy.history(s));
describe('what a first hour tells', () => {
  it('has a hireling join in one sentence', () => {
    const hired = joins.lines.filter(l => l.when.bond === 'hire' && !('manner' in l.when)).map(l => l.text);
    expect(hired.length).toBeGreaterThan(1);
    const told = hired.map(text => text.replace(/\[\w+\|(\w+)\]/g, '$1').replace(/\{\w+\}/g, 'Hamo'));
    expect(told.filter(text => Sentences.split(text).length > 1)).toEqual([]);
  });
  it('says of the barrow and of the sister\'s pin only what is there to be seen', () => {
    const lost = readFileSync('data/origins/lost/origin.kyr', 'utf8');
    const pin = [/Discovery pin_found "([^"]+)"/, /Rule pin_taken [^"]*"([^"]+)"/].map(re => re.exec(lost)![1]!);
    expect([...pin, barrow.levels[0]!.purpose].flatMap(unseen)).toEqual([]);
  });
});
