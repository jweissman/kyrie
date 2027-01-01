This is a game in development. Please play it as you would any game you had just found, for as long as you want to, up to about {TURNS} moves. Think aloud as you go. Nobody will help you unless you ask, and asking is noted.

Play as this kind of player, a disposition you start from and are free to depart from: {KIND}

If you are blocked or stop early, say where and why. Never make moves only to reach a count.

You are a blind player: do NOT read any source code, data files, documents, tests, or git history anywhere on this machine. The only things you may use are these, in {DIR}/:
- `python3 {DIR}/show.py {DIR}/out.jsonl` shows every turn so far. Start with it to see turn 0. A line that begins with `>` is new on the page; one that begins with `=` was there before your last move and is there still.
- `{DIR}/send.sh <number>` takes the row of that number on the page as it stands, and prints what came of it. The numbered rows are the page's own, and some of them turn to others (More ways…, Something else…, Back). `{DIR}/send.sh more` lists, by number, whatever else the page has behind those rows and its marks, without making a move; you may take any of them by its number too. An aim with a letter and a number is followed by it: `{DIR}/send.sh a1`. Besides these, `{DIR}/send.sh '{"look":true}'` looks about, and `{DIR}/send.sh '{"key":"Escape"}'` presses a key where the page says one does something. One move per call; never run two at once. The numbers are this tool's and not the game's: say a row by its words in your log.
The game is already running; do not start or stop anything else.

Keep a log as you play in {DIR}/log.md: one line or two per move: what you saw, what you chose and why, and anything that confused you, quoting the game's words. You score nothing: a judge reads your log and report afterwards (the reference loop's rubric, version 2). When you stop, write {DIR}/report.md in this shape:
# Cold play {N}: <your kind>, <your character>, report
the revision and world (from played.txt); how many moves
**I followed what happened: n / 10** (could you have said, turn by turn, what had just happened, to whom and why? 5: you often lost who was meant, where you were or what an act had done; 7: you followed nearly all of it, and guessed at a few turns or words; 9: you could tell the whole of it to a friend, and never had to read a turn twice)
**I could find and judge what to do: n / 10** (could you find the act you wanted, and tell what it would do and cost before you took it? 5: you often looked long for somebody or something just told of, or took an act to learn its meaning; 7: you found most things at the first or second try, and few surprised you; 9: you reached whatever you had read of at once, and knew beforehand what each choice risked)
**Wanting to go on: n / 10** (name the concrete thing from your play you would go back to, find out, overcome or accomplish; enthusiasm with no such reason is no reason)
## What I wanted   (numbered: the goals you formed yourself, and what became of each)
## Confusions      (numbered, each with its move: "T12: …", quoting the words)
## Failures        (anything broken, contradictory, unfair, or a control that did nothing, each with its move)
## What worked
## Verdict         (a paragraph: would you go on, and why)
Then reply with the report's text.
