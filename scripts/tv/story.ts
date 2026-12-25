import type { CampaignView } from '../../src/campaign-view';
import type { CampaignEvent } from '../../src/record';
import type { Said } from '../../src/session/said-record';
import { PlayerView } from '../../src/presentation/player-view';
import { Typography } from '../../src/presentation/typography';
import type { Beat } from '../teleplay';

// One line as it was told, and what told it: the observation or the rule by its id, whom it was told of if it is said
// near someone, or by someone who had no part in the act (near), and whether it is the place itself (place: its
// fixtures, and why and how a life came there).
export type Told = Said[number] & { from?: string; near?: string; place?: true };
// An episode is one story, from its trouble to its end (DR-407, OR-11197: "the big thing is just incoherence"). What an
// act or a telling is of is the module instance it was written in (fever__dosed_by is the fever's), read from the
// engine's own ids and never from its words. Kept: the life's way in, the story's acts and tellings, and what was done
// on the way of its aim (led); of what is told there, the story's own, the answer to the act, and the place. A cart in
// a ditch, a parade and a tinker's daughter were three other stories in the first episode.
export class TvStory {
  constructor(private readonly id: string) {}
  own(id?: string): boolean { return id?.split('__')[0] === this.id; }
  // An act of the story's own: one written in it, or its own people taken on; not a bare word with one of them.
  acts(row: { id: string; does?: string }): boolean {
    return this.own(row.does) || (this.own(row.id) && !!row.does?.startsWith('recruit('));
  }
  of(beats: Beat[]): Beat[] {
    return beats.filter(b => b.turn < 0 || b.led || this.own(b.act))
      .map(b => ({ ...b, said: b.said.filter(l => this.tells(l)) }));
  }
  private tells(l: Told): boolean {
    if (l.near) { return this.own(l.near); }
    return l.from ? this.own(l.from) || !!l.place : l.kind !== 'place';
  }
  // What told each line of a turn: the world's words by what was perceived in it, the place's by what is seen there,
  // and a greeting or a word in passing (voiced) by whoever gave it, where the act was not with them.
  static sources(campaign: CampaignView, said: Said, event?: CampaignEvent): Told[] {
    const seen = [...event?.perceptions ?? [], ...PlayerView.observe(campaign).observations]
      .map(p => ({ id: p.id.split('@')[0]!, text: this.plain(p.text) }));
    const party = new Set([...campaign.readout.inhabitants.party ?? [], ...event?.action.split(/[(),]/) ?? []]);
    const passing = (event?.voiced ?? []).filter(v => v.actor && !party.has(v.actor));
    return said.map(line => {
      const text = this.plain(line.text), by = passing.find(v => text.includes(this.plain(v.text)))?.actor;
      const from = seen.find(p => p.text.includes(text) || text.includes(p.text))?.id;
      const def = campaign.module.observations?.find(o => o.id === from);
      const near = by ?? (def?.anchor === 'near' ? def.place : undefined);
      // Why a life came there is the way in's; what it tells of someone or somewhere else is another errand's.
      const place = def?.aspect === 'fixture' || (def?.aspect === 'feature' && !def.about && from?.startsWith('origin__'));
      return { ...line, ...from ? { from } : {}, ...near ? { near } : {}, ...place ? { place: true as const } : {} };
    });
  }
  private static plain(text: string): string { return Typography.plain(text).replace(/[‘’]/g, '\''); }
}
