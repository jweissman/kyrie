import type { FolkCrane } from './folk-crane';
import type { Barrow, Hand } from './folk-hand';
import type { FolkStock } from './folk-stock';
import type { Place, Stand, Step } from './folk-types';
import { FolkWalks } from './folk-walks';
import { Works } from './works';

// What there is to be done just now for somebody who lives by a trade, as steps with an end that has a name (DR-721):
// what waits at a crane, at the place they keep or at any other; what they have waited for too long; and else nothing,
// and they rest.
export class FolkTasks {
  // How a thing is spoken of, and how long each work takes, in seconds.
  private static readonly words: Readonly<Record<string, string>> = { jar: 'a jar', sealed: 'a sealed jar',
    tenth: 'a jar of the king\'s' };
  private static readonly lasts = { hooks: 2.6, seals: 5.2, holds: 0.5, indoors: 9, asks: 4.5,
    stoops: Works.stoops.lasts } as const;
  constructor(private readonly stock: FolkStock, private readonly some: readonly Hand[],
    private readonly barrows: readonly Barrow[], private readonly crane?: FolkCrane) {}
  private place(id: string): Place { return this.stock.places.find(p => p.id === id)!; }
  // Whether a place can be worked at now: a net only as it lies there, and a cart that is not on the road.
  private open(p: Place): boolean {
    return p.role === 'net' ? this.crane?.phase === 'fills' && !this.hooked('from')
      : !this.barrows.some(b => b.place === p && b.by);
  }
  // Work that waits for them, if any does; the work they go for is then spoken for.
  work(s: Hand): Step[] | undefined {
    return this.treads(s) ?? this.hooks(s) ?? this.seals(s) ?? this.carries(s) ?? this.carts(s) ?? this.minds(s);
  }
  private treads({ trade, soul }: Hand): Step[] | undefined {
    const end = 'to walk the crane round', to = trade.treads && this.crane?.goes ? this.tread(soul.id) : undefined;
    return to && [{ end, to }, { end, does: 'treads', lasts: 0.6 }];
  }
  // Where in the wheel somebody walks: each their own place.
  tread(id: string): Stand | undefined {
    const all = this.some.filter(s => s.trade.treads).map(s => s.soul.id);
    return this.crane?.crane.treads[all.indexOf(id)];
  }
  // Whether somebody is on their way to the net, or at it.
  private hooked(end: 'from' | 'to'): boolean {
    return this.some.some(s => s.trade.hooks === end && s.steps.some(step => step.act === 'hooks'));
  }
  private hooks({ trade: { hooks: at } }: Hand): Step[] | undefined {
    const { crane } = this;
    if (!crane || !at || this.hooked(at) || crane.phase !== (at === 'from' ? 'fills' : 'lands')) { return undefined; }
    const net = this.place(crane.crane.net), to = at === 'from' ? net : this.place(crane.crane.to);
    const end = at === 'from' ? 'to make the net fast' : 'to loose the net';
    return this.ready(at, net) ? [{ end, to }, { end, does: 'hooks', lasts: FolkTasks.lasts.hooks, act: 'hooks' }] : undefined;
  }
  // Full, or with all that there is; and loosed only where there is room for it.
  private ready(at: 'from' | 'to', net: Place): boolean {
    const { stock, some } = this, { from, to } = this.crane!.crane, has = stock.all(net);
    if (at === 'to') { return stock.asks(this.place(to), 'jar') >= has; }
    const more = stock.asks(net, 'jar') > 0 && stock.free(this.place(from), 'jar') > 0;
    return has > 0 && !more && !some.some(s => s.job?.to === net);
  }
  private seals({ trade: { seals }, post }: Hand): Step[] | undefined {
    if (!seals || !this.stock.free(post, seals.from)) { return undefined; }
    const end = 'to weigh a jar and write it down';
    return [{ end, to: post.keeper ?? post }, { end, does: 'writes', lasts: FolkTasks.lasts.seals, act: 'seals' }];
  }
  private carries(s: Hand): Step[] | undefined {
    const job = s.trade.chores && this.stock.offers(s.trade.chores, s.at, this.open.bind(this));
    if (!job) { return undefined; }
    this.stock.speaks(job);
    s.job = job;
    const { from, to, good } = job, word = FolkTasks.words[good] ?? good, { stoops: lasts } = FolkTasks.lasts;
    const end = `to the ${from.role} for ${word}`, on = `to the ${to.role} with ${word}`;
    return [{ end, to: from }, { end, stoops: 'takes', lasts, act: 'lifts' }, { end: on, to },
      { end: on, stoops: 'sets', lasts, act: 'lays' }];
  }
  // Where one stands to push a cart that stands at its place.
  static behind({ floor, at: [x, y], facing }: Stand): Stand {
    const { pushed } = FolkWalks;
    return { floor, facing, at: [x - Math.cos(facing) * pushed, y - Math.sin(facing) * pushed] };
  }
  private carts({ trade: { carts }, post }: Hand): Step[] | undefined {
    const own = carts && this.barrows.some(b => b.place === post && !b.by);
    if (!own || this.stock.asks(post, carts.good)) { return undefined; }
    const to = this.stock.places.find(p => p.role === carts.to)!, home = FolkTasks.behind(post);
    const end = `to the ${to.role} with the king's tenth`, back = 'back with an empty cart';
    const { holds, indoors } = FolkTasks.lasts;
    return [{ end, to: home }, { end, does: 'stands', lasts: holds, act: 'takes hold' }, { end, to },
      { end, does: 'stands', lasts: indoors, act: 'unloads', indoors: true }, { end: back, to: home },
      { end: back, does: 'stands', lasts: holds, act: 'lets go' }];
  }
  // What should have come and has not: they go and ask whoever should have brought it.
  private minds(s: Hand): Step[] | undefined {
    const { minds } = s.trade, late = minds && this.stock.places.find(p => p.role === minds.role
      && this.stock.without(p, minds.good) > minds.after);
    const whom = late && this.nearest(s, minds.asks);
    if (!whom) { return undefined; }
    this.stock.asked(late, minds.good);
    s.asks = whom;
    const end = `to ask the ${whom.soul.trade} after ${FolkTasks.words[minds.good] ?? minds.good}`;
    return [{ end, to: FolkTasks.beside(whom, s) }, { end, does: 'talks', lasts: FolkTasks.lasts.asks, act: 'asks' }];
  }
  private nearest(s: Hand, trade: string): Hand | undefined {
    const far = (o: Hand): number => Math.hypot(o.at[0] - s.at[0], o.at[1] - s.at[1]) + (o.floor === s.floor ? 0 : 40);
    return this.some.filter(o => o.soul.trade === trade && !o.within).sort((a, b) => far(a) - far(b))[0];
  }
  // An arm's length from somebody, on the side that one comes from.
  static beside({ at: [x, y], floor }: Pick<Hand, 'at' | 'floor'>, { at: [u, v] }: Pick<Hand, 'at'>): Stand {
    const turn = Math.atan2(v - y, u - x);
    return { floor, at: [x + Math.cos(turn) * 0.95, y + Math.sin(turn) * 0.95], facing: turn + Math.PI };
  }
  // Nothing waits: at their own place, one thing of theirs after another.
  rests({ trade: { rests, treads }, post, soul }: Hand, by: number): Step[] {
    const to = (treads && this.tread(soul.id)) ?? post.keeper ?? post, does = rests[Math.floor(by * rests.length)]!;
    const end = does === 'keeps' ? `to keep the ${post.role}` : 'to rest until there is work';
    return [{ end, to, idle: true }, { end, does, lasts: does === 'sits' ? 25 + 20 * by : 4 + 5 * by, idle: true }];
  }
}
