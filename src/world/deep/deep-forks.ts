import { Throughways } from '../../topology/throughways';
import { KyrTemplates } from '../kyr-template';
import { DeepBelow } from './deep-below';
import type { DeepLayout, DeepLevel } from './deep-layout';
import type { DeepContent } from './deep-pacing';
import { DeepSounds } from './deep-sounds';

// On a level drawn as a shape (DeepShapes), a choice of way is a choice: where the ways part, something is told of each
// before one is taken, who is that way or that nobody is (OR-10896); and the arrival shows the level's end, answered
// when the company comes there. Its words are the sounds' (data/generation/deep/sounds.kyrt).
export class DeepForks {
  static lines(layout: DeepLayout, content: readonly DeepContent[]): string[] {
    return layout.levels.filter(l => l.shape)
      .flatMap(level => [...this.told(layout, level, content), ...this.met(level)]);
  }
  // The places on the way through a level where its ways part, and the rooms they lead to.
  static forks(layout: DeepLayout, level: DeepLevel): Map<string, string[]> {
    const ids = new Set(level.rooms.map(r => r.id)), { from, to } = level.shape!;
    return new Throughways({ entry: from, places: level.rooms.map(r => ({ id: r.id, depth: 0 })),
      ways: layout.links.filter(l => ids.has(l.a) && ids.has(l.b)) }, to).forks();
  }
  private static told(layout: DeepLayout, level: DeepLevel, content: readonly DeepContent[]): string[] {
    return [...this.forks(layout, level)].flatMap(([at, rooms]) => rooms.flatMap(room => {
      const d = content.find(c => c.room.id === room)?.dwellers;
      return [...this.kyr('quiet', { at, room }),
        ...d && !d.elite && d.group.temperament === 'wary' ? this.kyr('soft', { at, room, band: d.id }) : []];
    }));
  }
  private static met(level: DeepLevel): string[] {
    const { met, from, to } = level.shape!;
    return this.kyr(`met_${met}`, { from, to, warden: DeepBelow.keeper(level) });
  }
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(DeepSounds.template, group, values, 'deep forks');
  }
}
