import { expect, test } from 'bun:test';
import type { Arena } from '../../web/arenas/arena-types';
import type { FigureSheet } from '../../web/effects/figure-sheet';
import type { GlCard, Shaders } from '../../web/effects/gl-card';
import { HallMaking } from '../../web/effects/hall-making';

// What a hall needs of the card is made in idle time; and where somebody waits, no more than it cannot be drawn
// without, the rest coming in as it is drawn, one thing at a time (OR-14214).
class Making {
  readonly has = new Set<string>();
  // How many steps of the card's there were since it was last asked.
  steps = 0;
  private asked?: string;
  people = 0;
  readonly hall = new HallMaking({ has: this.had.bind(this), made: this.made.bind(this) } as unknown as GlCard,
    { ahead: async (): Promise<void> => { this.people++; return Promise.resolve(); } } as unknown as FigureSheet);
  constructor(readonly wants = HallMaking.wants({} as Arena, [{ piers: [], fires: [] }])) {}
  private static named({ source, corners = '' }: Shaders): string { return corners + source; }
  private had(one: Shaders): boolean { return this.has.has(Making.named(one)); }
  // A card has it at the second time of asking.
  private made(one: Shaders): boolean {
    const name = Making.named(one);
    this.steps++;
    if (this.asked === name) { this.has.add(name); }
    this.asked = name;
    return this.has.has(name);
  }
  async ahead(idle: boolean): Promise<void> {
    await this.hall.ahead(this.wants, async () => Promise.resolve(), () => idle);
  }
}
test('all of it is there before it is asked for, where there was time', async () => {
  const making = new Making();
  await making.ahead(true);
  expect(making.hall.ready(making.wants)).toEqual({ flames: true, water: true, net: true, mirror: true, thrown: true });
  expect(making.people).toBe(1);
});
test('the hall comes in with its floor, its light and whoever plays, and the rest a step at a time, the flames first', async () => {
  const making = new Making(), came: string[] = [];
  await making.ahead(false);
  expect([making.has.size, making.people]).toEqual([9, 1]);
  for (let i = 0, was = 0; i < 100; i++) {
    making.steps = 0;
    const now = Object.entries(making.hall.ready(making.wants)).filter(([, has]) => has).map(([name]) => name);
    expect(making.steps).toBeLessThanOrEqual(1);
    if (now.length > was) { came.push(...now.filter(n => !came.includes(n))); was = now.length; }
  }
  expect(came).toEqual(['flames', 'water', 'net', 'mirror', 'thrown']);
  expect(making.people).toBe(1);
});
test('a place of solids waits for what draws whoever is there, and no spell is made for it', async () => {
  const making = new Making(HallMaking.wants({ storeyed: { up: 0, solids: { of: 'green', at: [0, 0] } } } as unknown as Arena, []));
  await making.ahead(true);
  expect([making.has.size, making.hall.ready(making.wants).flames]).toEqual([7, true]);
});
