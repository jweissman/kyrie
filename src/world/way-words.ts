// What a way is or leads to, and what is said of it: why it is shut, where it is. With nothing said it is as any other.
export interface WayTold { title: string; says?: string }

// The ways of a place that have a name, by its kind and the way's own id in it (DR-702): one that is shut says what it
// will lead to before there is anything there.
export class WayWords {
  private static readonly all: Readonly<Record<string, WayTold>> = {
    'hall-of-the-tree great_gate': { title: 'The great gate',
      says: 'It is barred for the night, and opens to whoever carries the king\'s letter.' },
    'hall-of-the-tree porters_way': { title: 'The porters\' way',
      says: 'It runs under the court to the guardroom, and is the quickest way back to the hall.' },
    'hall-of-the-tree west_steps': { title: 'The stair in the west tower', says: 'Up to the walk over the gate.' },
    'hall-of-the-tree east_steps': { title: 'The stair in the east tower', says: 'Up to the walk over the gate.' },
    'over-the-gate west_steps': { title: 'The stair in the west tower', says: 'Down to the road.' },
    'over-the-gate east_steps': { title: 'The stair in the east tower', says: 'Down to the road.' },
    'the-kings-road great_gate': { title: 'The great gate', says: 'Back to the arcade and the hall.' },
    'the-kings-road city_road': { title: 'The road to the city', says: 'There is a bar across it until dawn.' },
    // Of its north wall, from the west.
    'hall-of-the-tree gate_4': { title: 'The king\'s lodging' },
    'hall-of-the-tree gate_6': { title: 'The queen\'s garden' },
    'hall-of-the-tree gate_8': { title: 'The council chamber' },
    'hall-of-the-tree gate_10': { title: 'The vestry' },
    'hall-of-the-tree gate_12': { title: 'The scholars\' rooms' },
    'hall-of-the-tree gate_14': { title: 'The map room' },
    // Of its south wall, from the west.
    'hall-of-the-tree gate_1': { title: 'The kitchens' },
    'hall-of-the-tree gate_3': { title: 'The buttery' },
    'hall-of-the-tree gate_5': { title: 'The servants\' hall' },
    'hall-of-the-tree gate_7': { title: 'The guardroom', says: 'It is bolted on the other side.' },
    'hall-of-the-tree gate_9': { title: 'The armoury' },
    'hall-of-the-tree gate_11': { title: 'The steward\'s rooms' },
    'hall-of-the-tree gate_13': { title: 'The guests\' lodging' },
    'hall-of-the-tree gate_15': { title: 'The treasury' },
    // And at either end.
    'hall-of-the-tree gate_17': { title: 'The stables' },
    'hall-of-the-tree gate_19': { title: 'The bakehouse' },
    'hall-of-the-tree gate_18': { title: 'The library' },
    'hall-of-the-tree gate_20': { title: 'The old library' },
  };
  static of(kind: string, way: string): { told?: WayTold } {
    const told = this.all[`${kind} ${way}`];
    return told ? { told } : {};
  }
}
