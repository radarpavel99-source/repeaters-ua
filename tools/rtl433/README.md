# rtl_433 → WebAssembly

Джерело: https://github.com/merbanan/rtl_433, версія у файлі `COMMIT`. Потрібен wasi-sdk 25.

1. У каталозі rtl_433 кожен `src/devices/*.c` і потрібні модулі `src/` (baseband, pulse_*, bitbuffer, data, list, util, r_util, decoder_util, logger та інші; `data_tag.c` не потрібен) зібрати так:
   `clang --target=wasm32-wasip1 -Oz -DNDEBUG -Iinclude -D_WASI_EMULATED_SIGNAL -D_WASI_EMULATED_PROCESS_CLOCKS -c файл.c`
2. Так само зібрати `glue.c` і `stub.c` (заглушки LoRaWAN) з цього каталогу.
3. `clang --target=wasm32-wasip1 -mexec-model=reactor -Oz -Wl,--gc-sections,--strip-all *.o -o r.wasm -lwasi-emulated-signal -lwasi-emulated-process-clocks -lm`
4. Результат у base64 покласти в `src/main/assets/rtl433.js` як `window.RTL433_WASM='…'`.
