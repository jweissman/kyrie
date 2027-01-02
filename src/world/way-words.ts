// What a way is or leads to, and what is said of it: why it is shut, where it is. With nothing said it is as any other.
// nobody: what is said besides to whoever has no calling.
export interface WayTold { title: string; says?: string; nobody?: string }

// The ways of a place that have a name, by its kind and the way's own id in it (DR-702): one that is shut says what it
// will lead to before there is anything there.
export class WayWords {
  private static readonly all: Readonly<Record<string, WayTold>> = {
    'hall-of-the-tree great_gate': { title: 'The great gate',
      says: 'It is barred for the night, and opens to whoever carries the king\'s letter.' },
    'hall-of-the-tree porters_way': { title: 'The porters\' way',
      says: 'It runs under the court to the guardroom, and is the quickest way back to the hall.' },
    'hall-of-the-tree near_stair': { title: 'The stair to the undercroft',
      says: 'Down under the hall, where the rats are.',
      nobody: 'Whoever goes as nobody in particular goes as a mage.' },
    'hall-of-the-tree west_steps': { title: 'The stair in the west tower', says: 'Up to the walk over the gate.' },
    'hall-of-the-tree east_steps': { title: 'The stair in the east tower', says: 'Up to the walk over the gate.' },
    'over-the-gate west_steps': { title: 'The stair in the west tower', says: 'Down to the road.' },
    'over-the-gate east_steps': { title: 'The stair in the east tower', says: 'Down to the road.' },
    'the-kings-road great_gate': { title: 'The great gate', says: 'Back to the arcade and the hall.' },
    'the-kings-road city_road': { title: 'The road down the hill', 
      says: 'Nobody goes down at night without a letter for the captain over the gate. ' +
        'One was written under the hall, and never sent.' },
    'gatehouse way_to_the_hall': { title: 'The road up the hill', says: 'To the King\'s Court, and the great gate above it.' },
    'gatehouse road_to_the_city': { title: 'The road to the city', says: 'Over the heath, and through the forest to Wending Cross.' },
    'gatehouse court_stair': { title: 'The stair in the court', says: 'Up to the walk on the wall.' },
    'gatehouse tower_stair': { title: 'The tower stair', says: 'Up to the captain\'s room.' },
    'gatehouse cellar_stair': { title: 'The cellar stair', says: 'Down to the undercroft.' },
    'gatehouse lock_up_stair': { title: 'The stair to the lock-up' },
    'gatehouse-over court_stair': { title: 'The stair in the court', says: 'Down to the court.' },
    'gatehouse-over tower_stair': { title: 'The tower stair', says: 'Down to the guardroom.' },
    'gatehouse-over west_wall': { title: 'The west wall', says: 'Only the watch goes on from here.' },
    'gatehouse-over east_wall': { title: 'The east wall', says: 'Only the watch goes on from here.' },
    'gatehouse-under cellar_stair': { title: 'The cellar stair', says: 'Up to the store.' },
    'gatehouse-under lock_up_stair': { title: 'The stair from the lock-up', says: 'Up to the porter\'s lodge.' },
    'wending-cross east_road': { title: 'The east road', says: 'Through the forest, to Dun Rierdan.' },
    'forest-road to_the_village': { title: 'The road to Wending Cross' },
    'forest-road to_the_city': { title: 'The road to Dun Rierdan', says: 'Down to the gate.' },
    'forest-road kings_road': { title: 'The King\'s Road', says: 'It goes to Pentrice, and nobody is on it tonight.' },
    // Of its north wall, from the west.
    'hall-of-the-tree gate_4': { title: 'The king\'s lodging' },
    'hall-of-the-tree gate_6': { title: 'The queen\'s garden' },
    'hall-of-the-tree gate_8': { title: 'The council chamber' },
    'hall-of-the-tree gate_10': { title: 'The vestry' },
    'hall-of-the-tree gate_12': { title: 'The scholars\' rooms' },
    'hall-of-the-tree gate_14': { title: 'The map room' },
    // Of its south wall, from the west.
    'hall-of-the-tree gate_3': { title: 'The buttery', says: 'It is bolted on the other side.' },
    'hall-of-the-tree gate_5': { title: 'The servants\' hall' },
    'hall-of-the-tree gate_7': { title: 'The guardroom', says: 'It is bolted on the other side.' },
    'hall-of-the-tree gate_9': { title: 'The armoury' },
    'hall-of-the-tree gate_11': { title: 'The steward\'s rooms' },
    'hall-of-the-tree gate_13': { title: 'The guests\' lodging' },
    'hall-of-the-tree gate_15': { title: 'The treasury' },
    // And at either end.
    'hall-of-the-tree gate_17': { title: 'The stables' },
    'hall-of-the-tree gate_19': { title: 'The bakehouse' },
    'hall-of-the-tree gate_20': { title: 'The old library', says: 'It is bolted on the other side.' },
    'hall-of-the-tree buttery_door': { title: 'The buttery\'s own door', says: 'It is bolted on this side, and comes out in the hall.' },
    'hall-of-the-tree old_door': { title: 'The old library\'s own door', says: 'It is bolted on this side, and comes out in the hall.' },
  };
  static of(kind: string, way: string): { told?: WayTold } {
    const told = this.all[`${kind} ${way}`];
    return told ? { told } : {};
  }
}
