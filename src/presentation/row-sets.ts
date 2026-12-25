import { Processes, WayBars } from '../process';
import { Companions } from './companions';
import type { FrameRow, FrameRows } from './player-frame';

// What the glance reads of the rows by their acts alone (Glance's reading): each a set of their choices' ids.
export class RowSets {
  static of(world: Parameters<typeof WayBars.bars>[0] & Parameters<typeof Processes.ending>[0], rows: FrameRows) {
    return {
      // What is said to someone and is the author's word to say (a topic, a line spoken), never a word of the rules
      // said in their talk (asking them to join, for care: OR-9500), which is no question to learn by.
      speakers: this.which(rows, r => !!r.action.speaker && !r.action.addressee),
      again: this.which(rows, r => !!r.action.recalls),
      willing: this.which(rows, r => (!!r.action.speaker && (r.action.success ?? []).some(c => c.kind === 'assert'
        && c.call?.name === 'willing' && c.call.args[0] === r.action.speaker)) || Companions.enlists(r.action)),
      enlists: this.which(rows, r => Companions.enlists(r.action)),
      // What gives the company a room it keeps, or a house (the rules' keepsRoom, ownsHome), by what it does.
      homing: this.which(rows, r => (r.action.success ?? []).some(c => c.kind === 'assert'
        && ['keepsRoom', 'ownsHome'].includes(c.call?.name ?? ''))),
      // What would each bring a story here to one of the ends it may come to (ProcessEnds).
      ends: this.which(rows, r => Processes.ending(world, r.action)),
      // Of those, what answers one who goes with the company and has asked it (a favour), by where the answer stands.
      asks: new Map(rows.flatMap(r => {
        const at = Processes.asked(world, r.action);
        return at ? [[r.choice.id, at] as const] : [];
      })),
      // The acts that would bar a way (a wall built back up across the stair).
      bars: this.which(rows, r => WayBars.bars(world, r.action)),
      // The acts that write only that they were tried (listening, touching): what comes of one is what it tells.
      tries: this.which(rows, r => !!r.action.success?.length && r.action.success.every(c => c.call?.name === 'tried')),
    };
  }
  private static which(rows: FrameRows, of: (r: FrameRow) => boolean): Set<string> {
    return new Set(rows.filter(of).map(r => r.choice.id));
  }
}
