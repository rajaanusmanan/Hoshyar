<div align="center">

# Hoshyar · ہوشیار

**Drop a pin anywhere in Pakistan and get a 7-day flood verdict for that spot, with the reasons behind it. Gemini then explains it in Urdu, Sindhi, Punjabi, Pashto or English.**

[**Live demo**](https://hoshyar-virid.vercel.app) · [**2022 flood replay**](https://hoshyar-virid.vercel.app/?demo=1) · [Setup guide](HACKATHON_STEPS.md) · [API notes](api/README.md)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![MapLibre](https://img.shields.io/badge/MapLibre_GL-5-396CB2)
![Gemini](https://img.shields.io/badge/Google-Gemini_API-8E75B2?logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

</div>

> **About the live demo:** it runs on free tiers. The first request after a quiet spell can take a few seconds while Vercel wakes the functions up. Open-Meteo is sometimes slow, and the Gemini key is on Google's free quota, so "Ask AI" can answer *"Too many requests, try again in a minute"* when lots of people use it at once. If today's forecast is boring (or broken) during a demo, use [`?demo=1`](https://hoshyar-virid.vercel.app/?demo=1). It replays August 2022, though it still needs Open-Meteo to be reachable (see [limitations](#honest-limitations)).

<!-- SCREENSHOT: save it as docs/screenshots/hero.png, then replace this comment with:
![Hoshyar hero screenshot](docs/screenshots/hero.png) -->

---

## Why I built this

[INSERT YOUR PERSONAL MOTIVATION HERE: for example, a memory of the 2022 floods, family or friends in Sindh or KP, or the moment you noticed how useless a district-wide English bulletin is to someone on a riverbank.]

We're BS Artificial Intelligence students at the National University of Technology (NUTECH), and we built this in one day for **AWS × IEEE HACKDAY 2026**. To be clear about it from the start: we didn't build the flood model. It comes from [Khabardar / Sailaab](https://github.com/miawab/sailaab) by Team Puchkebataya, and we use it with their permission. We added the AI layer on top of it, rebranded the app and deployed it. The [acknowledgements](#license--acknowledgements) give the full split.

[INSERT ANYTHING ELSE ABOUT YOUR BACKGROUND / WHAT YOU WANTED TO LEARN HERE]

---

## The problem, and who it is for

In 2022, floods covered roughly a third of Pakistan. The warnings that existed were **district-wide text bulletins**, usually in English. A family on the riverbank and a family on high ground a kilometre away got the same message, and neither of them could tell what it meant for their own house.

**Who it's for:**

- **Families in flood-prone districts** (Nowshera, Charsadda, Dadu and the Indus/Kabul/Swat corridors) who want to know whether *their* spot is at risk and what to do about it, in their own language.
- **Local volunteers and union-council-level helpers** who need a quick, shareable answer (a WhatsApp message or a voice note) to pass on to people who can't read a hydrograph or an English bulletin.
- **Students, journalists and NGO staff** who want to see how a transparent, rule-based flood model behaves, including the August 2022 replay, where it was right and where it was wrong.

**The solution in one sentence:** a deterministic risk engine decides the warning level for one exact spot, and Gemini only translates that decision into plain, local-language instructions. The AI never sets the level.

---

## What it does

### 1. The map: "Safe here?"

<!-- SCREENSHOT: save it as docs/screenshots/map.png, then replace this comment with:
![Map and result card](docs/screenshots/map.png) -->

- **Input:** a pin anywhere inside Pakistan (tap the map, use your location, or a saved "home" spot).
- **Output:** one level, **Safe / Watch / Warning / Danger**, for the next 7 days, the date it starts, and three plain-language reasons.
- **Three independent checks**, with the worst one winning:
  - **River**: the GloFAS 7-day discharge forecast at the nearest river point, compared with that river's own 1984–2021 history. Top 10% of days = Watch, top 1% = Warning, ≥ 90% of the 2022 peak = Danger. This is then weighted by how high and how far the spot is from the river.
  - **Rain**: heavy-rain days using Pakistan Met Department bands (50 / 100 / 150 mm a day), adjusted for low-lying ground and wet soil.
  - **Hills**: flash-flood risk where heavy rain meets steep terrain (relief within 3 km).
- **"How sure" score (live mode only):** the percentage of ensemble forecast runs that agree. That's ~50 GloFAS members for rivers and ~50 ECMWF members for rain.
- **Constraints:** more than 10 km from a major river, the river check returns Safe right away. The national map colours **235 river points**, and points with no usable river data show grey, not green.

### 2. House-level detail in two showcase districts

<!-- SCREENSHOT: save it as docs/screenshots/houses.png, then replace this comment with:
![House-level view](docs/screenshots/houses.png) -->

- **~44,000 buildings** (25,000 in Nowshera, KP; 19,000 in Dadu, Sindh) each get their own score.
- **Exposure (0–1)** = 50% height above the river + 30% distance to it + 20% "did it flood in 2022".
- **House score** = river severity × exposure × 100, per day. That's why the low house by the bank turns red first while the one on higher ground stays green.
- **Constraint:** this only exists for those two districts. Everywhere else you get the spot-level estimate.

### 3. Ask AI (Gemini): the part we added

<!-- SCREENSHOT: save it as docs/screenshots/ask-ai.png, then replace this comment with:
![Ask AI panel](docs/screenshots/ask-ai.png) -->

| Tab | You give it | You get back | Limits |
|---|---|---|---|
| **AI alert** | Nothing; it uses the result on screen | A short alert in your language: what the level means, 4 things to do in the next 24 h, who to call. **Read aloud** and **Share** (WhatsApp/native share) buttons. | Under ~110 words. Read-aloud uses your device's voices, so quality varies. |
| **Ask** | A question, e.g. *"Should I move my family today?"* | An answer grounded in that spot's risk data | Question capped at 800 characters; only the last 6 turns are sent; answers under ~120 words |
| **Photo check** | A photo of a street, drain or river | One line on what's visible, a **Low / Medium / High** rating, 3 things to do now | JPEG/PNG/WEBP/HEIC; resized on the phone to max 1280 px; ~4 MB cap on the server |

Changing the pin or the language clears every AI answer, so an old answer can't end up attached to a new place.

### 4. Voice notes

- Pre-recorded notes for every level in **Urdu, Sindhi, Punjabi, Pashto and English** (`web/public/voice/`).
- Where they come from: Sindhi is human recordings, Punjabi is Meta MMS-TTS, Urdu/English use edge-tts. See [`voice/README.md`](voice/README.md).
- These are fixed texts, **not** generated by Gemini.

### 5. Air quality mode

- PM2.5 smog forecast from Copernicus CAMS (via Open-Meteo), roughly following US EPA bands: ≤35 clean, 35–55 moderate, 55–150 unhealthy, >150 hazardous.
- **Constraint:** it's a coarse grid (0.75°) for the map plus a point forecast. It isn't a street-level sensor.

### 6. 2022 flood replay

<!-- SCREENSHOT: save it as docs/screenshots/replay.png, then replace this comment with:
![2022 replay](docs/screenshots/replay.png) -->

- `?demo=1` makes the whole app pretend today is **25 Aug 2022**, just before the Kabul River peaked at Nowshera.
- A guided tour and a slider replay real daily river data from 1 Aug to 15 Sep 2022.
- **Constraint:** in demo mode there's no ensemble "how sure" score (2022's ensemble runs weren't stored), and rain comes from Open-Meteo's historical-forecast archive.

---

## The honesty / safety rules

These are enforced in the code, not only described in the pitch:

- **The level always comes from the model.** `api/_lib/risk.js` computes it with fixed thresholds. Gemini receives the result as text and can't change what the result card shows.
- **Gemini is told not to invent numbers.** The system prompt in `api/ask.js` says: *"Never invent river levels, dates or numbers that are not in the data,"* and *"If you are unsure, say so."* It's an instruction, not a guarantee (see [limitations](#honest-limitations)).
- **Gemini stays on topic.** It's told to refuse medical dosing and anything unrelated to flood and weather safety, and to point people to **Rescue 1122**, the district administration and PDMA.
- **Replay answers are labelled.** In demo mode the prompt includes *"this is the August 2022 flood replay, not today"*, so the AI doesn't talk about 2022 as if it were this week.
- **No made-up data when the data source fails.** If Open-Meteo is down, the API serves the last good answer marked `stale: true`. If there's nothing cached, it returns a clear error. It never fills gaps with invented numbers. A forecast can be shorter than 7 days if Open-Meteo is missing a day.
- **No data shows as grey.** River points with no real flow (biggest days under 10 m³/s, so the GloFAS cell is off the channel) are marked `no_data` and shown grey, never green.
- **A warning means "get ready", not "certain to flood".** The app and the AI both say this, and the app complements official PDMA/NDMA alerts. It doesn't replace them.
- **Failures are shown as plain messages.** Gemini's safety block → *"Gemini would not answer that."* Empty answer → *"try again"*. Timeout (25 s) → *"Gemini took too long"*. Google's 429 → *"Too many requests, try again in a minute."*

---

## How it works

```mermaid
flowchart LR
    U([Person on phone]) --> W[React + MapLibre app<br/>web/]

    subgraph Browser
      W --> HZ[hazards.js<br/>rain + hills + ensemble 'how sure']
      W --> AQ[air.js<br/>PM2.5]
      W --> AG[AskGemini.jsx<br/>photo resized to 1280 px]
    end

    subgraph Vercel serverless /api
      RISK[risk.js · house.js<br/>forecast.js · national.js · replay.js]
      ENG[_lib/risk.js<br/>rule-based risk engine]
      ASK[ask.js<br/>holds GEMINI_API_KEY]
      SNAP[(snapshot_2022.json<br/>offline fallback, see limitations)]
      RISK --> ENG
      RISK -. Open-Meteo down .-> SNAP
    end

    W -->|GET lat/lon or house id| RISK
    AG -->|POST mode + risk result| ASK
    ASK -->|system prompt + data| GEM[[Google Gemini API]]

    RISK --> OMF[(Open-Meteo Flood API<br/>GloFAS v4)]
    RISK --> OME[(Open-Meteo Elevation)]
    HZ --> OMW[(Open-Meteo Weather,<br/>Ensemble, Historical)]
    AQ --> OMA[(Open-Meteo Air Quality<br/>CAMS)]

    subgraph Offline pipeline data/
      PY[Python scripts s1–s9] --> DATA[(houses, rivers,<br/>2022 flood extent,<br/>river thresholds)]
      PY --> PROOF[s8/s9 validation<br/>vs FFC gauges + archived GloFAS]
    end
    DATA --> RISK
    DATA --> W
```

**In plain English:** the Python pipeline in `data/` runs once, offline. It turns Google Open Buildings, Copernicus DEM heights, UNOSAT's 2022 flood map and OpenStreetMap rivers into static GeoJSON/JSON files that ship with the app. When you drop a pin, the browser calls `/api/risk` on Vercel. That function fetches the GloFAS river forecast and ground height from Open-Meteo, runs the fixed-rule engine and returns a level with reasons. At the same time, the browser itself asks Open-Meteo for rain, soil moisture, terrain and ensemble runs (no key needed) to build the rain and hills checks. Only when you tap **Ask AI** does the browser POST that finished result to `/api/ask`, which adds the system prompt and the server-side key and forwards it to Gemini. Gemini's reply is text, and it never feeds back into the level.

---

## Technology stack

| Part | What I used |
|---|---|
| Frontend | React 19.3, Vite 8.4, `@vitejs/plugin-react` 6.3 |
| Maps | MapLibre GL JS 5.24, OpenFreeMap tiles, Natural Earth outlines |
| Backend | Node.js serverless functions on Vercel (CommonJS, **zero npm dependencies**, built-in `fetch`) |
| AI | Google Gemini API via REST (`generateContent`), default model `gemini-flash-latest`, text + vision |
| Speech | Browser Web Speech API (read-aloud); pre-made MP3 voice notes |
| River forecast | GloFAS v4 through the Open-Meteo Flood API (deterministic + ensemble) |
| Weather | Open-Meteo Forecast, Ensemble (ECMWF IFS 0.25°), Historical Forecast, Elevation and Air Quality APIs |
| Data pipeline | Python: geopandas, shapely, pyproj, pandas, numpy, scipy, rasterio, requests, s2sphere (optional: cdsapi, xarray, netCDF4 for the validation script) |
| Voice generation | edge-tts, Meta MMS-TTS (Hugging Face Transformers + PyTorch), FFmpeg |
| Hosting | Vercel (static frontend from `web/dist` + `/api` functions), deployed from GitHub |

---

## Run it locally

### Prerequisites

- **Node.js 20.12 or newer** (the dev server uses `process.loadEnvFile`, which older versions don't have)
- **Git**
- A free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey). It's only needed for the Ask AI tab; the map works without it.
- *(Optional, only to rebuild the datasets)* Python 3.10+ with the packages in `data/requirements.txt`

> **Note:** older guides say `cp .env.example .env`, but there's no `.env.example` in the repo right now. The commands below create `.env` directly.

### Windows (PowerShell)

**Terminal 1: API**
```powershell
git clone https://github.com/rajaanusmanan/Hoshyar.git
cd Hoshyar
Set-Content -Path .env -Value "GEMINI_API_KEY=paste-your-key-here"
node api/_dev-server.js
# → Hoshyar API on http://localhost:3001
```

**Terminal 2: frontend**
```powershell
cd Hoshyar\web
npm install
npm run dev
# → open http://localhost:5173
```

### macOS / Linux

**Terminal 1: API**
```bash
git clone https://github.com/rajaanusmanan/Hoshyar.git
cd Hoshyar
echo "GEMINI_API_KEY=paste-your-key-here" > .env
node api/_dev-server.js
# → Hoshyar API on http://localhost:3001
```

**Terminal 2: frontend**
```bash
cd Hoshyar/web
npm install
npm run dev
# → open http://localhost:5173
```

Vite proxies `/api` to port 3001, so both terminals need to be running. Move the map, tap **Safe here?**, then scroll to **Ask AI → Write my alert**.

### Environment variables

| Variable | Required | What it does |
|---|---|---|
| `GEMINI_API_KEY` | For Ask AI only | Your Gemini key. Read only on the server. Never commit it (`.env` is in `.gitignore`). |
| `GEMINI_MODEL` | No | Overrides the model. Default: `gemini-flash-latest`. Set it if Google renames or retires that alias. |
| `PORT` | No | Port for the local dev API. Default: `3001`. |

### Bring your own key

There's no "paste your key in the browser" option, and that's on purpose: the browser never handles a key. To run on your own quota, put **your** key in `.env` (local) or in your own Vercel project's environment variables (deployed). If you keep hitting the free-tier limit, the setup guide's workaround is a second key from another Google account.

### Rebuild the datasets (optional, slow)

```bash
cd data
pip install -r requirements.txt
python scripts/build_all.py
```
This downloads buildings, DEM tiles and flood extents, so it needs a good connection and some patience. The processed files are already committed, so you don't need this to run the app.

---

## Run the tests

**Honest answer: there isn't an automated test suite yet.** There's no `npm test`, no Jest/Vitest and no pytest. What the repo has instead is model validation against the 2022 floods, plus endpoints you can check by hand.

**Smoke test** (needs internet: every data endpoint calls Open-Meteo, even in demo mode):
```bash
node api/_dev-server.js
# in another terminal:
curl "http://localhost:3001/api/forecast?point=kabul_nowshera&demo=1"
curl "http://localhost:3001/api/replay?point=kabul_nowshera"
curl "http://localhost:3001/api/house?id=h_000001&demo=1"
curl "http://localhost:3001/api/risk?lat=34.02&lon=71.97&demo=1"
curl -X POST http://localhost:3001/api/ask -H "Content-Type: application/json" \
  -d '{"mode":"advice","lang":"en","context":{"level":"warning","river":"Kabul River at Nowshera","demo":true}}'
```
On Windows PowerShell, use `curl.exe` instead of `curl`, or `Invoke-RestMethod`.

| Suite | What it covers | Passing |
|---|---|---|
| Unit / integration tests | None exist | n/a: nothing to run |
| `data/scripts/s8_proof_ffc.py` | GloFAS vs Federal Flood Commission gauge readings, Kabul River at Nowshera, 2022 (`data/proof/ffc_vs_glofas_nowshera.csv`) | Timing ✅ (real peak 28 Aug, model 30 Aug) · Magnitude ❌ (model saw ~1/5 of the real flow) |
| `data/scripts/s9_proof_forecasts.py` | Archived 2022 GloFAS forecasts: would we have warned in time? Needs a free Copernicus account | ✅ Johi channel (Dadu) crossed Warning on 17 Aug, 10 days before its 27 Aug peak |
| House blind test (`web/public/data/proof_houses.json`) | Do houses flagged from height + distance alone actually flood? | ✅ Flagged houses flooded 76% (Nowshera) / 62% (Dadu) of the time vs 46% / 39% for the rest |
| Manual `curl` checks above | Every endpoint returns valid JSON in demo mode | Check by hand, not automated |

---

## Deployment

The live version runs on **Vercel**, deployed from GitHub:

- The Vercel project **must be rooted at the repo root**, not `web/`, or the `api/` folder doesn't deploy. `vercel.json` sets the build: `cd web && npm install`, then `npm run build`, output `web/dist`.
- `GEMINI_API_KEY` goes in Vercel → Settings → Environment Variables. **Redeploy after adding or changing it**, because a key only takes effect after a redeploy.

```bash
npx vercel
npx vercel env add GEMINI_API_KEY production
npx vercel --prod
```

The step-by-step version, with a troubleshooting table, is in [HACKATHON_STEPS.md](HACKATHON_STEPS.md).

---

## Security and privacy

- **The API key stays on the server.** Only `api/ask.js` reads `GEMINI_API_KEY`, from `process.env`, and sends it to Google in the `x-goog-api-key` header. The browser only talks to `/api/ask`.
- **No accounts, no database, no analytics.** There's nothing to log into and nothing stored on the server.
- **Your browser keeps two things:** your chosen language (`sailaab.lang`) and your saved home spot (`sailaab.home`), both in `localStorage` on your own device. "Clear home" deletes the second. The intro-screen flag sits in `sessionStorage`.
- **Photos:** resized in the browser to max 1280 px (JPEG, quality 0.82), sent once to `/api/ask`, forwarded to Gemini and not saved by Hoshyar. What Google does with API inputs is governed by [Google's Gemini API terms](https://ai.google.dev/gemini-api/terms), not by us. On the free tier, Google may use inputs to improve its products, so **don't upload photos with people's faces or anything private**.
- **Location:** coordinates go to `/api/risk` and directly to Open-Meteo (rain, terrain, air). The AI prompt gets them rounded to 3 decimals (~100 m).
- **Limits that are actually in the code:**
  - Chat question: 800 characters. History: last 6 turns, 2,000 characters each.
  - Photo: refused above ~4 MB (base64) with HTTP 413. Only JPEG/PNG/WEBP/HEIC are accepted.
  - Gemini call timeout: 25 s. Open-Meteo call timeout: 5 s.
  - Caching: river forecasts 1 h, national map 3 h, replay 1 day (Vercel CDN), and elevation 1 day in memory.
- **What's missing:** there's **no app-level rate limiting**. The only throttle is Google's free-tier quota, which `/api/ask` passes on as HTTP 429. Anyone with the URL can spend the quota. Data endpoints send `Access-Control-Allow-Origin: *`.

---

## Honest limitations

- **Major rivers only.** GloFAS runs on a ~5 km grid. Small streams, nullahs and city drains aren't modelled.
- **River floods are the core.** The rain and hills checks are rules of thumb, not a hydraulic simulation. Dam releases and embankment breaches aren't modelled at all.
- **Heights are approximate.** Free 30 m DEM data is off by a few metres, so houses are *ranked* by risk, not given flood depths.
- **Weights are hand-picked.** The 50/30/20 exposure split was checked against 2022 at one river, not fitted on many floods.
- **The model underestimated 2022's size.** At Nowshera it got the timing right but saw only about a fifth of the real flow.
- **Tap-anywhere distance is rough.** Outside the two showcase districts, distance is measured to a straight line between river points ~25 km apart, not the winding channel, so it can be off by a few km.
- **Forecasts get shakier after day 4.** Days 5–7 are less certain.
- **When Open-Meteo is down,** you get the last cached answer (marked stale) or an error.
- **The offline 2022 fallback is broken right now.** `api/_lib/snapshot_2022.json` is keyed to `34.01,71.98` (the old mock point), but the real Kabul-at-Nowshera point in `shared/river_points.json` is `34.025,71.975`. The lookup never matches, so with Open-Meteo unreachable, even `?demo=1` returns *"Could not get river data right now"*. The fix is to re-key the snapshot to the real coordinates.
- **The serverless functions have no memory between cold starts.** In-memory caches reset, so the first request after a quiet period is slower and hits Open-Meteo again.
- **Gemini can still be wrong.** It's told not to invent numbers, but an LLM can still misread the data, translate awkwardly (Sindhi and Pashto especially) or sound more confident than it should. Always trust the coloured level over the paragraph.
- **The photo check judges a photo, not reality.** A close-up of a puddle can look like a river.
- **Read-aloud needs local voices.** Many phones have no Urdu, Sindhi or Pashto voice installed, so they read in an English accent or say nothing.
- **`gemini-flash-latest` is an alias.** If Google moves it, answers may change in style overnight. Pin a model with `GEMINI_MODEL` if that matters to you.
- **Internal names still say "Sailaab"** (package name, storage keys) because the app is a fork. It's harmless, but now you know why.
- **It can't replace** Rescue 1122, the PDMA, your district administration, or the neighbour who has watched that river for forty years and says *"leave now."* Listen to them first.

---

## Team and contributions

| Name | What they built |
|---|---|
| **Muhammad Anus Manan** | [FILL IN: e.g. Gemini endpoint `api/ask.js`, Vercel deployment, repo setup] |
| **Syed Ruidar Ali Shah** | [FILL IN: e.g. `AskGemini.jsx` UI, read-aloud and share, rebranding, README] |
| **Team Puchkebataya** (original Khabardar / Sailaab) | Risk engine, data pipeline, map, replay, voice notes, used with permission |

BS Artificial Intelligence, National University of Technology (NUTECH). Built for **AWS × IEEE HACKDAY 2026**.

---

## License & Acknowledgements

### License

**There's no `LICENSE` file in this repo yet.** [ADD ONE BEFORE CALLING THIS OPEN SOURCE, e.g. MIT for our own code, and check it with the Khabardar team, since most of the code is theirs.] Until then, the default is "all rights reserved". Separately:

- **Our code** (the Gemini layer, UI changes, deployment config): license TBD as above.
- **Khabardar / Sailaab code** (risk engine, pipeline, map, replay): belongs to Team Puchkebataya and is used with their permission.
- **Third-party data and assets** keep their own licences (table below). Note especially that **UNOSAT flood extents are CC BY-SA**, **OpenStreetMap data is ODbL**, and the **Meta MMS-TTS Punjabi voice is CC BY-NC 4.0 (non-commercial only)**.

### Built on

**[Khabardar / Sailaab](https://github.com/miawab/sailaab)** by **Team Puchkebataya** (1st place, CYE 2026 Innovation Sprint). The flood risk model, datasets, map, replay and voice alerts are theirs. **What Hoshyar adds:** the Gemini layer (alerts in five languages, grounded chat, photo assessment), read-aloud and share, the rebrand and the deployment.

### Data and APIs

| Source | Used for | Licence |
|---|---|---|
| [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api) (GloFAS v4) | River discharge forecast, ensemble, history | CC BY 4.0 |
| [Open-Meteo Weather + Ensemble API](https://open-meteo.com/en/docs/ensemble-api) (ECMWF) | Rain, soil moisture, 50-member ensemble | CC BY 4.0 |
| [Open-Meteo Elevation API](https://open-meteo.com/en/docs/elevation-api) | Ground height for any spot | CC BY 4.0 |
| [Open-Meteo Historical Forecast API](https://open-meteo.com/en/docs/historical-forecast-api) | Rain on the 2022 demo days | CC BY 4.0 |
| [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (Copernicus CAMS) | PM2.5 forecast | CC BY 4.0 |
| [Google Open Buildings v3](https://sites.research.google/open-buildings/) | Building footprints | CC BY 4.0 |
| [UNOSAT 2022 Pakistan flood extents](https://data.humdata.org/dataset/satellite-detected-water-extents-between-01-and-29-august-2022-over-pakistan) | Where it flooded in 2022 | CC BY-SA |
| [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/) (AWS Open Data) | Building height above river | Copernicus licence |
| [OpenStreetMap](https://www.openstreetmap.org/) via [Overpass API](https://overpass-api.de/) | River lines | ODbL |
| [Federal Flood Commission](https://ffc.gov.pk/) daily reports (2022) | Validation against real river flows | Public |
| [Copernicus EWDS](https://ewds.climate.copernicus.eu/) | Archived 2022 GloFAS forecasts (validation) | CC BY 4.0 |
| [Natural Earth](https://www.naturalearthdata.com/) | Country outline, rivers, place names | Public domain |
| [Google Gemini API](https://ai.google.dev/) | AI alerts, chat, photo check | Google API terms |

### Libraries and tools

React, Vite, MapLibre GL JS (BSD-3), OpenFreeMap (ODbL), Google Fonts (OFL), edge-tts (LGPL-3.0), Meta MMS-TTS Punjabi (CC BY-NC 4.0) via Hugging Face Transformers and PyTorch, FFmpeg, and the Python geospatial stack (geopandas, shapely, rasterio, pyproj; BSD / MIT / Apache-2.0).
