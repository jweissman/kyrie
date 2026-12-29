import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TerminalMenus } from '../../src/cli/terminal-menus';
import { Hurt } from '../../src/presentation/hurt';
import type { MemberRow } from '../../src/presentation/screen-types';
import { CharacterPage } from '../../web/reader/character-page';
import type { ReaderApp } from '../../web/reader/reader-app';
import { SheetRows } from '../../web/reader/sheet-rows';
import { ZxSides } from '../../web/reader/spectrum/zx-sides';
import { FightCard } from '../../web/reader/stage/fight-card';
import { Together } from '../../web/reader/together';

// Health is a meter, of whoever is hurt and of nobody else, and never "x of y" (OR-13517, DR-546; the owner, 29
// December): on every page and in every client that can draw one, by the one reading of it (Hurt). The runner, which an
// agent reads, keeps its figures.
class Company {
  static readonly member = (name: string, hp: number) => ({ id: name, name, line: 'human mage', level: 1, hp, maxHp: 20,
    mana: 0, maxMana: 0, conditions: [], abilities: [] }) as unknown as MemberRow;
  static readonly whole = Company.member('Ama', 20);
  static readonly hurt = Company.member('Bran', 7);
  static readonly party = [Company.whole, Company.hurt];
  static readonly html = (e: ReactElement) => renderToStaticMarkup(e);
  // The pages that draw one of the company, each of one who is whole and of one who is hurt.
  static readonly pages: Record<string, (m: MemberRow) => string> = {
    'a fight\'s card': m => Company.html(createElement(FightCard.Side, { fighters: [{ ...m, statuses: [], acting: false, down: false }] })),
    'the company on its page': m => Company.html(createElement(Together.View, { company: [m] })),
    'the sheet': m => Company.html(createElement(CharacterPage.Body, { member: m })),
    'the faces over a sheet': m => Company.html(createElement(SheetRows.Roster, { app: { state: { member: m.id,
      frame: { screen: { party: [m] } } }, menu: { page: { rail: [{ id: m.id, label: m.name, note: 'human mage' }] }, choices: [] } } as unknown as ReaderApp })) };
}
describe('health', () => {
  it('is drawn as a meter of the hurt alone, on each page that draws one of the company', () => {
    for (const [page, draw] of Object.entries(Company.pages)) {
      expect([page, draw(Company.whole).includes('class="hp"')]).toEqual([page, false]);
      expect([page, /class="hp"[^>]*><i style="width:35%"/.test(draw(Company.hurt))]).toEqual([page, true]);
      const words = Company.party.map(m => draw(m).replace(/<[^>]*>/g, ' ')).join(' ');
      expect([page, /\d+ *(of|\/) *\d+/.exec(words)]).toEqual([page, null]);
    }
  });
  it('is said in a word where nothing is drawn: to a reader, in a row, at the terminal beside its own bar', () => {
    expect([20, 13, 7, 2, 0].map(hp => Hurt.word({ hp, maxHp: 20 }))).toEqual([undefined, 'hurt', 'badly hurt', 'near death', 'down']);
    expect(Company.pages['the faces over a sheet']!(Company.hurt)).toContain('aria-label="Bran, human mage, badly hurt"');
    expect(TerminalMenus.fighters({ combatants: [{ ...Company.whole, team: 'fighters', statuses: [] },
      { ...Company.hurt, team: 'fighters', statuses: [] }] }, 'none')).toEqual(['Ama', 'Bran · ███░░░░░ badly hurt']);
  });
  it('is a bar on the Spectrum\'s sheet, over what they have whole', () => {
    expect(Company.party.map(m => ZxSides.stats(m)[0])).toEqual([{ id: 'hurt', name: 'HEALTH', value: '20' },
      { id: 'hurt', name: 'HEALTH', bar: 0.35, value: '20' }]);
  });
  // What is left beside the whole, in a sentence or in a page's own markup.
  it('is written nowhere in figures as so much of so much, but by the runner', () => {
    const pair = /(\.hp|\bhp|\bleft)\}(<\/b>)?( of |\s*\/\s*)(<b>)?\$?\{[^}]*(maxHp|\bmost)\}/;
    const found = ['src', 'web'].flatMap(dir => [...new Glob('**/*.{ts,tsx}').scanSync(dir)].map(f => `${dir}/${f}`))
      .filter(f => pair.test(readFileSync(f, 'utf8')));
    expect(found.sort()).toEqual(['src/cli/runner-fight.ts', 'src/cli/runner-said.ts']);
  });
});
