import type { Promoted } from './glance-types';

// Someone to take along, led where the aim's fight is beyond who goes (Outmatched), in the aim's gold; a talk with
// them, for the asking to come along inside it, before whatever else their talk was led for (OR-12449).
export class AimFriend {
  static asking(a: Promoted): Promoted {
    const ask = a.inside?.find(x => x.whys?.includes('companion') || x.aspects.includes('companionship'));
    return { ...a, continues: true, aspects: ['undertaking', ...a.aspects.filter(x => x !== 'undertaking')],
      ...ask ? { for: ask.command, inside: [ask, ...a.inside!.filter(x => x !== ask)] } : {} };
  }
  // With no help here, and nothing of its own leading here but ways on to the unseen, the way out toward the town
  // leads in their place: whom to ask is there (OR-10869: a warrior of talirawe, told at the adit's mouth to ask
  // Thamior in the town, had been led back in among the goblins and out again, and then nowhere). Nor does an act keep
  // the company from it that its row asks of again (Marks.ask): the light giving out before it is done, a rest or an
  // hour's work in the halls had led a hurt company to sit in the dark till what goes about there came on it (OR-8125,
  // s7's thief). Else nothing said.
  static out(acts: Promoted[], own: Promoted[], town: () => Promoted[]): { acts?: Promoted[] } {
    const bare = ['leads', 'deeper', 'onward', 'out'];
    const out = own.some(a => !bare.includes(a.why) && !a.marks.some(m => m.ask)) ? acts : town();
    return out === acts ? {} : { acts: out };
  }
}
