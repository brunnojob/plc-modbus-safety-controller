#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

site="${1:-_site}"
mkdir -p "$site/assets"
cp docs/index.html docs/style.css docs/site.js docs/simulator.js "$site/"
cp assets/demo.gif "$site/assets/"
em++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -Werror -fexceptions --no-entry \
  -Iinclude web/simulator.cpp src/motor.cpp \
  -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web,node -sFILESYSTEM=0 \
  -sEXPORTED_FUNCTIONS=_sim_reset,_sim_step,_sim_register \
  -o "$site/controller.mjs"
