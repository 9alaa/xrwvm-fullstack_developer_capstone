#!/bin/bash
set -eu
deps=$(mktemp -d)
npm install --prefix "$deps" --no-audit --no-fund react@18.3.1 react-dom@18.3.1 react-router-dom@6.30.3 esbuild@0.25.12
mkdir -p frontend/build/static/js
NODE_PATH="$deps/node_modules" "$deps/node_modules/.bin/esbuild" frontend/src/index.js --bundle --minify --loader:.js=jsx --outfile=frontend/build/static/js/main.js
cat >frontend/build/index.html <<'HTML'
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Best Cars</title><link rel="stylesheet" href="/static/js/main.css"></head><body><div id="root"></div><script src="/static/js/main.js"></script></body></html>
HTML
