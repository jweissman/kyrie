import { PutQuestions } from 'kyr-lang';
import { Telling } from '../narrative/telling';
import type { Choice } from './choice-list';
import { CompanyRecall } from './company-recall';
import type { Why } from './glance-types';
import { Keeper } from './keeper';
import type { FrameRow, FrameRows, PlayerFrame } from './player-frame';
import { Telling as Told, type Since } from './telling';

// Whoever here the company has spoken with before and who has something new for it (OR-12411): what they would say now
// for something that has changed since, not said yet (Telling.changed: "'Did you see him? He killed another!'"), or a
// question the company could not have put to them then. A blind player had saved a hero's name and come home, and the
// boy who plays at being him stood on the fifth page after the landing's first, no row nor mark leading to him.
// Once, until they are spoken to: what was so when the company last spoke with them is old, asked or not.
// So with whoever has a question of their own to put (PutQuestions), met before or not, where what they ask about has
// come of the journey: a herb-wife who had seen her mother's bell come home had it to ask where it was, and stood on
// no row of the page (OR-12642). What a stranger would ask of anyone who came is no news.
// words: whether they have words of their own for it, or such a question, which the talk itself says; asked: the
// company's questions to them, those whose answer teaches it something before the rest.
export interface News { words: boolean; asked: readonly string[] }
export class Anew {
  static of(frame: PlayerFrame): ReadonlyMap<string, News> {
    return frame.reading('anew', () => {
      const words = new Set([...this.words(frame), ...this.puts(frame)]), asked = this.asked(frame);
      return new Map([...words, ...asked.map(([who]) => who)].map(who => [who, { words: words.has(who),
        asked: asked.flatMap(([of, act]) => of === who ? [act] : []) }]));
    });
  }
  // Why somebody so is led to, borne out by an act of their talk (DR-010): the talk, where it is their own words; else
  // the first of the questions there is a row for among what is new to say to them (fresh), for the page to find again
  // inside (Promotion.inside). And the one that would teach the company something, which alone is drawn blue.
  static led(news: News | undefined, fresh: Choice[]):
    { learned?: Choice; whys: Why[]; leaves: Partial<Record<Why, string>> } {
    const asked = (news?.asked ?? []).flatMap(a => fresh.find(c => c.command === a) ?? []);
    const learned = asked.find(c => c.teaches);
    return { ...learned ? { learned } : {}, whys: news?.words || asked.length ? ['anew'] : [],
      leaves: !news?.words && asked[0] ? { anew: asked[0].command! } : {} };
  }
  private static words(frame: PlayerFrame): string[] {
    const { campaign } = frame, recall = CompanyRecall.of(campaign);
    return frame.rows.filter(r => r.action.schema === 'talk_to').flatMap(r => {
      const who = r.action.bindings?.person, since = who && this.since(frame, who);
      const when = since && Telling.changed(campaign, who, words => recall.heard(words, who));
      return when && frame.knowing.newly(when, since) ? [who] : [];
    });
  }
  // Who would put a question were they spoken to now. One met before has not had it to put till now, or would have.
  private static puts(frame: PlayerFrame): string[] {
    const { campaign } = frame, { world, playerActor: company } = campaign;
    const here = new Set(frame.rows.flatMap(r => r.action.schema === 'talk_to' ? [r.action.bindings?.person ?? ''] : []));
    if (!company || !here.size) { return []; }
    return [...PutQuestions.by(campaign.module.rules ?? [])].filter(([who, rules]) => {
      const spoken = here.has(who) && world.apply(PutQuestions.greeting(who, company));
      const theirs = spoken ? rules.filter(r => spoken.test(r.when)) : [];
      if (!spoken || !theirs.length) { return false; }
      const met = CompanyRecall.of(campaign).talkedAt(who) !== undefined;
      return met || theirs.some(r => Told.newly(spoken, r.when, this.changed(frame, who, 0)));
    }).map(([who]) => who);
  }
  private static asked(frame: PlayerFrame): [string, string][] {
    const [first, then]: [FrameRows[number][], FrameRows[number][]] = [[], []];
    for (const r of frame.spoken.filter(x => this.newly(frame, x))) {
      (frame.knowing.teaches(r.action) ? first : then).push(r);
    }
    return [...first, ...then].map(r => [r.action.speaker!, r.choice.id]);
  }
  // Not a word of the rules said to them (Givers), nor a question asked again, nor what is had of them for coin or work
  // (Keeper.serving): a purse filled since, or a hurt taken, is no news of theirs.
  private static newly(frame: PlayerFrame, { action }: FrameRow): boolean {
    if (action.addressee || action.recalls || !action.requires || Keeper.serving.has(action.schema ?? '')) { return false; }
    const since = this.since(frame, action.speaker!);
    return !!since && frame.knowing.newly(action.requires, since);
  }
  // What has changed since the company last spoke with them: nothing for somebody it never has, nor while it does.
  private static since(frame: PlayerFrame, who: string): Since | undefined {
    return frame.reading(`since ${who}`, () => {
      const { campaign } = frame, at = CompanyRecall.of(campaign).talkedAt(who);
      return at === undefined || at >= campaign.history.length ? undefined : this.changed(frame, who, at);
    });
  }
  private static changed({ campaign }: PlayerFrame, who: string, at: number): Since {
    return { deltas: campaign.history.slice(at).map(e => campaign.changed(e)),
      about: new Set([who, campaign.playerActor ?? 'party']), back: new Set() };
  }
}
