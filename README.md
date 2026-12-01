# LIFEBOUND: Rise of the Kin — Connected Playtest

**Version:** integrated browser playtest 0.6 • December 2026

Raise an original Kin by completing real-world quests, feeding it when you eat, walking, and fighting. The release contains a complete playable local prototype, a polished mobile UI, five original Kin with concept-art animation strips, and a Supabase SQL backend for online accounts, real two-phone PvP, and two-person check-ins.

## What works immediately

- Play locally in the browser: Nyxara, Longwei, Anukhet, Veyra, and Zyphren, with animated scenes and original abilities.
- Complete household before/after camera quests; private check-ins for sensitive hygiene/finance activities; timed learning/exercise.
- Capture a meal on camera, self-identify food groups, and feed your Kin for bonus XP. No medical or calorie judgments.
- Earn evolution forms at 22, 44, and 66 **qualifying days**, not necessarily consecutive. A qualifying day requires completing at least one real-world quest.
- Earn bonus step XP (10 XP per 1,000 steps, max 80/day) by manual daily entry or experimental on-screen motion estimation.
- Fight AI opponents; play a local demo of a duo challenge; save automatically in the same browser; import/export backups.

## Activate *actual* online player-versus-player and duo challenges

This requires a Supabase project **owned by you**. No cloud service is included or activated in the download. The SQL and frontend client are implemented but cannot be end-to-end tested until the project is deployed.

1. Create a free project at https://supabase.com/dashboard. Save its **Project URL** and **publishable / anon key**. **Never use a service_role or secret key in a browser.**
2. Go to **SQL Editor**, paste `supabase/schema.sql`, and run it. This defines tables, row-level security, server-side XP rules, online turn mechanics, and realtime subscriptions.
3. Publish the website on an **HTTPS** static host such as GitHub Pages. Upload `index.html`, all `.js`/`.css`/`.webmanifest` files, `sw.js`, and the complete `assets/` folder, preserving folder structure. (Alternatively upload the separately provided `LIFEBOUND_SINGLE_FILE.html` renamed `index.html` to simplify single-file hosting; that variant does not have the full PWA cache.)
4. In Supabase → Authentication → URL Configuration, set **Site URL** to the public game URL and add that URL to the redirect allow list. Enable the Email sign-in provider (email OTP/magic link).
5. Edit **`config.js`** before uploading, inserting the public project URL and publishable key (or open **Profile → Cloud Connection** in the browser to configure just your device). For friends to use the same server without manual setup, edit `config.js` on the published site. In the single-file edition, the creator must update the embedded `LIFEBOUND_CONFIG` values once for all visitors, or each visitor can configure their own browser in Profile.
6. Two players open the same HTTPS link and sign in using different emails. One taps **Battle → Host a battle**, copies the eight-character code, and the other taps **Join with code**. The moves are executed on Supabase. For duo activities, host a challenge in **Duo**, share the code, and complete separate check-ins.
7. In Safari, use **Share → Add to Home Screen** for an app-like launcher.

**Important:** Cloud progress is server-issued. Legacy local v0.5 saves are migrated only for offline play, *not* automatically promoted to cloud XP. This prevents importing arbitrary high-level data into the competitive server. The cloud account saves XP, currencies, Kin choice, wins/losses, care stats, daily evolution progress, and step totals. Local quest descriptions and experimental sensor estimates still live on the phone.

## Local test

Use any HTTP development server to serve this folder, e.g. `python -m http.server 8000` and open `http://localhost:8000`. Camera access is available at HTTPS and normally localhost; it may fail if opened as a direct HTML file on iPhone.

## Game honesty, health, and privacy

- *Photo checks are provisional.* The game uses the live camera and compares the captured images with a timestamp, but visual change **does not establish that a task was completed**. Its accuracy must improve before competitive ranking or broad release.
- *Meal scoring is self-reported* food-group variety, not automatic AI food recognition, health assessment, or calorie tracking. Treats and meals are never punished.
- Showering, brushing teeth, medication, health information, and savings **never require photos of bodies or private documents**.
- Photos are processed in memory and not saved to the cloud or browser storage. For duo quests, independent user check-ins are implemented; trusted real-world activity verification is not yet implemented.
- Browser-only step tracking cannot read Apple Health continuously or work in the background. Manual steps are self-reported and capped. A native HealthKit app would be needed for fully automatic sync.
- This beta has code-only friend invitations, no open chat or location tracking. Before release to children or broad public audiences, add age gates, guardian controls, abuse handling, data retention and deletion policies, rate limiting, security review, and accessibility testing.

## Known beta limitations / launch blockers

- Supabase SQL requires deployment and a live two-phone test; **no online service is currently deployed**.
- Creature animation frames are concept-art prototype strips, *not* final uniform hand-drawn transparent sprite sheets. Some crop seams remain; a full production art pipeline is still required.
- Genuine AI meal recognition and high-confidence before/after verification are not implemented; completed tasks use honest-user self-report or basic camera checks.
- The prototype has no public matchmaking, push notifications, guilds, ranked competitive seasons, analytics, moderation/admin console, or finalized licensing/privacy/terms.
- Automated all-day Apple Health step counting and phone motion tracking while Safari is closed are unsupported by this browser implementation.
- Supabase server uses UTC calendar days for progression; your local display uses your device date. Cross-time-zone behavior needs a defined policy.
- Production deployment requires web hosting, authentication configuration, penetration testing, and user acceptance testing on real iPhones/Android devices.

## Files

- `index.html` / `style.css` / `app.js`: complete local browser game.
- `cloud.js`: online auth, account, PvP and duo Supabase integration.
- `config.js`: optional published Supabase project settings (public key ONLY).
- `supabase/schema.sql`: RLS-enabled server data schema and transactional game actions.
- `assets/`: fantasy environment, original Kin design portraits, looping concept frame sheets, app icon.
- `manifest.webmanifest` / `sw.js`: iPhone home-screen experience and offline static cache.
- `tests/`: development screenshots demonstrating UI, **not** a substitute for real-device acceptance tests.
