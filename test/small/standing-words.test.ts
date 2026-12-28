import { describe, expect, it } from 'bun:test';
import { StandingWords, type Finding } from '../../scripts/census/standing-words';
import { AsWritten } from '../../scripts/census/standing/as-written';

// Words that do not know the world (OR-10380, OR-10381; DR-045), each shape the cold runs of 24 to 26 December met, in
// a few lines of Kyr: found where nothing conditions it, and not where the line reads what the act changes. The corpus
// is held by test/standing-words-census.
const mill = `
  Place pit "the pit" is room. Place yard "the yard" is room.
  Company party "You" of 1 at pit.
  Person wenna "Wenna Hale" at pit { Role "the miller's daughter". Peaceable. Pronouns she. }
  Person aled "Aled Hale" at yard { Role "the miller". Peaceable. Pronouns he. }
  Action free(actor: group) "Pull Wenna out" { Requires at(wenna, pit). On success { Retract at(wenna, pit). Assert at(wenna, yard). } }
`;
const found = (kyr: string): Finding[] => StandingWords.of(AsWritten.text('fragment', `${mill}${kyr}`));
const shapes = (kyr: string): string[] => found(kyr).map(f => `${f.shape} ${f.id} ${f.who ?? ''}`.trim());
const grate = `Thing grate "the pit grate" at pit { State bolted "Cold iron.". State open "The grate stands open.".
  Change open "Force the grate" from bolted to open. }`;

describe('the census of words that do not know the world', () => {
  it('finds someone told still held where an act has freed them, by the line beside them and by their own name', () => {
    const line = '"Wenna Hale stands to her waist in black water behind the grille."';
    expect(found(`Observe held near wenna when true ${line}.`)).toEqual([expect.objectContaining({ shape: 'stale', id: 'held',
      who: 'wenna', by: ['free'] })]);
    expect(shapes(`Observe held near wenna when at(wenna, pit) ${line}.`)).toEqual([]);
    expect(shapes(`Observe held near wenna when true "Wenna Hale wrings out her hair.".`)).toEqual([]);
    const boy = (role: string) => `Person boy "Dannel Hobb" at pit { ${role} Peaceable. Pronouns he. }
      Action untie(actor: group) "Cut him loose" { On success { Assert freedBy(boy, actor). } }`;
    expect(shapes(boy('Role "a boy roped to the wall".'))).toEqual(['role boy boy']);
    expect(shapes(boy('Role "a boy with a brass-bound book".'))).toEqual([]);
    expect(shapes(boy('Role "a boy roped to the wall" when not freedBy(boy, party). Role "a boy" when freedBy(boy, party).')))
      .toEqual([]);
  });
  it('finds a grate told bolted beside the grate open, and a rope told hanging once cut', () => {
    expect(shapes(`${grate} Observe room at pit when true "Wet stone. The grate is bolted far above.".`))
      .toEqual(['stale room grate']);
    expect(shapes(`${grate} Observe room at pit when state(grate, bolted) "The grate is bolted far above.".`)).toEqual([]);
    // Only spoken of, or another thing by the same word, it is not what the line says is so.
    expect(shapes(`${grate} Observe room at pit when true "Light falls through the grate. A rusted grate is let into the floor.".`))
      .toEqual([]);
    const rope = `Thing rope "the alarm-bell rope" at yard { State taut "Taut.". State cut "Cut.". Change cut "Cut it" from taut to cut. }`;
    expect(shapes(`${rope} Observe vault at yard when true "The bell-rope runs up through the vault.".`)).toEqual(['stale vault rope']);
    expect(shapes(`${rope} Observe vault at yard when true "The bell-rope runs up through the vault.".`.replace('when true', 'when state(rope, taut)'))).toEqual([]);
  });
  it('finds a band told here that a fight can drive off, and a thing told lying that a hand can take', () => {
    const rats = 'Person rats "the race rats" at pit { Role "rats". Species rat. Numbers 2. Temperament territorial. }';
    expect(found(`${rats} Observe race at pit when true "The race rats are here.".`)).toEqual([
      expect.objectContaining({ id: 'race', by: ['a fight'] })]);
    expect(shapes(`${rats} Observe race at pit when at(rats, pit) and able(rats) "The race rats are here.".`)).toEqual([]);
    const lamp = 'Item lamp "a horn lantern" is lantern at yard.';
    expect(found(`${lamp} Observe nail at yard when true "A horn lantern hangs on a nail.".`)).toEqual([
      expect.objectContaining({ id: 'nail', by: ['a hand'] })]);
    expect(shapes(`${lamp} Observe nail at yard when at(lamp, yard) "A horn lantern hangs on a nail.".`)).toEqual([]);
  });
  it('finds a hanging that leaves no trace, and a daughter with no word of it', () => {
    const hangs = 'Rule noon when hour(clock) >= 12 { Assert struckDead(aled). Retract at(aled, yard). }';
    const asks = 'Topic silver with wenna "Ask about the silver" when true { Says "\'Aled buried it,\' says Wenna.". }';
    expect(shapes(`${hangs} ${asks}`)).toEqual(['untraced aled aled', 'unspoken wenna aled']);
    expect(shapes(`${hangs} ${asks} Observe wheel at yard when dead(aled) "A man hangs from the wheel.".
      Topic father with wenna "Ask about her father" when dead(aled) { Says "'Not today.'". }`)).toEqual([]);
  });
  it('finds what will come in a few minutes, told by no clock', () => {
    const line = '"In a few minutes the blasting charge will go off."';
    expect(shapes(`Observe charge at pit when true ${line}.`)).toEqual(['countdown charge']);
    expect(shapes(`Observe charge at pit when watch(clock) < 3 ${line}.`)).toEqual([]);
  });
  it('finds a place and a fixture told in plain words that nothing is called, and leaves a reference to its contract', () => {
    const says = (words: string) => `Topic work with wenna "Ask about work" when true { Says "${words}". }`;
    expect(shapes(says("'There is a notice by the well,' says Wenna. 'Or ask at the inn.'"))).toEqual(['nowhere work notice',
      'nowhere work inn']);
    expect(shapes(`Thing rungs "the ladder" at pit { State up "Up.". } ${says("'Go down by the ladder, or by the chain, hand over hand.'")}`)).toEqual(['nowhere work chain']);
    expect(shapes(`Place house "the Lucky Dragon" is room. ${says("'Ask at {house}.'")}`)).toEqual([]);
    expect(shapes(`Place house "the inn" is room. ${says("'Ask at the inn.'")}`)).toEqual([]);
  });
});
