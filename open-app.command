#!/bin/bash
# Opens the app on a Mac. The first time, it downloads what it needs.
cd "$(dirname "$0")/desktop" || exit 1
if ! command -v npm >/dev/null; then
  echo "This needs Node.js. Install it from https://nodejs.org, then open this file again."
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Setting up. This takes a few minutes the first time."
  npm install || exit 1
fi
npm start
