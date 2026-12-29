import { describe, expect, it } from 'bun:test';
import { SuggestAdventures } from '../src/cli/suggest-adventures';

// `kyrie suggest`'s shapes of the whole corpus (test/small/suggest holds the rest): every adventure read, its scene
// scripts lowered, which costs as much as the corpus raised to scripts (OR-7825), so it runs with the suite, not the
// push lane.
describe('kyrie suggest, over every adventure', () => {
  it('reads each adventure\'s shape, and suggests the least written of first', () => {
    const shapes = SuggestAdventures.shapes();
    expect(shapes.length).toBeGreaterThan(30);
    // A Wonder is declared by few, and none holds enough of them for a wonder-tranche (Windfall's orchard, the Going
    // Bank's breathing wall, the Tail-Race's lit loch, Wet Drusilla's jars under the Silver, Over Exall's whale and the
    // Cleave's Cerise, the Mother glowing in her silk under the hub, the Organ Stair's four pipes in the Cut, the
    // airless heart of Woadsel's Candle Ice, Selve's wake-lilies, Sennow's next
    // year's sky, Ombry's glimmer-thorn, the Pan that sings under the Mild Intention, the clam gardens of the Seaward
    // Flat, Rejoinder's Reply, the Sellow's Leaner, Old Winnard, Brattle's late thunder, the Pellmouth's open
    // sea-floor, Cullet's Fall, the Dowager on Skelder Moor, the candlewings' orchard and
    // Ostrel's drift-whale, the first; and the Brazier, who lies across Kettlewarm's dale and warms it).
    expect(shapes.filter(s => s.counts.wonder > 0).map(s => s.id)).toEqual(['candlewing', 'cleave', 'dryfleet',
      'glassfall', 'goingbank', 'haywad', 'kettlewarm', 'latethunder', 'leaven', 'lowlight', 'ombry', 'overexall',
      'pitchpass', 'rejoinder', 'sennow', 'seventhdark', 'stillhours', 'tailrace', 'wetdrusilla', 'whaleface',
      'windfall', 'winnard', 'woadsel']);
    expect(SuggestAdventures.report(shapes).join('\n')).toContain('a wonder-tranche: 0 of');
  }, 60000);
});
