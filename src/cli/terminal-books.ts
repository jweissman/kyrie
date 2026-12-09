import { ScreenModel } from '../ui/screen-model';
import { LandCrossing } from '../presentation/land-crossing';
import { Itineraries } from '../presentation/itinerary';
import type { PlaySession } from '../session/play-session';
import { Typography } from '../presentation/typography';
import { MapWays } from '../presentation/map-ways';
import { CharacterSheets } from '../presentation/character-sheet';
import type { Glance } from '../presentation/glance-types';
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
      console.log(`HP ${m.hp}/${m.maxHp} · mana ${m.mana}/${m.maxMana} · XP ${m.experience}`);
      // The qualities and saves as the sheet says them: the modifier, its word under it (here beside it), and the
      // saves the SRD's way (OR-8189: one projection, the page's form).
      console.log(m.sheet ? m.sheet.qualities.map(q => `${q.short} ${CharacterSheets.signed(q.mod)} ${q.said}`).join(' · ')
        : Object.entries(m.attributes).map(([k, v]) => `${k} ${v}`).join(' · '));
      if (m.sheet?.saves.length) { console.log(m.sheet.saves.map(b => b.line ?? b.label).join(' · ')); }
      if (m.conditions.length || m.boons?.length) { console.log(`Conditions: ${[...m.conditions, ...m.boons ?? []].join(', ')}`); }
      if (m.spells?.length) { console.log(`Spells: ${m.spells.map(s => `${s.name}${s.ready ? '' : ' (spent)'}`).join(', ')}`); }
    }
    console.log(`${screen.purse.uncounted ? 'Purse not counted' : `Coin ${screen.purse.coin}`} · rations ${screen.purse.rations}`);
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
    const aims = ScreenModel.build(session.campaign).aims ?? [];
    const n = Number(answer.slice(6).trim()) - 1;
    if (answer.startsWith('follow')) {
      if (!aims[n]) { console.log('Follow which? (see aims)'); return; }
      await session.leg(`follow:${aims[n].id}`);
      return;
    }
    if (answer === 'unfollow') { await session.leg('follow:'); return; }
    // Under the story each is part of, then the rest (see Stories), numbered as they are followed by.
    aims.forEach((a, i) => {
      const under = a.story?.title ?? 'Besides', was = aims[i - 1]?.story?.title ?? (i ? 'Besides' : undefined);
      if (under !== was) { console.log(Typography.plain(under)); }
      console.log(`  ${i + 1}. ${a.followed ? '(followed) ' : ''}${Typography.plain(a.text)}`);
    });
    if (!aims.length) { console.log('No aim is held.'); }
  }
}
