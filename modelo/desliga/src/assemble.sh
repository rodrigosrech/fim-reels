#!/bin/sh
# film.js = the parts in src/, in order (run from anywhere)
D=$(cd "$(dirname "$0")" && pwd)
cat "$D/head.js" "$D/brand.js" "$D/helpers.js" "$D/hooktimes.js" "$D/appicon.js" "$D/scenes.js" "$D/ad.js" "$D/logo.js" > "$D/../film.js"
