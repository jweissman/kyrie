import { describe, expect, it } from 'bun:test';
import { ModuleParser, ModuleWriter, Transitions } from 'kyr-lang';
import { readFileSync } from 'node:fs';
import { Tiny } from '../support/tiny';
import { SceneTold } from '../../src/frame/scene-told';
import { TerminalScene } from '../../src/cli/terminal-scene';
import { ZxPlay } from '../../web/reader/spectrum/zx-play';

// An act's senses in Kyr (OR-4920; the owner's narratology, 1 December: perceptions are sensed): an Action says the
// senses what comes of it reaches the company by (`Perceived by sound and touch.`), its transition carries them, and
// the host tells its Result only where the company has one of them where it stands, as a place's lines are told (in
// the dark, all but sight). An act that says none is told as it always was. Proved on the dark's own act, Listen at
// (the listening pin's door, the barrow's bowls, the humming stone), heard and felt and so told in the dark by the
// page, the terminal and the Spectrum alike; and on two bell-ropes in the same dark, the one heard told, the one seen
// not.
const passage = `
  Place passage "the dark passage" is room at 0, 0 underground.
  Place guardroom "the guardroom" is room at 1, 0 underground.
  Passage oak "the oak door" is door between passage and guardroom.
  Company party "You" of 1 at passage.
  Initially Assert unlit(passage). Initially Assert unlit(guardroom).
  Thing door "the oak door" on oak {
    Tries listening.
    State shut blocking "The oak door is shut.".
  }
  Action bell "Pull the bell-rope" at passage {
    Result "Far off, a bell rings once.".
    Perceived by sound.
  }
  Action shutter "Pull the shutter-rope" at passage {
    Result "Far off, a shutter slides open on grey light.".
    Perceived by sight.
  }`;
// What each client tells of the act just done.
const clients = (t: Tiny) => {
  const page = (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
  const terminal = new TerminalScene().lines(t.screen, t.leaf, 'act', true).join(' ');
  const spectrum = SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: [] }).flatMap(p => ZxPlay.part(p))
    .map(l => l.text).join(' ');
  return [page, terminal, spectrum];
};
// An act done as the page sends it, told as the page tells it.
const act = (t: Tiny, label: string) => t.perform(t.journey.find(label)!.command);
const dark = () => Tiny.start(passage, { horizon: ['probing'] });
describe('an act perceived by its senses', () => {
  it('reads and writes the senses an act says, carried by its transition', () => {
    const m = ModuleParser.parse(`Module p "p" {\n${passage}\n  Goal true.\n}`);
    const [bell, shutter] = ['bell', 'shutter'].map(id => m.actions.find(a => a.id === id)!);
    expect([bell!.perceived, shutter!.perceived]).toEqual([['sound'], ['sight']]);
    expect(ModuleWriter.write(m)).toContain('Perceived by sound.');
    expect(ModuleParser.parse(ModuleWriter.write(m)).actions.map(a => a.perceived))
      .toEqual(m.actions.map(a => a.perceived));
    expect(Transitions.ofOperator(bell!).perceived).toEqual(['sound']);
  });
  it('tells Listen at in the dark, heard and felt, in every client', async () => {
    const t = await dark();
    expect(t.journey.holds('benighted', 'party')).toBe(true);
    await act(t, 'Listen at it');
    expect(t.campaign.history.at(-1)?.response).toContain('You put an ear to');
    for (const client of clients(t)) { expect(client).toContain('put an ear to'); }
  });
  it('in the dark tells the bell heard and not the shutter seen; by a light, both', async () => {
    const t = await dark();
    await act(t, 'Pull the bell-rope');
    for (const client of clients(t)) { expect(client).toContain('a bell rings once'); }
    await act(t, 'Pull the shutter-rope');
    expect(t.campaign.history.at(-1)?.response).toBeUndefined();
    for (const client of clients(t)) { expect(client).not.toContain('shutter slides open'); }
    const lit = await dark(), c = lit.journey.campaign;
    c.commitWorld(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('unlit', 't__passage') }]));
    await act(lit, 'Pull the shutter-rope');
    expect(lit.campaign.history.at(-1)?.response).toContain('shutter slides open');
  });
  it('is written so for the dark\'s own act in the shared rules', () => {
    const probing = readFileSync('data/rules/probing.kyr', 'utf8');
    const from = probing.indexOf('Action listen('), listen = probing.slice(from, probing.indexOf('\n  }', from));
    expect(listen).toContain('Perceived by sound and touch.');
  });
});
