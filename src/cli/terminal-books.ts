import { ScreenModel } from '../ui/screen-model';
import { LandCrossing } from '../presentation/land-crossing';
import { Notebook } from '../frame/notebook';
import { Itineraries } from '../presentation/itinerary';
import type { PlaySession } from '../session/play-session';
import { Typography } from '../presentation/typography';
import { MapWays } from '../presentation/map-ways';
import { CharacterSheets, type CharacterSheet } from '../presentation/character-sheet';
import type { DoesRow } from '../presentation/does-rows';
import type { Glance } from '../presentation/glance-types';
import { TerminalMenus } from './terminal-menus';
import type { Listed } from './terminal';

// The terminal's books, said as text where the page opens a page: the map's places and journeys, and who the company
// is. Read from the same screen the page draws (ScreenModel).
export class TerminalBooks {
  // The places known; and, typed, the journeys and crossings in a line each (the human mode picks among them).
  static map(session: PlaySession, journeys = true) {
    const screen = ScreenModel.build(session.campaign);
    console.log(`\nMap — ${screen.place.name}`);
    for (const p of screen.map) { console.log(`${p.here ? '*' : p.visited ? '·' : '?'} ${p.name}${p.zone ? ` — ${p.zone}` : ''}`); }
    if (!journeys) { return; }
    const destinations = [...screen.destinations ?? [], ...screen.around ?? [], ...screen.roads ?? []];
    if (destinations.length) { console.log(`Journeys: ${destinations.map(d => d.name).join(' · ')}`); }
    const across = LandCrossing.offers(Itineraries.charted(session.campaign, screen));
    if (across.length) { console.log(`Across country: ${across.map(x => x.name).join(' · ')}`); }
  }
  // The map's ways not offered already, each the engine's row (MapWays), as the terminal lists a journey.
  static ways(session: PlaySession, glance: Glance | undefined, offered: readonly { id: string }[]): Listed[] {
    const had = new Set(offered.map(c => c.id));
    const screen = Itineraries.charted(session.campaign, ScreenModel.build(session.campaign));
    return MapWays.all(screen, glance).filter(w => !had.has(w.go.command!) && had.add(w.go.command!))
      .map(({ chosen, go }) => ({ id: go.command!, name: go.label, time: go.minutes ?? 0, targets: [chosen],
        journey: 'across' as const }));
  }
  static dossier(session: PlaySession) {
    const screen = ScreenModel.build(session.campaign);
    for (const m of screen.party) {
      // Who they are first, as the page draws it (people and calling), then the level and what they were before: an
      // elf thief had been "level 1, Drifter", a mage "Trader" (round 12, B; M21's cold mage).
      console.log(`\n${m.name} — ${m.line}, level ${m.level}${m.background ? ` · ${m.background}` : ''}`);
      console.log(`${[`HP ${m.maxHp}`, TerminalMenus.health(m)].filter(Boolean).join(' ')} · mana ${m.mana}/${m.maxMana} · XP ${m.experience}`);
      // The qualities and saves as the sheet says them: the modifier, its word under it (here beside it), and the
      // saves the SRD's way (OR-8189: one projection, the page's form).
      console.log(m.sheet ? m.sheet.qualities.map(q => `${q.short} ${CharacterSheets.signed(q.mod)} ${q.said}`).join(' · ')
        : Object.entries(m.attributes).map(([k, v]) => `${k} ${v}`).join(' · '));
      if (m.sheet?.saves.length) { console.log(m.sheet.saves.map(b => b.line ?? b.label).join(' · ')); }
      if (m.conditions.length || m.boons?.length) { console.log(`Conditions: ${[...m.conditions, ...m.boons ?? []].join(', ')}`); }
      if (m.sheet) { TerminalBooks.does(m.sheet); TerminalBooks.carries(m.sheet); }
    }
    console.log(`${screen.purse.uncounted ? 'Purse not counted' : `Coin ${screen.purse.coin}`} · rations ${screen.purse.rations}`);
  }
  // What they do, as the sheet says it (slice 2 of the character page, one projection): each act by its kind and its
  // dice, the slots by level (● ready, ○ spent), what is not yet, the difficulty their spells are resisted at, and the
  // skills each with its check.
  static does(sheet: CharacterSheet) {
    console.log(`Does: ${sheet.does.filter(d => !d.yet).map(d => TerminalBooks.act(d, sheet.spellcasting?.dc))
      .join(' · ')}`);
    const c = sheet.spellcasting;
    if (c) {
      console.log(`Spells${c.dc === undefined ? '' : `, resisted at DC ${c.dc}`}: ${c.levels.map(l => `level ${l.level} `
        + `${l.slots.map(s => `${s.ready ? '●' : '○'} ${s.name}`).join(' ')}`).join(' · ')}`);
    }
    const yet = sheet.does.filter(d => d.yet);
    if (yet.length) { console.log(`Not yet: ${yet.map(d => `${d.name} (level ${d.level})`).join(', ')}`); }
    if (sheet.skills.length) {
      console.log(`Skills: ${sheet.skills.map(k => `${k.name}${k.sure ? ' (never fails)' : k.check === undefined ? '' : ` ${CharacterSheets.signed(k.check)}`}`)
        .join(' · ')}`);
    }
    if (sheet.perks) { console.log(`Perks: ${sheet.perks.map(p => `${p.name}. ${p.lets}`).join(' ')}`); }
  }
  // What they carry, as the sheet says it (slice 4, one projection): each slot of the body plan with something in it,
  // the flame borne (lit, or put out and carried), and the load.
  static carries(sheet: CharacterSheet) {
    const worn = sheet.worn.filter(w => w.item || w.flame).map(w => `${w.slot} ${[w.item?.name.toLowerCase(),
      w.flame && `${w.flame.name.toLowerCase()}, ${w.flame.said}`].filter(Boolean).join('; ')}`);
    console.log(`Wears: ${worn.length ? worn.join(' · ') : 'nothing'}`);
    console.log(sheet.burden.said);
  }
  // An act as the dossier says it: "Burning Hands (spell, 1d4 per caster level, to 5d4 fire, DC 12)".
  static act(d: DoesRow, dc?: number): string {
    return `${d.name} (${d.kind}${d.dice ?? d.does ? `, ${d.dice ?? d.does}` : ''}`
      + `${d.dc !== undefined && d.dc !== dc ? `, DC ${d.dc}` : ''})`;
  }
  // A journey's legs, one line each, and why it stopped short, as the page's map tells them.
  static legs(session: PlaySession) {
    const done = session.journeyed, here = session.campaign.module.entities;
    for (const leg of done?.legs ?? []) {
      const to = here.find(e => e.id === session.campaign.world.one('at', session.campaign.playerActor ?? 'party'));
      console.log(`  … ${leg.said}${leg === done!.legs.at(-1) && to ? ` (${to.name})` : ''}`);
    }
    if (done?.stopped) { console.log(`  ${done.stopped}.`); }
  }
  // The aims held, as the Notes list them, and the one followed; `follow <n>` chooses one, as Follow this does.
  static async aims(session: PlaySession, answer: string) {
    const { aims: all = [], askedAfter = [] } = ScreenModel.build(session.campaign), held = all.filter(a => !a.unasked);
    const aims = [...held, ...askedAfter.filter(a => a.follow)], n = Number(answer.slice(6).trim()) - 1;
    if (answer.startsWith('follow')) {
      if (!aims[n]) { console.log('Follow which? (see aims)'); return; }
      await session.command({ key: `follow:${aims[n].id}`, quiet: true });
      return;
    }
    if (answer === 'unfollow') { await session.command({ key: 'follow:', quiet: true }); return; }
    // Under the story each is part of, then the rest (see Stories), numbered as they are followed by.
    held.forEach((a, i) => {
      const under = a.story?.title ?? 'Besides', was = held[i - 1]?.story?.title ?? (i ? 'Besides' : undefined);
      if (under !== was) { console.log(Typography.plain(under)); }
      console.log(`  ${i + 1}. ${a.followed ? '(followed) ' : ''}${Typography.plain(a.text)}`);
    });
    if (!held.length) { console.log('No aim is held.'); }
    // What was asked after, numbered on from them, each an aim once it is followed (DR-541).
    if (askedAfter.length) { console.log(Notebook.titles.asked); }
    for (const a of askedAfter) { console.log(`  ${a.follow ? `${aims.indexOf(a) + 1}. ` : ''}${Typography.plain(a.told)}`); }
  }
}
