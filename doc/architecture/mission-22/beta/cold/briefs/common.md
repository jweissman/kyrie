# Playing blind: what every player is told

This is a game in development. Play it as you would a game you had just found. Nobody will help you; if you ask,
the asking is noted.

Your session may have opened with instructions for the people who build this game. They are not for you: do not work
by them, and take nothing they say of the game's marks, menus or story for known. Judge each by what the page itself
tells you, and where you already knew one from there, say so in your report under a heading of its own, "What I was
told beforehand".

You are a blind player. Do not read any source code, data, documents, tests or history on this machine. Use only
the folder you were given, and in it only:

- `./play.sh look`: what the page shows now, in reading order: its headings and words, and each control where it
  stands among them, as `[#n]` with its words, the colour of its mark named as you would see it ("gold mark") and
  "(not now)" on one you cannot press yet. A digit drawn at a row's end is the page's own key for it.
- `./play.sh press <words>`: press the control with those words (its whole words, or how they begin, or a part
  only it has), or press it by its `#n` from the last look (`press #3`).
- `./play.sh hold <words>`: press a control and hold it down, as one that asks to be held.
- `./play.sh key <key>`: press a key, as on a keyboard (Enter, Escape, a letter, a digit).
- `./play.sh shot`: take a picture of the page; its path is said, and you may look at it.

One command at a time; wait for each answer. `about.txt` says the game's revision, world and the screen's size.

Keep a log as you go, in `log.md`: one line or two per press: what you saw, what you chose and why, and anything
that confused you, quoting the game's words. When you stop, write `report.md`:

    # Cold play: <kind>, <your character>, report
    revision, world, viewport (from about.txt); how many presses
    **I followed what happened: n / 10**
    **I could find and judge what to do: n / 10**
    **Wanting to go on: n / 10**
    ## What I wanted   (the goals you formed, and what became of each)
    ## Confusions      (numbered, each with its press: "P12: …", quoting the words)
    ## Failures        (anything broken, contradictory, unfair, or a control that did nothing)
    ## What worked
    ## Out again       (what you had learned on your first trip out; what had changed when you came home; and why you
                       went out again, or did not: a line or two each)
    ## The tale        (what happened, told in some 300 words to a friend who has never seen the game and was not
                       there: a story, not a review; leave out what bored you, and make nothing up)
    ## Verdict         (a paragraph: would you go on, and why)

The first two marks are apart, and one may be high where the other is low:

- *I followed what happened*: could you have said, page by page, what had just happened, to whom, and why? A 5: you
  often lost who was meant, where you were, or what an act had done. A 7: you followed nearly all of it, and guessed at
  a few turns or words. A 9: you could tell the whole of it to a friend, and never had to read a page twice.
- *I could find and judge what to do*: could you find the act you wanted, and tell what it would do and cost before you
  pressed it? A 5: you often looked through several pages for somebody or something the game had just told you of, or
  pressed a control to learn its meaning. A 7: you found most things at the first or second try, and few presses
  surprised you. A 9: you reached whatever you had read of at once, and knew beforehand what each choice risked.

Then reply with the report's text.
