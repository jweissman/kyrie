import type { Rule } from '../presentation/grouping-types';

// Where what is done about who goes with the company is grouped (ChoiceGrouping.rules): asked along, on a wage or a
// share, told to wait, come back for, and parted with.
export class CompanyChoices {
  static readonly rules: Record<string, Rule> = {
    lead: { slot: 'target', param: 'companion', path: ['Ask {them} to come with you'] },
    // What joining costs, where it costs anything (the terminal line: Cyril's 6 coin was said only in her reply).
    recruit: { slot: 'target', param: 'recruit', path: ['Ask {recruit} to join the company{hirefee}'] },
    offer_share: { slot: 'target', param: 'recruit', path: ['Offer {recruit} a share in place of a wage'],
      terms: 'an equal part of the coin' },
    // What a share asked for is answered with, each by what comes of it.
    grant_share: { slot: 'target', param: 'retainer', path: ['Give {retainer} an equal share'],
      terms: 'owed 6 coin at parting', now: 'now, and 6 at parting' },
    refuse_share: { slot: 'target', param: 'retainer', path: ['Hold {retainer} to the week'],
      terms: 'gone when the week is out' },
    part_ways: { slot: 'target', param: 'companion', path: ['Let {them} make {their} own way'] },
    send_off: { slot: 'target', param: 'companion', path: ['Tell {them} not to wait for you'] },
    // What is told to whoever has joined (the owner, 16 November: through the companion, as a real act). By name, as
    // the rules title it ("Ask Dai Probert to wait here"): {them} reads the companion's pronoun, and a retainer is
    // none, so the menu had said "Ask them to stay here" (offer-parity, 25 November).
    hold_here: { slot: 'target', param: 'retainer', path: ['Ask {retainer} to wait here'] },
    part_with: { slot: 'target', param: 'retainer', path: ['Part with {retainer}'] },
    pay_off: { slot: 'target', param: 'retainer', path: ['Pay {retainer} off, and part'] },
    call_on: { slot: 'target', param: 'retainer', path: ['Ask {retainer} to come on again'] },
  };
}
