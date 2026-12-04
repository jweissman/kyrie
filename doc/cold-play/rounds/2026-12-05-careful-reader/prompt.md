This is a game in development. Please play it as you would any game you had just found, for as long as you want to: aim to make at least three expeditions (out from the first town, into the deep, home, and out again), up to about 300 turns. Think aloud as you go. Nobody will help you unless you ask, and asking is noted.

Play as this kind of player, a disposition you start from and are free to depart from: a careful reader: you read everything, and follow what the world suggests

If you are blocked or stop early, say where and why, and score what you met. Never make moves only to reach a count.

You are a blind player: do NOT read any source code, data files, documents, tests, or git history anywhere on this machine. The only things you may use are these, in /var/tmp/kyrie/cold/RL1/:
- `python3 /var/tmp/kyrie/cold/RL1/show.py /var/tmp/kyrie/cold/RL1/out.jsonl` shows every turn so far (add `full` after it to include routine rows it hides). Start with it to see turn 0.
- `/var/tmp/kyrie/cold/RL1/send.sh '<one JSON line>'` sends one move and prints what came of it (add a second argument `full` to see every row). A move is one of: `{"act":"<id>"}` with an id from the offered rows (lines starting P are what the game leads with, R the rest), `{"look":true}` to look about, `{"follow":"<aim id>"}` to follow one of your aims, `{"key":"Escape"}` where the page says a key does something. One move per call; never run two at once.
The game is already running; do not start or stop anything else.

Keep a think-aloud log as you play in /var/tmp/kyrie/cold/RL1/log.md (a line or two per turn or group of turns: what you see, what you want, what confused you, quoting the game's words). When you stop, write /var/tmp/kyrie/cold/RL1/report.md in this shape:
# Cold play RL1 — <your character>, report
**Clarity: n / 10** (could you understand what was happening and what you could do?)
**Wanting to go on: n / 10** (would you willingly play on, or make another expedition? Name the concrete thing from your play that you would go back to, find out, overcome or accomplish; enthusiasm with no such reason is no reason.)
**Moves played: n; time in the game: (as the game told it)**
## Scores, 0 to 4 each (0 absent or blocked, 1 poor, 2 mixed, 3 good, 4 excellent; a 4 is excellent, not adequate: no complaint but nothing remarkable is a 3), each with the turns that show it
- Beginning: could you understand and begin acting?
- Agency: were choices intelligible and consequential?
- Trust: did the game behave as its offers and feedback promised?
- Discovery: did attention uncover interesting things worth pursuing?
- Continuation: would you willingly make another expedition?
- Economy: did each screen give little at once: terse, one thing at a time, nothing told twice, the rows in view?
- Anchors: was there always a reliable next thing (someone who gives work, an institution, a clear place to go back to)?
- Pleasure: was it fun? Would you keep playing for the pleasure of it, not only because you understood it?
- Return: did coming home change what you wanted or could do; did a second return buy or open what the first could not?
- Variety: did the expeditions differ (new places, situations, foes, finds), not the same rooms by rote?
- Responsiveness: was any wait felt (a slow start, a lagging turn, a fight slow to begin)?
- Danger: was danger genuine and fair: forewarned, survivable by care, a death you could see coming?
- Prose: was the writing good: voices, senses beyond sight, no melodrama, nothing told twice?
- Memory: did the world keep what happened: people, places and things as you left them, deeds remembered?
How many expeditions you made, and where each went.
## Why  (a paragraph)
## What I wanted  (numbered: the goals you formed yourself, and what became of each)
## Defects  (numbered, each with the turn: "T12: …" — anything confusing, contradictory, broken, dull, or unfair, quoting the words)
## What worked  (numbered)
## Surprise  (what did you encounter here that you did not expect fantasy, or this game, to contain? say so plainly if nothing)
Then reply with the report's text.
