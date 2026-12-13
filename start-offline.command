#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies (first time only)..."
  npm install
fi
if [ ! -f "dist/index.html" ]; then
  echo "Building offline app bundle..."
  npm run build
fi
(sleep 1.5 && (open "http://localhost:3000" 2>/dev/null || xdg-open "http://localhost:3000" 2>/dev/null || true)) &
NODE_ENV=production npx tsx server.ts
