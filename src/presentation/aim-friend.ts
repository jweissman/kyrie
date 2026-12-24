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
}
