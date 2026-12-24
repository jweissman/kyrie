// What may be pressed on a page outside its menu ([data-menu]) and its rail ([data-rail]), each named with why (the
// owner, 16 November, night: one structure to every page; 13 December: "Menu rows are the frame's alone", OR-8545):
// read by the browser walk (ActionCensus) and by the contact sheets' census of every page they picture (SheetGeometry's
// stray). The list only shrinks: a control is a row of the menu or a mark of the rail before it is named here.
export class Pressable {
  // What may be pressed outside the menu and the rail, and why.
  static readonly allowed: [string, string][] = [
    ['.more-told', 'a disclosure of more of the place (ruling 1: information, not an act)'],
    ['details.how > summary', 'how a roll fell, a disclosure (ruling 1)'],
    ['.board-labels *', "the map's own marks: places, signs, as the instrument draws them"],
    ['.portraits :is([data-act], .portrait.still)', "a likeness on the scene: the scene's people, who open a "
      + 'conversation (the settled resting scene, M19; OR-38 decided), or, with nothing to say now, say why at a touch '
      + '(WorldStage.Still, round 6: a pedlar answered on the road)'],
    ['.book-head button.back-to', "the country's map's way back: it has no menu of rows (OR-38 decided)"],
    ['input[data-field="name"]', 'writing your own name'],
    ['.fight .telling-head .quiet-word', 'the whole fight, a disclosure on the telling it opens (ruling 1)'],
    ['[data-action="whole-sky"]', "the sky's way back to the twelve from a sign drawn up, shown only while one is (OR-89, the owner's: a "
      + 'gesture of the instrument, as Escape and a touch on the open sky are; page-controls names it)'],
    ['.creation-cards [data-card]', "an ancestry's card, the instrument drawn from the menu's own rows: a press turns it "
      + 'over to its page, never chooses (the owner, 27 November; OR-1801)'],
    ['.creation-book [data-option]', "the menu's own row for the ancestry at the foot of its page, choosing as the "
      + "menu's does (OR-1801)"],
    ['.creation-book .book-out', "the page's way back to the cards, a gesture of the instrument, as Escape is "
      + '(OR-1801)'],
    ['.wheel-emblem[data-control="emblem"]', "a calling's emblem on the making's wheel, the instrument drawn from the menu's own "
      + 'rows (the owner, 2 December: an instrument per creation page): a press reads it, a hold takes it as its row does'],
    ['.draw-card[data-control="draw-card"]', "a card of the making's draw (CardDraw, OR-8188): a press turns it over or reads "
      + "it, a hold takes it as its row does; the menu's rows choose as before"],
    ['.game-mark', "the mark that unfolds the party's aside, the engine's, in the frame's corner on every page of play and "
      + 'the making (OpeningPages.mark, DR-382; OR-4480), never one of the four'],
    ['.aside *', "the party's aside (PartyAside, DR-382): the frame's, beside the page and none of its four; unfolded only "
      + 'by its mark and Escape'],
    ['.stages-rail [data-control="stage"]', "a stage of the making done, a press back to it (5e6639580, the owner's "
      + 'phases), as Back is: the engine goes back, the page chooses nothing'],
    // Met by the contact sheets' census (SheetGeometry, 'stray'), on pages the walk above does not come to (OR-8545).
    ['.fighter .act.pick', "the reticle on a foe's card: the menu's own act aimed at it, by the hand on whom it is aimed at "
      + '(OR-94)'],
    ['a.wikilink', "a word of the telling with an entry of its own: a look at the encyclopedia, nothing done"],
    ['button.card-face', "a card looked at, opened to its whole painting (CardWhole, OR-8188; the owner, 10 December): a look"],
    ['p.entry > a.quiet-word', "a thing's entry in the encyclopedia, a look (OR-1243)"],
    ['.story-search input', "the log searched by its words, the page's own find: nothing in the game changes"],
    ['.field-map :is(.field-shut, [data-action^="map-"])', "the map as an instrument: put away, nearer, further, here, a "
      + 'place on it let go of'],
  ];
}
