import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { SceneTold } from '../../src/frame/scene-told';
import { SceneModel } from '../../src/presentation/scene';
import { TerminalScene } from '../../src/cli/terminal-scene';
import { Typography } from '../../src/presentation/typography';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';
import { ZxPages } from '../../web/reader/spectrum/zx-pages';

// Speech is rendered verbatim by every client (the owner's narratology, 1 December: "speech is rendered verbatim by
// every client"; OR-4914). Where someone here is the life of the place and their line holds what they say, the page
// and the Spectrum (both drawing the engine's told parts, SceneTold) had told its first sentence alone, the doing,
// and dropped the words ("Hale looks up from his nets." of "Hale looks up from his nets. ‘Mind the ford. It took my
// brother.’"), while the terminal (drawing the glance) told it whole: two clients cut a speech the third said. A line
// that holds speech is told whole by the engine, for all three; a talk's answer is the same words in each.
const words = '‘Mind the ford. It took my brother.’';
const kyr = `Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.
  Person hale "Hale" at yard { Role "a fisherman". Ancestry human. Peaceable. Pronouns he. }
  Observe hale_nets near hale when true "Hale looks up from his nets. 'Mind the ford. It took my brother.'".
  Entity ford: fact "the ford".
  Topic hale_ford with hale "Ask Hale about the ford" when true once {
    Says "'It runs *fast* after rain,' says Hale. 'Cross at noon, never at dusk. The stones roll.'". On discuss { Assert knows(actor, ford). } }`;
// Each client's words as its reader sees them: the curled marks straight, the stress gone.
const plain = (t: string) => ZxPages.plain(Typography.curl(t));
describe('speech, verbatim in every client', () => {
  it('is told whole where the life of the place is someone\'s words, by the page, the terminal and the Spectrum', async () => {
    const t = await Tiny.start(kyr, { horizon: [] });
    const told = SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: SceneModel.build(t.screen).subjects });
    const life = told.find(p => p.kind === 'life');
    const page = life && life.kind === 'life' ? life.text : '';
    const spectrum = told.flatMap(p => ZxPlay.part(p)).map(l => l.text).join(' ');
    const terminal = new TerminalScene().lines(t.screen, t.leaf, 'arrive').join(' ');
    for (const client of [page, spectrum, terminal]) { expect(plain(client)).toContain(plain(words)); }
  });
  it('keeps the person seen on arrival when their words are also in a held paragraph (OR-10348)', async () => {
    const t = await Tiny.start(kyr, { horizon: [] });
    const life = t.glance.life!, first = 'The tide is out.', rest = 'The nets hang beside the door. ' + life.text;
    const leaf = { ...t.leaf, situation: [first + ' ' + rest],
      glanced: { situation: [first], held: [rest], presence: [] } };
    const tell = () => SceneTold.of({ screen: t.screen, leaf, subjects: SceneModel.build(t.screen).subjects });
    expect(tell().filter(p => p.kind === 'life')).toMatchObject([{ text: life.text, subject: 't__hale' }]);
    // An ambience observation need not be bound to a person (the Lady at the chart table).
    const ambient = { ...leaf, glance: { ...t.glance, life: { id: 't__shore', text: life.text } } };
    expect(SceneTold.of({ screen: t.screen, leaf: ambient, subjects: [] }).filter(p => p.kind === 'life'))
      .toMatchObject([{ text: life.text }]);
    leaf.glanced.situation.push(life.text);
    expect(tell().filter(p => p.kind === 'life')).toEqual([]);
  });
  it('keeps the same observation in all three clients without quotation marks', async () => {
    const extra = 'He points out a snag across the ford.';
    const t = await Tiny.start(kyr.replace("'Mind the ford. It took my brother.'", extra), { horizon: [] });
    const told = SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: SceneModel.build(t.screen).subjects });
    const life = told.find(p => p.kind === 'life');
    const terminal = new TerminalScene().lines(t.screen, t.leaf, 'arrive').join(' ');
    const spectrum = told.flatMap(p => ZxPlay.part(p)).map(l => l.text).join(' ');
    expect(life?.text).toBe('Hale looks up from his nets. ' + extra);
    for (const client of [spectrum, terminal]) { expect(plain(client)).toContain(plain(extra)); }
  });
  it('says a talk\'s answer in the same words in each, as its author wrote them', async () => {
    const t = await Tiny.start(kyr, { horizon: [], unread: true });
    await t.play('Talk to Hale');
    await t.perform(t.journey.find('about the ford')!.command);
    const said = "'It runs fast after rain,' says Hale. 'Cross at noon, never at dusk. The stones roll.'";
    const lines = t.leaf.exchange?.lines.filter(l => l.kind === 'speech').map(l => l.text) ?? [];
    const terminal = new TerminalScene().lines(t.screen, t.leaf, 'act').join(' ');
    const spectrum = SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: [] }).flatMap(p => ZxPlay.part(p))
      .map(l => l.text).join(' ');
    expect(plain(lines.join(' '))).toBe(plain(said));
    expect(plain(terminal)).toContain(plain(said));
    expect(plain(spectrum)).toContain(plain(said));
  });
});
