import text from '../../../data/generation/deep/history.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import type { DeepLayout, DeepRoom } from './deep-layout';
import type { DeepPurpose, Valuable } from './deep-purposes';

// What came after the makers, left in the rooms they made (purpose.after, by the kind of kingdom that followed them,
// and purpose.fallen, by how that kingdom fell): a line added to how a room looks, a document in the kingdom's own
// letters that tells of it when read, a barrier they built across a way that can be pulled down, a thing of worth
// they left, or hid. The site is the makers' first and its successors' after: what each did to it is still there.
export interface Alteration {
  role: string; scene?: string;
  document?: { name: string; shut: string; label: string; text: string };
  barrier?: { to: string; name: string; text: string; down: string; label: string };
  valuable?: Valuable;
  hidden?: { found: string; valuable: Valuable };
}
export class DeepHistory {
  static readonly q = JSON.stringify;
  static readonly template = KyrTemplates.parse(text);
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep history');
  }
  static lines(layout: DeepLayout, alterations: Alteration[], values: Record<string, string>): string[] {
    const rooms = layout.levels.flatMap(l => l.rooms);
    return alterations.flatMap((a, n) => {
      const room = rooms.find(r => r.role === a.role);
      if (!room) { return []; }
      const id = `${room.id}_after${n}`;
      return [...a.scene ? this.kyr('scene', { id, room: room.id, scene: this.fill(a.scene, values) }) : [],
        ...a.document ? this.document(`${id}_doc`, room, { ...a.document, text: this.fill(a.document.text, values) }) : [],
        ...a.barrier ? this.barrier(`${id}_bar`, layout, { room, ...a.barrier }) : [],
        ...a.valuable ? this.kyr('find', { id, name: a.valuable.name, kind: a.valuable.id, room: room.id }) : [],
        ...a.hidden ? this.hidden(`${id}_cache`, room, a.hidden) : []];
    });
  }
  // What a room's look promises, found by searching it (DeepRole.finds): played in cov13, burned bones with "a bead
  // or two among them" gave a search nothing.
  static finds(layout: DeepLayout, purpose: DeepPurpose): string[] {
    const all = Object.values(purpose.valuables ?? {}).flat();
    return layout.levels.flatMap(l => l.rooms).flatMap(r => (r.finds ?? []).flatMap((f, n) => {
      const valuable = all.find(v => v.id === f.valuable);
      return valuable ? this.hidden(`${r.id}_promised${n}`, r, { found: f.found, valuable }) : [];
    }));
  }
  // The kinds of worth they left, declared with the site's own.
  static kinds(alterations: Alteration[]): Valuable[] {
    return alterations.flatMap(a => [...a.valuable ? [a.valuable] : [], ...a.hidden ? [a.hidden.valuable] : []]);
  }
  static fill(text: string, values: Record<string, string>): string {
    return text.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
  }
  // Read, it says what they wrote, once, and the company knows of the kingdom that came after the makers.
  private static document(id: string, room: DeepRoom, d: NonNullable<Alteration['document']>): string[] {
    return this.kyr('document', { id, room: room.id, name: d.name, shut: d.shut,
      read: `You have read ${d.name.replace(/^an? /, 'the ')}.`, label: d.label, text: d.text });
  }
  private static barrier(id: string, layout: DeepLayout, b: NonNullable<Alteration['barrier']> & { room: DeepRoom }):
    string[] {
    const rooms = layout.levels.flatMap(l => l.rooms);
    const way = layout.links.find(l => !l.mechanism && [l.a, l.b].includes(b.room.id)
      && rooms.some(r => r.role === b.to && [l.a, l.b].includes(r.id)));
    if (!way) { return []; }
    return this.kyr('barrier', { id, way: way.id, name: b.name, text: b.text, down: b.down, label: b.label });
  }
  // Something hidden, found by searching where it was hidden, and told there while it is still there.
  private static hidden(id: string, room: DeepRoom, h: NonNullable<Alteration['hidden']>): string[] {
    return this.kyr('hidden', { id, room: room.id, found: h.found, name: h.valuable.name, kind: h.valuable.id });
  }
}
