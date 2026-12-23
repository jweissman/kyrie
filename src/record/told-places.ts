import type { CampaignEvent } from './command-event';

// The places a command's telling named (CampaignEvent.places, and the directions its perceptions gave), and who named
// each, read of its entry (ToldNames, src/campaign/told-names.ts, finds them as the act is told).
export class ToldPlaces {
  // A rule can name a place through a binding, or say different words on a second hearing.
  // Use the references resolved as the lines were heard, including a direction given by a
  // second voice in a conversation. Stage directions have no speaker.
  static by(event: CampaignEvent, place: string): string | undefined {
    for (const p of event.perceptions ?? []) {
      if (event.unsaid?.includes(p.id)) { continue; }
      const direction = p.directions?.find(d => d.place === place);
      if (direction) { return direction.by; }
    }
    return event.speaker;
  }
  static places(event: CampaignEvent, unsaid = event.unsaid): string[] {
    const places = new Set(event.places);
    for (const p of event.perceptions ?? []) {
      if (unsaid?.includes(p.id)) { continue; }
      for (const d of p.directions ?? []) { places.add(d.place); }
    }
    return [...places];
  }
}
