import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SiteBuild } from '../../src/cli/site-build';

// No white before the studio's mark (OR-37; the owner, 16 November: "a white flash and a long wait before the studio's
// mark"). The page is dark before anything it fetches has come: its head says the dark scheme (theme-color and
// color-scheme, which the browser reads for its own canvas before the page paints) and paints the ground dark by a
// style of its own, ahead of every stylesheet and script; and the mark is in the page itself, first in its body, ahead
// of the script that will take it up (SiteBuild.mark, SiteBuild.early). That the first frame painted in a browser is
// dark, with the mark in it, is test/studio-first-frame-browser's.
const html = readFileSync(join(import.meta.dir, '../../web/reader/index.html'), 'utf8');
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

describe('the page before anything has come', () => {
  it('says it is dark and paints its ground dark, ahead of every stylesheet and script', () => {
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toMatch(/<meta name="color-scheme" content="dark">/);
    const theme = /<meta name="theme-color" content="(#[0-9A-Fa-f]{6})">/.exec(head)![1]!;
    const style = /<style>([^<]*)<\/style>/.exec(head)!;
    const ground = /html, body \{[^}]*background: (#[0-9A-Fa-f]{6});[^}]*color-scheme: dark;/.exec(style[1]!)![1]!;
    for (const c of [theme, ground]) { expect([c, luminance(c) < 0.01]).toEqual([c, true]); }
    const first = Math.min(...['<link rel="stylesheet"', '<script'].map(t => head.indexOf(t)).filter(i => i >= 0));
    expect(style.index).toBeLessThan(first);
    expect(head.indexOf('<meta name="color-scheme"')).toBeLessThan(first);
  });
  it('holds the studio\'s mark in its own body, first, ahead of the script', () => {
    const mark = SiteBuild.mark();
    expect(mark).toMatch(/^<div class="ident" id="pre-ident"/);
    const page = SiteBuild.dress(html), body = page.slice(page.indexOf('<body>'));
    expect(body.startsWith(`<body>${mark}`)).toBe(true);
    expect(body.indexOf('id="pre-ident"')).toBeLessThan(body.indexOf('<script src='));
    // The early script in the head, ahead of every stylesheet, which would hold it (and the body's parsing) back.
    const head = page.slice(0, page.indexOf('</head>'));
    expect(head.indexOf(SiteBuild.early)).toBeGreaterThan(0);
    expect(head.indexOf(SiteBuild.early)).toBeLessThan(head.indexOf('<link rel="stylesheet"'));
    // The few words of script before it put it away only where it is not to be played (automation, less motion, seen
    // already this session, another studio asked for).
    expect(SiteBuild.early).toMatch(/no-pre-ident/);
  });
  it('is the studio\'s figure alone where a world of its own is chosen, never this game\'s name or cover', () => {
    const classed = (search: string) => {
      const root = { className: '' }, script = /^<script>(.*)<\/script>$/s.exec(SiteBuild.early)![1]!;
      new Function('location', 'document', 'sessionStorage', 'matchMedia', 'navigator', 'window', 'Worker', script)(
        { search }, { documentElement: root }, { getItem: () => null }, () => ({ matches: false }), {}, {}, class {});
      return root.className.trim().split(' ').filter(Boolean);
    };
    expect(classed('?campaign=campaigns%2Ftethys.campaign.json&client=spectrum')).toEqual(['own-world']);
    expect(classed('')).toEqual([]);
    const css = readFileSync(join(import.meta.dir, '../../web/reader/frame.css'), 'utf8');
    expect(css).toMatch(/\.own-world \.ident :is\(\.ring-out, \.cover\) \{ display: none; \}/);
    for (const part of ['class="ring-out"', 'class="cover"']) { expect(SiteBuild.mark()).toContain(part); }
  });
});
