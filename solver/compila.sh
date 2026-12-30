#!/bin/bash
# motor para la página
cd "$(dirname "$0")" && python3 -m ziglang c++ -target wasm32-freestanding -O3 -msimd128 -mbulk-memory -ffast-math -fno-exceptions -fno-rtti -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all web.cpp -o mus.wasm && ls -la mus.wasm
