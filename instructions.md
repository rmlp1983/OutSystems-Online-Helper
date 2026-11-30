# Next steps: put OutSystems Online Helper online

The app is built, tested and on GitHub (https://github.com/rmlp1983/OutSystems-Online-Helper).
Right now it only runs on your computer, and only Stack Overflow results work.
To go live, follow these steps in order. Total time: about 15–20 minutes. No credit card is needed.

| #   | Step                           | Time  | Required |
| --- | ------------------------------ | ----- | -------- |
| 1   | Get a Tavily API key           | 2 min | Yes      |
| 2   | Get a YouTube API key          | 5 min | Yes      |
| 3   | Test the keys on your computer | 3 min | Optional |
| 4   | Deploy to Vercel               | 5 min | Yes      |
| 5   | Check that the live site works | 2 min | Yes      |
| 6   | Optional improvements          | —     | No       |

> **Keep your keys secret.** Paste them only into `.env.local` (on your computer) and into Vercel.
> Never put them in any other file, in GitHub, or in a chat. `.env.local` is already excluded from Git.

---

## 1. Get a Tavily API key (web docs, articles and the quick answer)

1. Go to https://app.tavily.com and sign up. Signing in with Google or GitHub works.
2. On the dashboard, copy your **API key**. It starts with `tvly-`.
3. Save it somewhere safe for now. You will paste it in steps 3 and 4.

Free plan: 1,000 searches a month. The app caches answers, so repeated questions don't use extra searches.

## 2. Get a YouTube Data API key (videos)

1. Go to https://console.cloud.google.com and sign in with a Google account.
2. At the top, click the project selector, then **New project**. Name it `OutSystems Online Helper` and click **Create**. Make sure it is selected.
3. Open the menu **☰ → APIs & Services → Library**, search for **YouTube Data API v3**, open it and click **Enable**.
4. Go to **APIs & Services → Credentials → + Create credentials → API key**, then copy the key. It starts with `AIza`.
5. Recommended: click the key's name to edit it.
   - **API restrictions:** choose **Restrict key** and tick only **YouTube Data API v3**. Save.
   - **Application restrictions:** leave this at **None**. The key is used by the server, not the browser, so website (HTTP referrer) restrictions would block it.

Free quota: about 100 video searches a day.

## 3. Test the keys on your computer (optional, recommended)

1. In PowerShell, run:

   ```powershell
   cd C:\Users\Ricar\source\repos\OutSystems-Online-Helper
   Copy-Item .env.example .env.local
   notepad .env.local
   ```

2. Paste your keys after the `=` signs, with no spaces or quotes, and save:

   ```
   TAVILY_API_KEY=tvly-xxxxxxxx
   YOUTUBE_API_KEY=AIzaxxxxxxxx
   ```

3. Restart the app so it reads the keys. Either ask Claude Code ("restart the app"), or stop the running server and run `npm run dev`.
4. Open http://localhost:5173 and search for `aggregates`. You should see a **Quick answer**, plus **Docs**, **Videos**, **Articles** and **Q&A** results, and no yellow "sources are missing" notice.

## 4. Deploy to Vercel

1. Go to https://vercel.com and click **Sign up → Continue with GitHub**. Use the `rmlp1983` account and choose the free **Hobby** plan.
2. Click **Add New… → Project**.
3. Find **OutSystems-Online-Helper** and click **Import**.
   If it isn't listed, click **Adjust GitHub App Permissions** and give Vercel access to that repository.
4. On the configuration screen:
   - **Framework Preset:** Vite (detected automatically; don't change the build settings).
   - Open **Environment Variables** and add:

     | Name              | Value            |
     | ----------------- | ---------------- |
     | `TAVILY_API_KEY`  | your Tavily key  |
     | `YOUTUBE_API_KEY` | your YouTube key |

5. Click **Deploy** and wait about a minute.
6. You get a public address like `https://outsystems-online-helper.vercel.app`. That's the link to share.

From now on, every push to `main` on GitHub updates the live site automatically.

## 5. Check that the live site works

1. Open your Vercel address and search for `aggregates`.
2. To see what the server returns, open `https://<your-address>/api/search?q=aggregates`.
   In the `sources` section, all three should say `"state":"ok"`.
3. Try light and dark mode, the tabs, and the footer link to your LinkedIn.

### If something is wrong

| What you see                                                 | What to do                                                                                                                                                                              |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "… is not configured (missing …_API_KEY)"                    | The variable is missing or misspelled in Vercel. Fix it in **Settings → Environment Variables**, then **Deployments → ⋯ → Redeploy**. Changes to variables only apply after a redeploy. |
| "Video search rejected the request. Check the API key…"      | YouTube Data API v3 isn't enabled in your Google project, or the key is restricted to a different API (step 2).                                                                         |
| "Web search rejected the request…"                           | The Tavily key is wrong. Copy it again from app.tavily.com.                                                                                                                             |
| "… quota reached. Try again later."                          | A free daily or monthly limit was reached. It resets automatically (YouTube daily, Tavily on the 1st of each month).                                                                    |
| The build fails on Vercel, or `/api/search` returns an error | Open the deployment in Vercel, copy the error from **Build Logs** or **Logs**, and give it to Claude Code.                                                                              |

## 6. Optional improvements

- **More Stack Overflow searches:** register a free app at https://stackapps.com/apps/oauth/register and add its key as `STACKEXCHANGE_KEY` in Vercel (and `.env.local`). This raises the limit from 300 to 10,000 requests a day.
- **Your own domain:** in Vercel, open **Settings → Domains** and add a domain you own.
- **Update the GitHub Actions versions:** CI warns that `actions/checkout@v4` and `actions/setup-node@v4` use Node 20, which is being retired. Ask Claude Code to update them.
- **Share it:** post the Vercel link on LinkedIn and in the OutSystems community.

---

When you work on the project again, open Claude Code in this folder. It reads `CLAUDE.md` automatically, which has the full project context.
