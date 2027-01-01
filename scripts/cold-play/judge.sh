#!/usr/bin/env bash
# The reference loop's version-2 judge over one round played on the runner (doc/cold-play/rubric.md; cold/briefs/judge.md):
# a second agent, its tools held to the round's folder, reads the player's report and turns and writes judge.md, ending
# "TOTAL: n / 100". The rubric is given in its prompt, so it reads nothing of the repository.
#   scripts/cold-play/judge.sh <round dir>        (CLAUDE_BIN, COLD_MODEL as cold-play.sh)
set -uo pipefail
W="$(cd "$(dirname "$0")/../.." && pwd)"; dir="${1:?usage: judge.sh <round dir>}"
# The round counted from its own log, for the judge to read beside its scores (counts.json).
bun --config=/dev/null "$W/scripts/cold-play/counts.ts" "$dir" || echo "not counted: $dir" >&2
{ cat "$W/doc/architecture/mission-22/beta/cold/briefs/judge.md"; echo; echo "## The rubric (doc/cold-play/rubric.md, given here: you need read nothing else)"; sed -n '39,123p' "$W/doc/cold-play/rubric.md"
cat <<EOT

## This round
The round's folder is $dir. The player's report is in $dir/agent.txt (and $dir/report.md, $dir/log.md where it wrote them; a log missing is itself a fact to note, never a failure of the game). There are no pictures: it played the terminal runner, headless. Its every turn, as it saw it: \`python3 $dir/show.py $dir/out.jsonl\` (add \`full\` for every row; a line with \`=\` stood on the page before the move and stands there still, and one with \`>\` is new: what only stays is not told again, but say so where its staying misleads); its moves in order: $dir/lines.txt. The round is one session from a new life, as $dir/played.txt says; where it is short of the three expeditions the rubric asks, criteria it never reached score 0, as the rubric says. Counts.json is not written (OR-8134): say so, and count what you can from the turns yourself (presses per meaningful outcome, wasted presses, lines repeated). Write $dir/judge.md, ending with one line exactly: TOTAL: <n> / 100.
If the run failed, judge.md has no TOTAL line. Then reply with judge.md's text.
EOT
} > "$dir/judge-prompt.md"
native=$(ls -d "$HOME"/.vscode-server/extensions/anthropic.claude-code-*/resources/native-binary/claude 2>/dev/null | sort -V | tail -1)
cl=${CLAUDE_BIN:-${native:-$(command -v claude)}}
echo "# judge" > "$dir/judge.md"
"$cl" -p "$(cat "$dir/judge-prompt.md")" --model "${COLD_MODEL:-claude-sonnet-5-5}" --output-format text \
  --allowedTools "Read(/$dir/**)" "Bash(python3 $dir/show.py:*)" "Edit(/$dir/judge.md)" "Write(/$dir/judge.md)" \
  < /dev/null > "$dir/judge.txt" 2>&1
echo "judge exit $?" >> "$dir/judge.txt"
