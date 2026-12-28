import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Frame, Request } from '../src/creation/protocol';

// "Begun again, the country is as it was on its first day, but for stones heaped where Edwy lies.", says a life's last
// page. Set out from creation, as the page sets out, the next life met no word of the one before: set-out took no
// memorial, and where a start had one, the cairn was held back for a deliberate look as a feature of the place
// (OR-12984). A mage who fell on the village's green, in seed s0, and the next one there.
describe('a life begun again where the last one died', () => {
  it('comes on the stones heaped over whoever fell, told on the page', async () => {
    const host = new EngineHost(() => undefined), ask = (r: Request) => host.handle(r) as Promise<Frame>;
    await ask({ kind: 'world', seed: 's0' });
    await ask({ kind: 'creation' });
    await ask({ kind: 'creation', step: 'calling', value: 'mage' });
    let frame = await ask({ kind: 'set-out',
      memorial: { name: 'Edwy', place: 'region__s1_green', how: 'The robber killed Edwy.' } });
    // The first step in from the way he was set down on (DR-510).
    frame = await ask({ kind: 'perform', command: 'go(region__s1_approach_way,region__s1_green)' });
    expect(frame.screen.place.name).toContain('Streamhold');
    const setting = frame.question!.told!.flatMap(p => p.kind === 'setting' ? [...p.lines, ...p.presence] : []);
    expect(setting.join(' ')).toContain('Stones are heaped by the way here over Edwy, who died here. The robber killed Edwy.');
  }, 60_000);
});
