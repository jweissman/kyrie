import type { ReactNode } from 'react';
import type { ReaderApp } from '../reader-app';

// The Spectrum's templates beyond its own six (scene, talk, trade, fight, page, book), each in a file of its own and
// registered there (the owner, 29 November: "Let's get cards in there and see how the tarot looks!"): a template says
// whether it draws the page now, and draws it, as a rule by filling the one frame (ZxScreen.View) with parts of its own
// kind (ZxParts.kind its id, the frame's data-template; ZxParts.body for what it lays out beside the words, a spread of
// cards, a table). Read in play before the Spectrum's own templates, in the order registered. A template invents no
// controls: its rows are the engine's (AGENTS.md: the page plays the engine's rows).
//   ZxTemplates.register({ id: 'cards', draws: app => …, View: ZxCards.View });   in web/reader/spectrum/zx-cards.tsx
//   import './zx-cards';                                                            in web/reader/spectrum/spectrum.tsx
export interface ZxTemplate {
  // Its name, the frame's data-template and ZxParts.kind.
  id: string;
  // Whether it draws the page now (the engine's question, the frame's focus).
  draws(app: ReaderApp): boolean;
  // What it draws: as a rule <ZxScreen.View parts={{ kind: id, … }} />.
  View(props: { app: ReaderApp }): ReactNode;
}
export class ZxTemplates {
  private static readonly all = new Map<string, ZxTemplate>();
  static register(template: ZxTemplate): void { ZxTemplates.all.set(template.id, template); }
  // The registered template that draws the page now, if one does.
  static for(app: ReaderApp): ZxTemplate | undefined {
    for (const t of ZxTemplates.all.values()) { if (t.draws(app)) { return t; } }
    return undefined;
  }
  static ids(): string[] { return [...ZxTemplates.all.keys()]; }
}
