# Tutin

**Take a photo of a chimney. AI tells smoke from steam, rates how dark the smoke is from 0 to 5, and drafts a report you can send.**

"Tutin" (түтін) is the Kazakh word for smoke.

- Live app: https://tutin-kz.vercel.app
- Demo video: https://youtu.be/8oFkCA387eU
- ForgeHacks December 2026, track: **AI for Social Good**

![Tutin](tutin-cover.jpg)

## The problem
A white cloud over a power plant is often just steam. A grey one can be smoke full of fine dust. From the street they look alike, so people worry about nothing or stay silent about something real. A useful complaint also needs a photo, a place, a time and clear words.

Tutin is for residents, school eco clubs and local activists who have a phone but no sensor.

## What it does
- **Reads a photo:** smoke, steam or clear sky, with a confidence value. Below 60% it says it is not sure and asks you.
- **Rates the smoke:** compares it with the open sky in the same photo and gives a grade from 0 to 5, based on the Ringelmann scale.
- **Drafts a report:** you mark the place, Tutin adds time, wind and dust level. You check the text and decide where to send it.
- **Works live:** camera mode, video check and a watch mode by the window.
- **Shows the air:** modelled fine dust for 82 cities.
- **Trains your eye:** a short "smoke or steam" game.

The interface is in English, Russian and Kazakh.

## How the AI works
```mermaid
flowchart LR
  A[Photo] --> B[DINOv2-small<br/>ONNX, in the browser]
  B --> C[256 patch features]
  C --> D[Our layer 1<br/>finds the plume patches]
  D --> E[Our layer 2<br/>smoke / steam / clear]
  E --> F[Darkness 0-5<br/>plume against sky]
  F --> G[Place, time, wind]
  G --> H[Draft report]
```

1. [DINOv2-small](https://github.com/facebookresearch/dinov2) (Meta, Apache 2.0) turns the photo into features. It is pre-trained; we did not train it.
2. We trained two small linear layers on top of it (`model/head.json`). The first finds the patches that contain the plume, the second classifies them.
3. Everything runs on the device through ONNX Runtime Web in a worker. No photo is sent to an AI service.

**Data:** 229 openly licensed photos by 173 authors from Wikimedia Commons, labelled by eye. Disputed photos were removed.

**Result:** 212 of 229 correct (92.6%) in 5-fold cross-validation. Authors in the test fold never appear in training. Numbers are in `ml/cv.json` and `examples/check.json`.

## Limits
- The data set is small and we labelled it ourselves. The model variant was chosen on the same cross-validation, so accuracy on new photos can be lower.
- The grade is an estimate from a photo. It is not an official measurement and does not prove a violation.
- Tutin cannot see invisible gases.

## Run it
Node.js 24 is required.

```
npm install
node dev.mjs
```

Open http://localhost:8771 and, in a second terminal, run `npm test` to check the server. Locally, accounts are saved in the `.data` folder, so no keys are needed.

## Project map
| Path | What is inside |
|---|---|
| `index.html`, `land.*` | landing page |
| `app.html`, `app.js` | the app |
| `brain.js`, `brain-worker.js`, `eyes.js` | loading and running the model |
| `judge.js` | darkness grade |
| `model/` | DINOv2-small in ONNX and our trained layers |
| `ml/` | data lists, labels, training and test scripts |
| `api/` | accounts, journal and shared map (Vercel functions, private Blob storage) |

To repeat the training: `ml/fetch.py`, `ml/label.mjs`, `ml/patches.mjs`, `ml/final.py`, `ml/examples.mjs`. The photos themselves are not in this repository; `ml/list_*.json` holds their sources.

## Privacy
Without an account the photo stays on the device. With an account, saved records are copied to private storage. The shared map gets only place, time, grade and wind, and only if you tick the box. Passwords are hashed with scrypt.

## Made during the hackathon
The whole project was built from 23 to 26 December 2026, inside the ForgeHacks submission period. It was uploaded to GitHub on 27 December, so the history starts with one commit. The same project is also entered in the 12 Days of AI hackathon.

**AI tools used to build it:** Claude Code helped write the code and texts. Illustrations were made with AI. The video voice is Kokoro-82M.

## Credits
DINOv2 (Meta), ONNX Runtime Web, Leaflet, OpenStreetMap, Open-Meteo, Wikimedia Commons. Authors and licences of the example photos are listed in `examples/list.json`, `examples/check.json` and at the bottom of the site.

Our own code: all rights reserved. Third-party parts keep their own licences.
