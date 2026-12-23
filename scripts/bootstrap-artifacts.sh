#!/usr/bin/env bash
set -euo pipefail
exec bun --config=/dev/null "$PWD/scripts/build-bundles.ts"
