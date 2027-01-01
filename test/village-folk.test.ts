import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Runner, type Said } from '../src/cli/runner';
import { CompanyPortraits } from '../src/paintings/company-portraits';
import { CompanySitters } from '../src/paintings/company-sitters';
import { Likeness } from '../src/paintings/likeness';
import { Sittings } from '../src/paintings/sittings';
import type { PlaySession } from '../src/session/play-session';
import { Pursuit } from '../src/session/pursuit';
import { ScreenModel } from '../src/ui/screen-model';
import { VillageFolk } from '../src/world/village-folk';
import { FirstHour } from './support/first-hour';
import '../src/ui/portraits';

// The village a life begins in as it is met (DR-510, OR-13291): whoever keeps a place has three things at most to be
// asked, one of them who would come along, and says where one of each calling is; whoever would come today says why and
// for how much, and is taken on with the next press; and each of the twelve has a face of their own calling.
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const call = ModuleWriter.call.bind(ModuleWriter), t = 'region__s1';
class Met {
  readonly r: Runner;
  constructor(readonly s: PlaySession) { this.r = new Runner(s); }
  static async life(seed: string) { return new Met((await FirstHour.made('warrior', undefined, seed)).s); }
  get world() { return this.s.campaign.world; }
  coin(): number { return this.world.number(call('quantity', 'party', 'gold')); }
  // Stood where they are, the way there no part of what is read here.
  to(place: string): void {
    this.commit([{ kind: 'retract', call: call('at', 'party', this.world.one('at', 'party')!) },
      { kind: 'assert', call: call('at', 'party', `${t}_${place}`) }]);
    this.r.said('look');
  }
  commit(effects: Parameters<typeof this.world.apply>[0]): void {
    (this.s.campaign as unknown as { commit(w: unknown): void }).commit(this.world.apply(effects));
  }
  async act(id: string): Promise<Said> {
    const said = await this.r.ask(JSON.stringify({ act: id }));
    if ('error' in said) { throw new Error(`${id}: ${said.error}`); }
    return said;
  }
  // Turned to, whoever speaks first.
  async talk(who: string): Promise<Said> {
    const said = await this.r.ask(JSON.stringify({ act: `talk_to(${who})` }));
    return 'error' in said ? this.act(`talk:${who}`) : said;
  }
  name(who: string): string { return this.s.campaign.module.entities.find(e => e.id === who)!.name.split(',')[0]!; }
  // Those for hire in the first part of the day, which is the one a life begins in: each by their calling, and where.
  about(): { id: string; at: string }[] {
    return VillageFolk.callings.map(c => ({ id: `${t}_hire_${c}`, at: this.world.one('at', `${t}_hire_${c}`)! }));
  }
  hire(who: string): number { return this.world.number(call('hire', who)); }
  willing(who: string): boolean { return this.world.test(call('willing', who, 'party')); }
  // Whether they come only with a company that has been down to the crypt (OR-13625).
  after(who: string): boolean { return this.s.campaign.module.rules!.some(r => r.id === `${who}_minded`); }
  // What somebody here can be asked: each question of their own, and the news of the country round as one. Not what the
  // life came to ask them (the lost sister's), which is its origin's.
  asks(who: string): string[] {
    const theirs = this.s.campaign.offered().filter(o => o.speaker === who && !o.id.startsWith('origin__')
      && (o.topic || o.schema === 'ask'));
    return [...new Set(theirs.map(o => o.topic ? o.name : 'news'))];
  }
  // A row of a talk, its pages turned until it is come to: the lost sister is asked after first, where she is.
  async turned(said: Said, label: RegExp) {
    for (let page = said, k = 0; k < 4; k++) {
      const rows = Met.rows(page), found = rows.find(x => label.test(x.label));
      const more = rows.find(x => x.label.startsWith('Something else'));
      if (found) { return found; }
      if (!more) { break; }
      page = await this.act(more.id);
    }
    throw new Error(`no row of the talk is ${label}`);
  }
  static rows(s: Said) { return [...s.offer.primary, ...s.offer.rest]; }
  static told(s: Said): string { return s.scene.lines.join(' '); }
}
// One life for all of it: each case reads on from where the last left it.
const met = Met.life('talirawe');
const where: Record<string, string> = { green: 'on the green', smithy: 'at the smithy', shop: 'at the gate',
  shrine: 'in the church', wood_edge: 'at the wood’s edge' };
describe('the people of the village a life begins in', () => {
  it('who keep a place are asked who would come along, for news and to trade, and say where one of each calling is', async () => {
    const m = await met, about = m.about(), keepers = { shop: 'merchant', smithy: 'smith', taproom: 'innkeeper',
      shrine: 'priest' };
    expect(new Set(about.map(x => x.at)).size).toBe(4);
    for (const [place, who] of Object.entries(keepers)) {
      m.to(place);
      const row = await m.turned(await m.talk(`${t}_${who}`), /who would come along$/);
      expect([who, m.asks(`${t}_${who}`).filter(x => x !== 'news')]).toEqual([who, [`Ask ${m.name(`${t}_${who}`)} who would come along`]]);
      const said = Met.told(await m.act(row.id));
      for (const x of about) {
        const place = where[x.at.slice(t.length + 1)], then = m.after(x.id) ? ', once you have been down there' : '';
        expect([who, x.id, said.includes(`${m.name(x.id)}, ${place}${then}.`)]).toEqual([who, x.id, true]);
      }
    }
  }, 60000);
  it('who would come today, two at least of the four about, say for how much, and come with the next press', async () => {
    const m = await met, about = m.about(), today = about.filter(x => m.willing(x.id) && m.hire(x.id) <= m.coin());
    expect(today.length).toBeGreaterThanOrEqual(2);
    for (const { id, at } of today) {
      m.to(at.slice(t.length + 1));
      await m.s.command({ key: `talk_to(party,${id},${at})` });
      expect(m.s.campaign.history.at(-1)!.voiced!.map(v => v.text).join(' '))
        .toMatch(new RegExp(`\\b${words[m.hire(id)]} coin`, 'i'));
    }
    const { id, at } = today.at(-1)!, coin = m.coin();
    await m.s.command({ key: `recruit(party,${id},${at})` });
    expect([m.world.test(call('travelsWith', id, 'party')), coin - m.coin()]).toEqual([true, m.hire(id)]);
  }, 60000);
  it('who keep a place are asked what else they know by a company with no room, which has nobody to ask after', async () => {
    const m = await met, about = m.about().filter(x => x.at), full = () => m.world.test(call('companyFull', 'party'));
    m.commit([{ kind: 'assert', call: call('knows', 'party', `${t}_wood_seen`) },
      { kind: 'retract', call: call('toldMatter', `${t}_innkeeper`, 'party') }, ...about.flatMap(x => [
      { kind: 'assert' as const, call: call('willing', x.id, 'party') },
      { kind: 'set' as const, call: call('hire', x.id), value: { kind: 'number' as const, value: 0 } }])]);
    m.to('taproom');
    // Who would come along, and the woods.
    const asked = () => [/ who would come along$/, / about the old woods$/]
      .map(q => m.asks(`${t}_innkeeper`).some(x => q.test(x)));
    expect(asked()).toEqual([true, false]);
    for (const { id, at } of about) {
      m.to(at.slice(t.length + 1));
      if (!full()) { await m.s.command({ key: `recruit(party,${id},${at})` }); }
    }
    m.to('taproom');
    expect([full(), ...asked()]).toEqual([true, false, true]);
  }, 60000);
  it('who would come along have each a face of their own, of their own calling and sex', async () => {
    const { campaign } = (await met).s, ids = campaign.module.entities.map(e => e.id)
      .filter(id => new RegExp(`^${t}_hire_(${VillageFolk.callings.join('|')})(_\\d)?$`).test(id));
    expect(ids).toHaveLength(12);
    const faces = ids.map(id => ({ id, face: Sittings.of(campaign, id)!, calling: /_hire_([a-z]+)/.exec(id)![1]! }));
    expect(new Set(faces.map(f => f.face)).size).toBe(12);
    expect(faces.filter(f => !CompanySitters.stands[f.face]?.includes(f.calling))).toEqual([]);
    const she = (id: string) => CompanyPortraits.said(campaign.world, id) === 'pron_she' ? 'woman' : 'man';
    expect(faces.filter(f => Likeness.sitter(f.face)!.sex !== she(f.id))).toEqual([]);
  }, 60000);
});
// A lamp lent from over the healer's door to a company that went below, and never hung again (OR-14076,
// data/situations/lamp-lent): on the way that everybody takes, so that a company told nothing can bring it home.
describe('the lamp that was lent from the healer\'s door', () => {
  it('is missed from its ring before anybody speaks of it, stands below, and burns over the door once it is hung', async () => {
    const m = await met, ring = /Over the door hangs an iron ring as wide as a dinner plate/;
    const row = (name: RegExp) => m.s.campaign.offered().find(o => name.test(o.name))?.id;
    const looked = () => Met.told(m.r.said('look'));
    const said = async (who: string, name: RegExp) =>
      Met.told(await m.act((await m.turned(await m.talk(who), name)).id));
    const wait = async () => m.act((await m.turned(m.r.said('look'), /^Wait a while/)).id);
    m.to('taproom');
    expect([ring.test(looked()), row(/empty ring/)]).toEqual([true, undefined]);
    // Once it has been below, the company can ask; and the lamp is in a room of the first floor, by a light.
    m.to('ud'); await wait();
    const niche = m.s.campaign.module.observations!.find(o => o.id.endsWith('lent__stands'))!.place!;
    m.to('taproom');
    expect(await said(`${t}_innkeeper`, /empty ring/)).toContain('They came home without it.');
    m.to(niche.slice(t.length + 1));
    expect(row(/green lamp out of the niche/)).toBeUndefined();
    await m.act((await m.turned(m.r.said('look'), /^Light a (?:torch|candle)$/)).id);
    expect(looked()).toContain('A brass lamp stands in a niche in the wall');
    expect(Met.told(await m.act(row(/green lamp out of the niche/)!))).toContain('TO BE HUNG AGAIN OVER THE HEALER’S DOOR');
    m.to('taproom');
    const coin = m.coin(), hung = Met.told(await m.act(row(/^Hang the green lamp/)!));
    expect([hung.includes('the doorway turns green'), m.coin() - coin]).toEqual([true, 3]);
    expect([ring.test(looked()), looked().includes('Over the door the lamp burns green')]).toEqual([false, true]);
    expect(m.world.test(call('ownWords', `${t}_smith`, `${t}_lamp_home`))).toBe(true);
    m.to('smithy');
    expect(await said(`${t}_smith`, /that the lamp is hung$/)).toContain('I walked past that door twice.');
  }, 60000);
});
// A story each of the village's people has for a company home from below (OR-14077): asked about what is to be seen in
// their own room, they send it to the wild beside the village, and it is one more thing to do in the first hex.
describe('the man under the sack at the workings beside the village', () => {
  it('is looked at for whoever has not dared to, and is their father, or a stranger, as the company says', async () => {
    const m = await met, priest = `${t}_priest`, looked = () => Met.told(m.r.said('look'));
    const row = (name: RegExp) => m.s.campaign.offered().find(o => name.test(o.name))?.id;
    const said = async (who: string, name: RegExp) =>
      Met.told(await m.act((await m.turned(await m.talk(who), name)).id));
    // Home from below: by the green, where a homecoming is counted.
    await m.act((await m.turned(m.r.said('look'), /^Leave it there/)).id); await m.act(`exit:${t}_green`);
    m.to('shrine');
    expect(looked()).toContain('A candle burns in the window, by day and by night.');
    expect(await said(priest, /about the candle/)).toContain('I put a sack over it.');
    m.to('wood_burners');
    expect(looked()).toContain('a sack lies over something long');
    expect(Met.told(await m.act(row(/^Lift the sack/)!))).toContain('he is older than the village.');
    expect(row(/^Lay the sack back/)).toBeTruthy();
    m.to('shrine');
    const heard = await said(priest, /that it is (?:his|her|their) father$/);
    expect([heard.includes('Then he was nearly home'), heard.includes('There is no candle in the window.')]).toEqual([true, true]);
    m.to('wood_burners');
    expect(looked()).toContain('It says FATHER.');
    m.to('taproom');
    expect(await said(`${t}_innkeeper`, /father is found$/)).toContain('What did he look like?');
  }, 60000);
});
// Of the stories past the town's hex, one line each, told by the people of the hex outside the town (OR-14079).
describe('the country past the town, as the people outside it tell of it', () => {
  it('is told a story at a time by whoever lives there, with no aim and no place on the map', async () => {
    // In a life of its own, for the hours it takes.
    const m = await Met.life('s0'), live = ['parkgate_porter', 'mill_miller', 'pinfold_pinder'].map(x => `region__home_${x}`);
    const told = () => m.s.campaign.module.entities.filter(e => /^hearsay__afar_\w+_told$/.test(e.id)
      && m.world.test(call('knows', 'party', e.id)));
    const aims = m.s.campaign.module.objectives!.filter(o => /afar_/.test(o.id));
    expect([told(), aims]).toEqual([[], []]);
    // The stories are dealt round all who live there: whoever has one tells it to a company that has spoken with them,
    // and no more of them at one visit, and some have none.
    const visits: number[] = [];
    for (const who of live) {
      const before = told().length, at = m.world.one('at', 'party')!;
      m.commit([{ kind: 'retract', call: call('at', 'party', at) },
        { kind: 'assert', call: call('at', 'party', m.world.one('at', who)!) }]);
      await m.talk(who);
      let said = Met.told(await m.act((await m.turned(m.r.said('look'), /^(Leave it there|Take your leave)/)).id));
      for (let i = 0; i < 2; i++) { said += Met.told(await m.act((await m.turned(m.r.said('look'), /^Wait a while/)).id)); }
      visits.push(told().length - before);
      expect(said.includes('has news for you: ')).toBe(visits.at(-1)! > 0);
    }
    expect([Math.max(...visits), told().length > 1]).toEqual([1, true]);
  }, 60000);
});
// The old cat came home without her bell, and whoever followed her did not come home (OR-14078).
describe('the bell that the trader\'s old cat came home without', () => {
  it('is searched for with the beast near, which the row says, and is worn by the cat again', async () => {
    const m = await met;
    const said = async (who: string, name: RegExp) =>
      Met.told(await m.act((await m.turned(await m.talk(who), name)).id));
    m.to('green');
    const came = Met.told(await m.act(`exit:${t}_shop`));
    expect(came).toContain('There is a band of worn fur round the old cat’s neck.');
    // What the trader asks of a company that has been below is answered first.
    const light = Met.rows(await m.talk(`${t}_merchant`)).find(r => r.label === 'Say you wanted more light');
    if (light) { await m.act(light.id); }
    expect(await said(`${t}_merchant`, /about the cat's bare neck/)).toContain('she came home without it.');
    // It was only asked about: it is none of the company's aims until it is chosen, and nothing leads to it (OR-14246).
    const listed = () => ScreenModel.build(m.s.campaign);
    const asked = listed().askedAfter?.find(a => /cat.s bell/.test(a.text));
    expect([asked?.text, listed().aims?.some(a => a.id === asked?.id) ?? false]).toEqual([expect.stringContaining('Look for the cat’s bell'), false]);
    Pursuit.follow(m.s.campaign, asked!.id);
    expect(listed().aims?.find(a => a.followed)?.id).toBe(asked!.id);
    m.to('wood_wallow');
    const row = Met.rows(m.r.said('look')).find(r => /^Search quietly for the cat's bell/.test(r.label));
    expect(row?.note).toMatch(/^fail, and you fight/);
    // With the beast gone from there, it may be looked for at leisure.
    const boar = `${t}_wood_boar`, there = call('at', boar, `${t}_wood_wallow`);
    m.commit([{ kind: 'retract', call: there }]);
    expect((await m.turned(m.r.said('look'), /^Search for the cat's bell/)).note ?? '').not.toContain('fight');
    m.commit([{ kind: 'assert', call: there }, { kind: 'set', call: call('toBeat', 'dc_easy'), value: ModuleWriter.number(-20) }]);
    // Searched for quietly, and so not heard, it is found, and the beast does not fall on them for the time it took.
    const quiet = await m.act((await m.turned(m.r.said('look'), /^Search quietly for the cat's bell/)).id);
    expect(Met.told(quiet)).toContain('a brass bell no bigger than a thimble.');
    expect(m.world.test(call('assails', boar, 'party'))).toBe(false);
    m.commit([{ kind: 'set', call: call('toBeat', 'dc_easy'), value: ModuleWriter.number(10) }]);
    m.to('shop');
    const give = await m.act((await m.turned(m.r.said('look'), /^Give .* the bell/)).id);
    expect(Met.told(give)).toContain('He went back for the bell.');
    expect(Met.told(give)).toContain('The old cat wears a brass bell');
    m.to('shrine');
    expect(await said(`${t}_priest`, /that the cat's bell is found$/)).toContain('I would not mind it now.');
  }, 60000);
});
