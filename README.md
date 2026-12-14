<div align="center">

# Hoshyar · ہوشیار

### Flood warnings for your house, not your district, explained by AI in your own language.

[**Live app**](https://hoshyar-virid.vercel.app) · [**2022 flood demo**](https://hoshyar-virid.vercel.app/?demo=1) · [Setup guide](HACKATHON_STEPS.md)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![MapLibre](https://img.shields.io/badge/MapLibre-GL-396CB2)
![Gemini](https://img.shields.io/badge/Google-Gemini_API-8E75B2?logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

</div>

---

## The problem

In 2022, floods covered roughly a third of Pakistan. The warnings that existed were district-wide text bulletins: written in English, too broad to act on, and often too late. A family living on a riverbank and a family on high ground a kilometre away received the same message.

## The solution

**Hoshyar** (ہوشیار, *"alert"*) gives one family one clear answer: **is my exact location at risk of flooding in the next 7 days, why, and what should I do now?**

Drop a pin anywhere in Pakistan and Hoshyar returns a single level (**Safe**, **Watch**, **Warning** or **Danger**) with the reasons behind it. An AI assistant powered by Google Gemini then turns that result into practical guidance in **Urdu, Sindhi, Punjabi, Pashto or English**, answers follow-up questions, and can assess a photo of rising water.

---

## Key features

| | Feature | What it does |
|---|---|---|
| 📍 | **Risk for any spot** | Combines three independent checks into one 7-day verdict: **River** (live GloFAS forecast at the nearest of 235 river points, compared with that river's own history), **Rain** (heavy-rain days ahead using Pakistan Meteorological Department bands, with a confidence score from 50 ensemble forecast runs) and **Hills** (flash-flood risk where heavy rain meets steep terrain). |
| 🏠 | **House-level detail** | In Nowshera (KP) and Dadu (Sindh), every one of ~44,000 buildings has its own risk level based on height above the river, distance from it, and whether it flooded in 2022. |
| ✨ | **Gemini AI alert** *(new)* | Writes a short, plain-language alert for that exact spot in the user's language, with a prioritised 24-hour action checklist. Includes read-aloud and one-tap WhatsApp sharing. |
| 💬 | **Ask the assistant** *(new)* | A chat grounded in the location's risk data: *"Should I move my family today?"*, *"What should I pack?"*, *"Are my animals safe?"* |
| 📷 | **Photo check** *(new)* | Upload or take a photo of a street, drain or river; Gemini rates the visible danger (Low / Medium / High) and suggests immediate steps. |
| 🔊 | **Voice alerts** | Pre-recorded voice notes in Urdu, Sindhi, Punjabi and English for every risk level. |
| 🌫️ | **Air quality mode** | PM2.5 smog forecast, Pakistan's other recurring seasonal emergency. |
| ⏪ | **2022 flood replay** | A guided walkthrough that replays the real August 2022 floods, showing where the model was right and where it fell short. |

---

## How it works

```
 ┌──────────────────────────────┐
 │ GloFAS river forecast        │──┐
 │ (Open-Meteo Flood API)       │  │
 ├──────────────────────────────┤  │     ┌──────────────────┐     ┌──────────────┐
 │ ECMWF rain ensemble (50 runs)│──┼────►│  Risk engine     │────►│  Map + result│
 ├──────────────────────────────┤  │     │  (/api, Vercel)  │     │  card (web/) │
 │ Terrain (Copernicus DEM)     │──┤     └──────────────────┘     └──────┬───────┘
 ├──────────────────────────────┤  │                                     │
 │ Buildings + 2022 flood extent│──┘                                     ▼
 └──────────────────────────────┘                              ┌──────────────────┐
                                                               │  /api/ask        │
                                                               │  Google Gemini   │──► Alert · Chat · Photo check
                                                               └──────────────────┘
```

1. **Risk is calculated by a transparent, rule-based model**, not by the AI. River discharge is compared against each river's historical percentiles (top 10% → Watch, top 1% → Warning, near the 2022 peak → Danger) and weighted by how exposed the location is.
2. **Gemini only explains.** It receives the model's output and is instructed never to invent levels, dates or figures. The warning level shown to the user always comes from the model.
3. **The API key never reaches the browser.** All Gemini calls go through a serverless function (`api/ask.js`) that reads the key from the server environment.

---

## Validation (2022 floods)

Results of the underlying risk model, tested against what actually happened in 2022:

| Test | Result |
|---|---|
| Dadu, Johi flood channel | Crossed the Warning threshold on **17 Aug 2022**, **10 days before** its record peak on 27 Aug |
| Kabul River at Nowshera vs Federal Flood Commission gauges | **Timing correct** (real peak 28 Aug, model 30 Aug); **magnitude underestimated** (model saw ~1/5 of the real flow) |
| Blind test on ~44,000 houses | Houses flagged from height and distance alone actually flooded **76%** (Nowshera) and **62%** (Dadu) of the time, versus 46% and 39% for the rest |

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, MapLibre GL JS, OpenFreeMap tiles |
| Backend | Node.js serverless functions on Vercel (no dependencies) |
| AI | Google Gemini API (text + vision), browser Speech Synthesis for read-aloud |
| Data pipeline | Python: geopandas, shapely, rasterio, pandas, numpy, scipy |
| Hosting | Vercel (frontend + API), with continuous deployment from GitHub |

---

## Getting started

### Prerequisites
- Node.js **20.12 or newer**
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Run locally
```bash
git clone https://github.com/rajaanusmanan/Hoshyar.git
cd Hoshyar

cp .env.example .env          # Windows: copy .env.example .env
# open .env and set GEMINI_API_KEY=your-key

node api/_dev-server.js       # Terminal 1: API on http://localhost:3001
```
```bash
cd web                        # Terminal 2
npm install
npm run dev                   # App on http://localhost:5173
```

### Deploy
```bash
npx vercel                                            # link the project (root directory: ./)
npx vercel env add GEMINI_API_KEY --environment production
npx vercel --prod
```
A full step-by-step guide, including troubleshooting, is in [HACKATHON_STEPS.md](HACKATHON_STEPS.md).

### Environment variables
| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Google Gemini API key. Server-side only; never commit it. |
| `GEMINI_MODEL` | No | Override the model. Defaults to `gemini-flash-latest`. |

---

## API reference

| Endpoint | Method | Returns |
|---|---|---|
| `/api/risk?lat=..&lon=..` | GET | Risk level, score, reasons and 7-day outlook for any location in Pakistan |
| `/api/house?id=..` | GET | Risk for a specific building in the showcase districts |
| `/api/forecast?point=..` | GET | 7-day river discharge and daily level for a river point |
| `/api/national` | GET | Worst level this week for every river point (colours the national map) |
| `/api/replay?point=..` | GET | Daily river data for 1 Aug to 15 Sep 2022 (flood replay) |
| `/api/ask` | POST | Gemini response. `mode`: `advice`, `chat` or `photo` |

Add `&demo=1` to any GET endpoint (except replay) to simulate **25 Aug 2022**, just before the Kabul River peak.

---

## Project structure

```
Hoshyar/
├── web/        Frontend: React app, map, result panel, Gemini UI (src/components/AskGemini.jsx)
├── api/        Serverless API: risk engine, Open-Meteo client, Gemini endpoint (ask.js)
├── data/       Python pipeline that builds the building, river and 2022 flood datasets
├── shared/     Data contract, alert text in 5 languages, mock data
├── voice/      Voice-note generation scripts and recordings
└── docs/       Design notes for each component
```

---

## Privacy and safety

- **No accounts and no tracking.** Location is used only to compute the result.
- **Photos are not stored.** They are resized on the device, sent once to Gemini to answer the request, and discarded.
- **The AI is grounded.** Gemini receives only the model's risk data and is instructed not to fabricate numbers or dates, and to point people to Rescue 1122 and district authorities.
- **A warning means "get ready", not "certain to flood."** Hoshyar complements official PDMA/NDMA alerts and does not replace them.

## Known limitations

- Covers **major rivers only**: GloFAS runs on a ~5 km grid, so small streams and urban drainage are not modelled.
- Free elevation data is approximate (±a few metres), so houses are **ranked** by risk rather than given exact flood depths.
- The exposure weights were calibrated on the 2022 floods only.
- AI responses can be imperfect, and voice read-aloud quality depends on the languages installed on the device.

## Roadmap

- [ ] WhatsApp and SMS alerts for people without smartphones
- [ ] House-level coverage for more flood-prone districts
- [ ] Push notifications for a saved "home" location
- [ ] Optional AWS deployment (Lambda + Amplify) with Amazon Bedrock as an alternative model provider

---

## Data sources and licences

| Source | Used for | Licence |
|---|---|---|
| [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api) (GloFAS v4) | River discharge forecast and history | CC BY 4.0 |
| [Open-Meteo Weather + Ensemble API](https://open-meteo.com/en/docs/ensemble-api) (ECMWF) | Rain forecast, soil moisture, 50-member ensemble | CC BY 4.0 |
| [Open-Meteo Elevation API](https://open-meteo.com/en/docs/elevation-api) | Ground height for any location | CC BY 4.0 |
| [Open-Meteo Historical Forecast API](https://open-meteo.com/en/docs/historical-forecast-api) | Rainfall on the 2022 demo day | CC BY 4.0 |
| [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) (Copernicus CAMS) | PM2.5 forecast | CC BY 4.0 |
| [Google Open Buildings v3](https://sites.research.google/open-buildings/) | Building footprints | CC BY 4.0 |
| [UNOSAT 2022 Pakistan flood extents](https://data.humdata.org/dataset/satellite-detected-water-extents-between-01-and-29-august-2022-over-pakistan) | 2022 flooded area | CC BY-SA |
| [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/) (AWS Open Data) | Building elevation and height above river | Copernicus licence |
| [OpenStreetMap](https://www.openstreetmap.org/) via [Overpass API](https://overpass-api.de/) | River lines | ODbL |
| [Federal Flood Commission](https://ffc.gov.pk/) daily reports (2022) | Validation against real river flows | Public |
| [Copernicus EWDS](https://ewds.climate.copernicus.eu/) | Archived 2022 GloFAS forecasts (validation) | CC BY 4.0 |
| [Natural Earth](https://www.naturalearthdata.com/) | Country outline, rivers, place names | Public domain |
| [Google Gemini API](https://ai.google.dev/) | AI alerts, chat and photo assessment | Google API terms |

**Libraries and tools:** React, Vite, MapLibre GL JS (BSD-3), OpenFreeMap (ODbL), Google Fonts (OFL), edge-tts (LGPL-3.0), Meta MMS-TTS Punjabi (CC BY-NC 4.0) via Hugging Face Transformers and PyTorch, FFmpeg, and Python geospatial libraries (BSD / MIT / Apache-2.0).

---

## Acknowledgements

Hoshyar is built on **[Khabardar / Sailaab](https://github.com/miawab/sailaab)** by **Team Puchkebataya** (1st place, CYE 2026 Innovation Sprint) and is used with their permission. The flood risk model, datasets, map and voice alerts come from that project.

**Added in Hoshyar:** the Gemini AI layer (personalised alerts in five languages, grounded chat and photo assessment), read-aloud and share actions, rebranding, and deployment.

## Team

** Muhammad Anus Manan , Syed Ruidar Ali Shah**, BS Artificial Intelligence, National University of Technology (NUTECH)
Built for **AWS × IEEE HACKDAY 2026**.
