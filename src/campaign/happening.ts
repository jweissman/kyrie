import { ObservationText, type EventLine, type World } from 'kyr-lang';

export type Happening = { id: string; text: string; kind: 'event';
  lines?: EventLine[]; rivals?: string[] };

// Render each voice against the same binding and world as the event. A replay keeps
// the words that were heard even if a name or a measure later changes.
export class Happenings {
  static heard(id: string, say: string, parts: EventLine[] | undefined,
    at: { next: World; binding: Record<string, string>; rivals: string[] }): Happening {
    const { next, binding, rivals } = at;
    const lines = parts?.map(l => ({ ...l, text: ObservationText.render(l.text, next, true, binding) }));
    const text = lines ? lines.map(l => l.text).join(' ') : ObservationText.render(say, next, true, binding);
    return { id, text, kind: 'event', ...lines ? { lines } : {}, ...rivals.length ? { rivals } : {} };
  }
}
