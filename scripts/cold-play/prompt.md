This is a game in development. Please play it as you would any game you had just found, for as long as you want to, up to about {TURNS} moves. Think aloud as you go. Nobody will help you unless you ask, and asking is noted.

Play as this kind of player, a disposition you start from and are free to depart from: {KIND}

If you are blocked or stop early, say where and why. Never make moves only to reach a count.

You are a blind player: do NOT read any source code, data files, documents, tests, or git history anywhere on this machine. The only things you may use are these, in {DIR}/:
- `python3 {DIR}/show.py {DIR}/out.jsonl` shows every turn so far (add `full` after it to include routine rows it hides). Start with it to see turn 0.
- `{DIR}/send.sh '<one JSON line>'` sends one move and prints what came of it (add a second argument `full` to see every row). A move is one of: `{"act":"<id>"}` with an id from the offered rows (lines starting P are what the game leads with, R the rest), `{"look":true}` to look about, `{"follow":"<aim id>"}` to follow one of your aims, `{"key":"Escape"}` where the page says a key does something. One move per call; never run two at once.
The game is already running; do not start or stop anything else.

Keep a log as you play in {DIR}/log.md: one line or two per move: what you saw, what you chose and why, and anything that confused you, quoting the game's words. You score nothing: a judge reads your log and report afterwards (the reference loop's rubric, version 2). When you stop, write {DIR}/report.md in this shape:
# Cold play {N}: <your kind>, <your character>, report
the revision and world (from played.txt); how many moves
**Clarity: n / 10** (did you understand what was happening and what you could do?)
**Wanting to go on: n / 10** (name the concrete thing from your play you would go back to, find out, overcome or accomplish; enthusiasm with no such reason is no reason)
## What I wanted   (numbered: the goals you formed yourself, and what became of each)
## Confusions      (numbered, each with its move: "T12: …", quoting the words)
## Failures        (anything broken, contradictory, unfair, or a control that did nothing, each with its move)
## What worked
## Verdict         (a paragraph: would you go on, and why)
Then reply with the report's text.
