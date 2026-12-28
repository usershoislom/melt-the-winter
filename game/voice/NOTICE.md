# What listens in the game

| Part | Made by | Licence |
|---|---|---|
| `vosk.wasm` and the first half of `worker.js`: Vosk for browsers, from `@lichess-org/vosk-browser` 0.0.3, unchanged | Alpha Cephei, Ciaran O'Reilly, Lichess | Apache 2.0 |
| Inside it: Kaldi and OpenFst | the Kaldi and OpenFst authors | Apache 2.0 |
| `en.bin`, `es.bin`, `fr.bin`, `pt.bin`, `ru.bin`: Vosk small models en-us 0.15, es 0.42, fr 0.22, pt 0.3, ru 0.22 from alphacephei.com/vosk/models. CHANGED: `art/voice.py` keeps only the words of `voice-words.js` in the graph | Alpha Cephei | Apache 2.0 |

The full text of the licence is in `LICENSE.txt`. It allows selling the game; this file and the licence have to stay with it.
