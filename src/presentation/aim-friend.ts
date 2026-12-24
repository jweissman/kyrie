import type { Promoted } from './glance-types';

// Someone to take along, led where the aim's fight is beyond who goes (Outmatched), in the aim's gold; a talk with
// them, for the asking to come along inside it.
export class AimFriend {
  static asking(a: Promoted): Promoted {
    const ask = a.for ? undefined
      : a.inside?.find(x => x.whys?.includes('companion') || x.aspects.includes('companionship'));
    return { ...a, continues: true, aspects: ['undertaking', ...a.aspects.filter(x => x !== 'undertaking')],
      ...ask ? { for: ask.command } : {} };
  }
  // With no help here, and nothing of its own leading here but ways on to the unseen, the way out toward the town
  // leads in their place: whom to ask is there (OR-10869: a warrior of talirawe, told at the adit's mouth to ask
  // Thamior in the town, had been led back in among the goblins and out again, and then nowhere). Else nothing said.
  static out(acts: Promoted[], own: Promoted[], town: () => Promoted[]): { acts?: Promoted[] } {
    const out = own.some(a => !['leads', 'deeper', 'onward'].includes(a.why)) ? acts : town();
    return out === acts ? {} : { acts: out };
  }
}
