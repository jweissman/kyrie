import key from '../../../data/generation/deep/mint-hunts.json';
import { Canon } from '../../canon/canon';
import { Draw } from '../land/draw';
import { Parties } from '../parties';
import { Challenge } from '../challenge';
import { DeepRooms } from './deep-rooms';

type Hunt = typeof key.watches[number];

// A captive can come from any country. Deal by the identity of the pen, even for tame beasts.
// Parties.kinds supplies structural variants (the individual dragon lineages and golem materials).
export class MintHunts {
  static pool(type: string): string[] {
    return Parties.kinds().filter(id => Canon.creature(id).type === type);
  }
  static cages(seed: string) {
    return Draw.deal(`${seed}:mint:menagerie`, this.pool('beast'), key.pens.map(p => p.id));
  }
  static lines(seed: string): string[] {
    const cages = this.cages(seed), watch = `${seed}:mint:hunters`;
    const order = [...key.watches].sort((a, b) => Draw.race(`${watch}:walk:${a.id}`)
      - Draw.race(`${watch}:walk:${b.id}`));
    return [
      ...DeepRooms.section('mint_below', {}),
      ...key.pens.flatMap(({ id, name, prize }, i) => DeepRooms.section('mint_pen', {
        id: `mint_cage_${id}`, name, x: String(i), prize, item: DeepRooms.called(prize),
        ...this.pack(cages.get(id)!)
      })),
      ...order.flatMap((h, i) => this.hunt(h, watch, i + 1))
    ];
  }
  private static pack(kind: string) {
    const count = Canon.creature(kind).alone ? 1 : Math.min(5, Math.max(1, Math.ceil(14 / Challenge.of(kind, 10))));
    const m = Parties.member(kind, count, 11);
    return { label: m.label, role: m.role, species: m.species, count: String(m.count), rank: String(m.level),
      varied: DeepRooms.varied(m.variations) };
  }
  private static hunt(h: Hunt, seed: string, turn: number): string[] {
    const [kind] = Draw.deal(seed, this.pool(h.type), [h.id]).values();
    const { left, ...words } = h;
    const values = { ...words, ...this.pack(kind!), id: `mint_hunt_${h.id}`, room: `mint_${h.room}`,
      flank: `mint_${h.flank}`, turn: String(turn), item: DeepRooms.called(h.prize) };
    return [
      ...DeepRooms.section('mint_hunt', values),
      ...[0, 1].flatMap(i => DeepRooms.section(left === (i === 0) ? 'mint_fasten' : 'mint_release',
        { ...values, n: String(i) }))
    ];
  }
}
