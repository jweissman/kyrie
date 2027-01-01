#!/usr/bin/env bash
# One move to the running game: appended to lines.txt, and the turn that answers it printed (show.py). Waits for the
# runner's answer, at most three minutes.
#   send.sh 3       the row numbered 3        send.sh a1    follow the aim numbered a1
#   send.sh more    the rows folded away, by number: no move made
#   send.sh '{"look":true}'    a move as the runner reads it
dir="$(cd "$(dirname "$0")" && pwd)"
if [ "$1" = more ]; then exec python3 "$dir/show.py" "$dir/out.jsonl" more $2; fi
move="$1"
if [[ "$move" =~ ^a?[0-9]+$ ]]; then move=$(python3 "$dir/show.py" "$dir/out.jsonl" pick "$move") || exit 0; fi
# Anything else is no move, and goes no further: a word typed for a row had ended the game it was sent to (OR-14267).
if ! python3 -c 'import json,sys; sys.exit(not isinstance(json.loads(sys.argv[1]), dict))' "$move" 2>/dev/null; then
  echo "No such move: $move. A row's number, a1 to follow an aim, more, or a move in braces."; exit 0
fi
n=$(wc -l < "$dir/out.jsonl")
echo "$move" >> "$dir/lines.txt"
for _ in $(seq 1 900); do
  m=$(wc -l < "$dir/out.jsonl")
  if [ "$m" -gt "$n" ]; then sleep 0.1; python3 "$dir/show.py" "$dir/out.jsonl" after "$n" $2; exit 0; fi
  sleep 0.2
done
echo TIMEOUT
