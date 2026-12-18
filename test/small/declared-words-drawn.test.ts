import { expect, it } from 'bun:test';
import table from '../../data/generation/town/standing.json';

// What the company says is drawn where it says it (the careful reader's seventh cold run, P120, OR-10306): "Tell
// Dayereth plainly what you mean to do" had answered "Then take light, and plenty of it." and nothing said what was
// declared, so that "Come back and tell me how it goes!" answered nothing the player had heard. Each of the shrine
// keeper's asks, answered truly, tells first what the company told them, in more words than the row's.
it('tells what the company declared before the keeper answers it', () => {
  for (const [nature, ask] of Object.entries(table.asks)) {
    const said = /^You tell \{P\} ([^.']+)\./.exec(ask.heard)?.[1];
    expect(said, nature).toBeDefined();
    expect(ask.truly.replace('{P}', '').includes(said!), nature).toBe(false);
  }
});
