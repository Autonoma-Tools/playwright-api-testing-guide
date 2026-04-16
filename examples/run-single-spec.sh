#!/usr/bin/env bash
# -------------------------------------------------------
# Example: Run a single spec file
# -------------------------------------------------------
# Usage:
#   ./examples/run-single-spec.sh src/01-request-context.spec.js
#   ./examples/run-single-spec.sh src/04-graphql.spec.js
# -------------------------------------------------------

set -euo pipefail

SPEC_FILE="${1:?Usage: $0 <spec-file>}"

if [ ! -f "$SPEC_FILE" ]; then
  echo "Error: File '$SPEC_FILE' not found."
  exit 1
fi

echo "==> Running: $SPEC_FILE"
npx playwright test "$SPEC_FILE" --reporter=list

echo "==> Done."
