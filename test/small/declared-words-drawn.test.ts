import { expect, it } from 'bun:test';
import table from '../../data/generation/town/standing.json';

// What the company says is drawn where it says it (the careful reader's seventh cold run, P120, OR-10306): "Tell
// Dayereth plainly what you mean to do" had answered "Then take light, and plenty of it." and nothing said what was
// declared, so that "Come back and tell me how it goes!" answered nothing the player had heard. Each of the shrine
// keeper's asks, answered truly, tells first what the company told them, in more words than the row's; one answered by
// the undertaking taken up (OR-11560), by each of the ways it is told: every nature that asks what brought the company
// (OR-13470: one asked what troubled it, and answered only that now two of them knew).
it('tells what the company declared before the keeper answers it', () => {
  for (const [nature, ask] of Object.entries(table.asks)) {
    for (const told of table.tells.includes(nature) ? Object.values(table.told) : [ask.heard]) {
      const said = /^You tell \{P\} ([^.']+)\./.exec(told)?.[1];
      expect(said, nature).toBeDefined();
      expect(ask.truly.replace('{P}', '').includes(said!), nature).toBe(false);
    }
  }
});
