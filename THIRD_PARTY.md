# Fremde Bausteine

Byte-gleich aus Workflow-PDF übernommen (`node tools/vendor-holen.mjs`, Prüfsummen in `vendor/HERKUNFT.json`). Die Lizenztexte liegen daneben.

| Wo | Was | Lizenz |
|---|---|---|
| `vendor/pdfjs/` | PDF.js 3.x, Mozilla | Apache-2.0 |
| `vendor/pdf-lib.min.js` | pdf-lib 1.17.1, Andrew Dillon | MIT |
| `vendor/fontkit.umd.min.js` | @pdf-lib/fontkit 1.1.1 | MIT, `fontkit-LICENSE.txt` |
| `vendor/fonts/` | Noto Sans Regular | SIL OFL 1.1, `OFL.txt` |
| `vendor/tesseract/` | Tesseract.js 7.0.0, Kern und deutsche Sprachdaten (tessdata_fast) | Apache-2.0 |
| `vendor/scanic/` | Scanic 1.6.0, scanic-ml 0.2.0 mit ONNX Runtime Web, Modell DocCornerNet | MIT. Herkunft der Trainingsdaten nicht geprüft (siehe Workflow-PDF) |
| `vendor/scan/` | eigene Arbeit aus Workflow-PDF | wie diese App |
| `vendor/markieren/` | eigene Arbeit aus Workflow-PDF-Pro (Fassung 8.1) | wie diese App |
| `tests/fotos/` | drei Testfotos aus dem Scanic-Depot | MIT |
| `app/basis.mjs`: Zahnrad, Diskette, Teilen | Feather Icons, Cole Bemis | MIT |
| `modules/`, `comm-core/vendor/` | noble-secp256k1 | MIT |

Erst auf Wunsch geladen, nicht mitgeliefert: transformers.js (Apache-2.0) und Whisper-Modelle (MIT) für die Spracherkennung auf dem Gerät.
