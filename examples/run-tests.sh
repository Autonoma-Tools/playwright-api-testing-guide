#!/usr/bin/env bash
# -------------------------------------------------------
# Example: Run the Playwright API test suite
# -------------------------------------------------------
# Prerequisites:
#   - Node.js 18+ installed
#   - Dependencies installed (npm install)
#   - Playwright browsers installed (npx playwright install chromium)
# -------------------------------------------------------

set -euo pipefail

echo "==> Installing dependencies..."
npm install

echo "==> Installing Playwright Chromium browser..."
npx playwright install chromium

echo "==> Running all API tests..."
npx playwright test

echo "==> Opening the HTML report..."
npx playwright show-report
