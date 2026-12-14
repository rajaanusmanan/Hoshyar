# Hoshyar: steps for HACKDAY

Do these tonight in this order, so tomorrow you only have to demo.

## 1. Install what you need (10 min, once)
- **Node.js 22 LTS**: https://nodejs.org. After installing, check it in a terminal with `node -v` (it should be 20.12 or newer).
- **Git**: https://git-scm.com. Check it with `git --version`.
- **A GitHub account**, and a free **Vercel** account at https://vercel.com (choose "Continue with GitHub").

## 2. Get your Gemini API key (3 min)
1. Open https://aistudio.google.com/apikey and sign in with your Google account.
2. Click **Create API key** and copy it.
3. Keep it secret. **Never** put it in code or push it to GitHub. It goes in `.env` on your laptop and in Vercel's settings, nowhere else.

## 3. Put it in your GitHub repo (5 min)
1. Unzip `hoshyar.zip`. You get a folder called `hoshyar`.
2. On GitHub, click **New repository** and name it `hoshyar`. Make it **Public**, and do **not** add a README, .gitignore or license, because the folder already has them.
3. In a terminal inside the `hoshyar` folder:
   ```bash
   git init
   git add .
   git commit -m "Hoshyar: flood alerts with Gemini AI"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/hoshyar.git
   git push -u origin main
   ```
   If it asks for a password, use a GitHub **personal access token** (GitHub → Settings → Developer settings → Tokens), not your password. GitHub Desktop is the easier alternative if the terminal gives trouble.
4. Check that `.env` is **not** on GitHub. `.gitignore` already blocks it.

## 4. Run it on your laptop (optional, 5 min)
```bash
cp .env.example .env          # Windows: copy .env.example .env
# open .env and paste your key after GEMINI_API_KEY=
node api/_dev-server.js       # terminal 1: API on port 3001
cd web && npm install && npm run dev   # terminal 2: open http://localhost:5173
```
Move the map, tap **Safe here?**, then scroll the result card to **Ask AI** and tap **Write my alert**.

## 5. Deploy on Vercel (5 min)
1. Go to https://vercel.com/new and **Import** your `hoshyar` repo.
2. Leave **Root Directory** as the repo root, *not* `web`. The `vercel.json` file already sets the build. If you pick `web`, the `/api` part won't deploy and nothing will work.
3. Open **Environment Variables** and add `GEMINI_API_KEY` with your key as the value.
4. Click **Deploy**. After about 1–2 minutes you get a link like `hoshyar-xyz.vercel.app`.
5. Test it: open the link, tap **Safe here?**, then **Ask AI → Write my alert**. Also open `your-link/?demo=1` for the 2022 flood demo.
6. Put your link in the README's "Live site" line and push again.

If you add or change the key later, go to **Deployments → ⋯ → Redeploy**, because a key only takes effect after a redeploy.

## 6. Problems and fixes
| You see | Fix |
|---|---|
| "GEMINI_API_KEY is not set on the server" | Add the variable in Vercel (step 5.3), then Redeploy |
| "Too many requests" | You hit the free-tier limit. Wait a minute, or use a second key from another Google account |
| A Gemini error that says the model is not found | In Vercel, add `GEMINI_MODEL` = a model name from https://ai.google.dev/gemini-api/docs/models (a "flash" or "flash-lite" one), then Redeploy |
| The map loads but "Couldn't check right now" | Open-Meteo is slow. Try again, or use `?demo=1`, which works from saved 2022 data |
| Push rejected / file too big | Make sure you didn't add `node_modules` (it's in `.gitignore`) |
| Urdu voice for "Read aloud" sounds English | The phone has no Urdu voice installed. Use Chrome on Android, or switch to EN for the demo |

## 7. Two-minute demo script
1. **(15 s) The problem.** In 2022 floods covered a third of Pakistan, and the warnings people got were district-wide English text.
2. **(30 s) The map.** Open `?demo=1` or the live map. Move the pin to Nowshera, tap **Safe here?**, and show the one-word answer plus the river, rain and hills checks.
3. **(45 s) Gemini, which is the part we added.** Under the result:
   - **AI alert**: in Urdu, tap *Write my alert*, then **Read aloud**, then **Share** (to WhatsApp).
   - **Ask**: type "کیا مجھے آج گھر چھوڑ دینا چاہیے؟" ("Should I leave my house today?") and show the answer.
   - **Photo check**: upload a photo of a flooded street (keep one ready on your phone) and show the Low/Medium/High rating.
4. **(20 s) Why it matters.** People can't read a hydrograph, but they can listen to a voice note in their own language. Gemini also turns the numbers into actions a family can take.
5. **(10 s) Credit and next steps.** Say plainly that it's built on Khabardar, used with permission, and that you added the Gemini layer. Next steps: an SMS/WhatsApp bot and more districts.

## 8. Questions judges may ask
- **"Did you build all of this?"** Be straight with them: the risk model and map come from Khabardar (used with the team's permission). Your work is the Gemini layer (`api/ask.js` and `web/src/components/AskGemini.jsx`), the new name and the deployment. Judges respect honesty. They don't respect finding out later.
- **"Where is the API key?"** Only on the server, in Vercel environment variables. The browser calls `/api/ask`, and that function calls Gemini, so the key never reaches the phone.
- **"Can Gemini make up numbers?"** It only gets the risk data from our model, and its instructions say never to invent levels or dates. The warning level itself always comes from the model, not from Gemini.
- **"What about photos and privacy?"** Photos are shrunk on the phone, sent once to answer the question, and not stored.
- **"Where is AWS?"** The house heights come from Copernicus DEM on the AWS Open Data Registry. A next step could be moving `/api/ask` to AWS Lambda + Bedrock or Amplify.
- **"Limits?"** It covers big rivers only, free height data is rough, Gemini answers can be imperfect, and a warning means "get ready", not "certain".
