#!/usr/bin/env bash
# Rebuilds assets/*.webp. Needs Node 20+, Python 3 with Pillow and numpy, and Playwright's Chromium.
# canvasui (MIT + Commons Clause) is downloaded here, never committed: see .gitignore.
set -euo pipefail
cd "$(dirname "$0")"

[ -d canvas-ui ] || git clone --depth 1 https://github.com/DavidHDev/canvas-ui.git canvas-ui
[ -d node_modules ] || npm install --no-save esbuild three@0.185.1

pip install -q pyfiglet pillow numpy
python3 -c "
import pyfiglet, json
lines = [l for l in pyfiglet.figlet_format('Fahaam Qureshi', font='ansi_shadow', width=300).split('\n') if l.strip()]
open('banner.js', 'w').write('window.BANNER=' + json.dumps('\n'.join(lines)) + ';')"

NODE_PATH="$PWD/node_modules" npx esbuild entry.ts --bundle --format=iife --outfile=cui.js \
  --log-level=warning '--define:import.meta.url="https://localhost/x/y.js"'

for scene in header spade blueprint onemuslim vr footer; do
  SKIP_ENCODE=1 node record.js "$scene" unused 20 2 2>&1 | grep -v "GL Driver" | tail -1
done
python3 -I encode.py frames ../../assets
