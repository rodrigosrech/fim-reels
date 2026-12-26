#!/bin/sh
# film.js = the 2D helpers the page uses (the logos, the drawing and timing helpers), in order (run from anywhere)
D=$(cd "$(dirname "$0")" && pwd)
cat "$D/brand.js" "$D/helpers.js" > "$D/../film.js"
