import type { World } from 'kyr-lang';
import { Membership } from '../campaign/membership';

// What someone is called in a label beside them, by their pronouns (the Lull's 5: "Ask them to come with you", of a
// man whose pronouns are he). Without any, they are "them".
export class PronounWords {
  static readonly forms: Record<string, { them: string; their: string }> = {
    pron_he: { them: 'him', their: 'his' }, pron_she: { them: 'her', their: 'her' }, pron_it: { them: 'it', their: 'its' } };
  static of(world: World | undefined, who: string | undefined, form: 'them' | 'their'): string {
    const pronoun = world && who && world.relates('pronouns') ? Membership.pronouns(world, who) : undefined;
    return this.forms[`pron_${pronoun ?? ''}`]?.[form] ?? form;
  }
}
