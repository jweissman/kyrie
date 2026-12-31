import '../../src/boot/preload';
import { QuantityTrace } from './expedition-trace';
import { QuantityExpeditions, type Trip } from './expeditions';

// The five careful expeditions on s0 (QuantityExpeditions) made as each of the reference game's core callings beside
// the warrior, whose are the expeditions group's own (OR-2092; the owner, 28 November: a human of four callings, no
// perks, "make sure the game is interesting and plays on this basis"): the mage had fallen on the first, alone at the
// barrow's forecourt, and the thief had turned home hurt on all five, bringing nothing.
export class QuantityCallings {
  static readonly callings = ['mage', 'thief', 'monk'];
  static async run(names = this.callings): Promise<Record<string, Trip[]>> {
    const was = QuantityExpeditions.as, out: Record<string, Trip[]> = {};
    try {
      for (const calling of names) {
        QuantityExpeditions.as = `human/${calling}/Wenna`;
        QuantityTrace.on = process.env.QUANTITY_TRACE === calling;
        out[calling] = await QuantityExpeditions.run(5, { grammar: true });
      }
    } finally { QuantityExpeditions.as = was; QuantityTrace.on = false; }
    return out;
  }
}

if (import.meta.main) {
  for (const [calling, trips] of Object.entries(await QuantityCallings.run(process.argv[2]?.split(',')))) {
    console.log(calling, JSON.stringify(trips.map(t => ({ n: t.n, coin: t.coin, fell: t.fell, turned: t.approach.turned,
      deepest: t.approach.deepest, rooms: t.rooms }))));
  }
}
