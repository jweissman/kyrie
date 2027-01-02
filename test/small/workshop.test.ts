import { expect, test } from 'bun:test';
import { Workshop } from '../../web/lookbook/workshop';

test('every page that is not the game’s own is in the lookbook, or is told of there with why it is not (DR-784)', () => {
  const pages = [...new Bun.Glob('web/**/index.html').scanSync('.')].filter(p => p !== 'web/reader/index.html');
  const told = [...Workshop.all.flatMap(b => b.page ?? []), ...Object.keys(Workshop.apart)];
  expect(told.sort()).toEqual(pages.sort());
});
