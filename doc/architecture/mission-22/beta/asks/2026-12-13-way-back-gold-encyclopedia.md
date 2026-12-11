# The owner, 13 December (night): the way back, gold in circles, the encyclopedia, long acts

Verbatim:

> Just some more playtesting notes
> > "The way back" is pretty ambiguous; I think it's capable of leading you in a circle (the idea is it should express
> > where it's actually taking you; just be located at a conventional position in the four ie last)
> > I still feel gold is running me in circles; taking me back to shrine of danu but having nothing there for me but
> > going somewhere else?
> > Encyclopedia quite disappointing: no individual ("member") pages; prose still broken apart by 'how they are seen'
> > and 'life begun as one' (ancestries); TOCs very impoverished and don't reflect the structure of the page well; it
> > just feels very broken navigationally and ontologically
>
> Also some actions took a really long time -- not sure if helpful but here's the crystal ball, maybe we could put more
> things in there that would help us understand long-term runtime characteristics?

(The crystal ball, abridged: seed tazegoze, the Spectrum client, a warrior 2 of origin map at the shrine of Danu, day 2
6:41 p.m., turn 233; 214 decisions, median 218 ms, slowest 11,198 ms; the last 20 acts:
go(wood_path, green), go(shrine_door, shrine), go(shrine_door, green), go(wood_path, wood_edge), go(wood_hollow,
wood_stones), go(wood_down, ud), go(ud_in, ud_barrow_mouth), go(ud_in, ud), go(wood_down, wood_stones), focus:page:3,
raise_quality(strength), then go(wood_down, ud) and back to wood_stones three times, go(wood_hollow, wood_edge),
go(wood_path, green), go(shrine_door, shrine).)

## Rows

- OR-8550 (P1, defect): "The way back" does not say where it goes and can lead in a circle; it names its destination
  and stands last of the four.
- OR-8551 (P1, defect): gold leads in circles: back to the shrine of Danu with nothing there, and back and forth
  between the barrow and the standing stones.
- OR-8552 (P1, defect): the encyclopedia's ancestries split their prose under "how they are seen" and "a life begun
  as one"; its tables of contents do not show a page's structure; with no member pages it is navigationally and
  ontologically broken (with OR-8504).
- OR-8553 (P1, requirement): the crystal ball says what a long session needs: the slowest acts with their parts,
  the decisions' trend over the session, the heap.
