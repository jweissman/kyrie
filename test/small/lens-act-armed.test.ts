import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { EngineHost } from '../../web/engine/engine-host';
import { Grave } from '../../src/presentation/grave';
import { Doable } from '../../src/presentation/doable';
import type { Frame } from '../../src/creation/protocol';

// A thing's one act, pressed in the things lens, is done as it is in the terminal (OR-8715, P0: an act that does
// nothing). A thing at hand that holds one act is that act among the place's rows (OR-2080), by its command, under
// the thing's own id; that row had carried the thing's look, not what its act asks before it is done. A grave act
// pressed from the lens was armed by the session (focus:arm), but the question found the place's row for its command
// first, asking nothing, and said nothing armed: every press armed it again, nothing told, nothing done (the founder's
// statue's Break; Iscoed's fallen prop heaved alone, the company held in the adit). The place's row asks what its act
// asks, so the question says it armed and a press again does it, for every client (the engine host's handling here).
const square = `
  Place town "the old town" is settlement.
  Place square "the square" is room within town at 0, 0 outdoors.
  Company party "You" of 1 at square.
  Thing statue "the founder's statue" at square {
    State whole "The founder's statue stands in the square, worn smooth by hands.".
    State broken "The founder's statue lies in pieces on the stones.".
  }
  Action break_statue(actor: group, site: place) "Break the founder's statue" {
    Grave "The statue has stood here since the town was founded; broken, it stays broken.".
    Requires able(actor) and at(actor, site) and at(actor, square) and state(statue, whole).
    Time 5 minutes.
    On success { Assert state(statue, broken). }
    Result "You put your shoulder to the statue, and it goes over, and breaks.".
  }
  Goal false.`;
const press = (host: EngineHost, command: string) => host.handle({ kind: 'perform', command }) as Promise<Frame>;
describe('a thing\'s one act pressed in the things lens', () => {
  it('is armed and said, then done when pressed again, through the engine host', async () => {
    const t = await Tiny.start(square);
    const host = new EngineHost(() => undefined);
    host.adopt(t.session);
    let frame = (host as unknown as { settled(): Frame }).settled();
    // The lens's row for it, as the page makes it (Doable.choice over the lens's leaf).
    const g = frame.leaf.glance!;
    const leaf = Object.values(g.lenses!.things!.leaves ?? {}).flat().find(l => /Break/.test(l.label))!;
    const row = Doable.choice(g, frame.screen, leaf.choice, { label: leaf.label, command: leaf.command })!;
    expect(Grave.asks(row)).toContain('broken, it stays broken');
    // The place's own row for the thing, its one act, asks it too (every client drawing the place's rows).
    const placed = frame.question!.place!.rows.find(r => r.command === row.command)!;
    expect(Grave.asks(placed)).toBe(Grave.asks(row));
    frame = await press(host, Grave.press(row, frame.question)!);
    expect(frame.question?.armed?.said).toContain('It cannot be undone.');
    expect(Grave.armed(row, frame.question)).toBe(Grave.said(row));
    expect(t.campaign.history.length).toBe(0);
    const again = Grave.press(row, frame.question)!;
    expect(again).toBe(row.command!);
    frame = await press(host, again);
    expect(t.campaign.history.length).toBeGreaterThan(0);
    expect(JSON.stringify(frame.leaf.exchange?.lines ?? [])).toContain('it goes over, and breaks');
  });
});
