# nfchome

Private household storage notebook. Two household members record what is in each drawer, box, or shelf, search it, and open a spot by tapping an NFC tag. Static TypeScript/Vite site on GitHub Pages; Firebase Authentication (Google sign-in) and Cloud Firestore for identity and data.

## Develop locally

Requires Node 20+ and Java 17+ (Firestore emulator).

```bash
npm install
npx firebase emulators:start --only auth,firestore   # terminal 1 (UI: http://localhost:4000)
npm run dev                                          # terminal 2
```

`npm run dev` reads `.env.development`, which sets `VITE_USE_EMULATORS=true`. The app then uses the demo project `demo-nfchome` and the local Auth/Firestore emulators only. If emulators are off and no hosted settings are provided, the app refuses to start; it never falls back to production. `.firebaserc` also defaults to `demo-nfchome`, so CLI commands do not touch a hosted project unless `--project` is passed.

In the Auth emulator UI, add a test user, then create `householdMembers/<uid>` in the Firestore emulator UI (any field, e.g. `active: true`) to make that user a member.

```bash
npm test               # unit tests
npm run test:rules     # Firestore Security Rules tests in the emulator
npm run build          # type check + production build into dist/
npm run check:build    # fails if dist/ contains private-key or service-account markers
```

## Configure the production Firebase project

Use a Firebase project separate from any development project.

1. Create the project in the [Firebase Console](https://console.firebase.google.com/) and add a Web app. Copy its public web config values.
2. **Authentication > Sign-in method**: enable **Google**.
3. **Authentication > Settings > Authorized domains**: add the Pages hostname (`<owner>.github.io`).
4. **Firestore Database**: create a database in production mode, then deploy rules:
   `npx firebase deploy --only firestore:rules --project <production-project-id>`
5. Provide the web config as repository variables (Settings > Secrets and variables > Actions > Variables): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`. These are public values; never commit a service account key. For a local production-equivalent build, put them in `.env.production.local` (git-ignored; see `.env.example`).

### Allow the two household accounts

Each person signs in once with Google (the app shows "access denied"). Then, in **Authentication > Users**, copy each person's **User UID**. In **Firestore Database**, create a collection `householdMembers` with one document per person whose **document ID is that UID** (add any field, e.g. `active: true`). Clients cannot read or write this collection; only the Console and Admin SDK can.

### View or edit notes in the Console

Open **Firestore Database > spots**. Each document ID is the stable ID used in NFC links, so do not delete or recreate documents or change their IDs. Edit only `name`, `location`, and `note` (strings). When editing by hand, leave `createdAt` and `updatedAt` as timestamps; app edits always refresh `updatedAt`. Console edits bypass security rules.

## Deploy to GitHub Pages

The workflow in `.github/workflows/pages.yml` tests, builds with the production Firebase variables, checks `dist/` for private credential markers, and publishes to GitHub Pages on every push to `main` (or manually via **Actions > Deploy to GitHub Pages > Run workflow**). It fails if any of the four `VITE_FIREBASE_*` repository variables is missing.

One-time setup (changes live services; do this deliberately):

1. Repository **Settings > Pages > Build and deployment > Source**: **GitHub Actions**.
2. Add the four `VITE_FIREBASE_*` repository variables (see above).
3. Push to `main`.

Expected base URL (the URL written to tags): `https://hugosolok.github.io/nfchome/`. A spot link is `https://hugosolok.github.io/nfchome/#/spots/<spot-id>`; the fragment route means GitHub Pages only ever serves `index.html`, so no server rewrite is needed. Choose the final hostname and repository name before labeling more than one test tag. If the URL ever changes, keep the old one redirecting to the new one.

Production-equivalent local check:

```bash
VITE_BASE=/nfchome/ VITE_FIREBASE_API_KEY=... VITE_FIREBASE_AUTH_DOMAIN=... \
VITE_FIREBASE_PROJECT_ID=... VITE_FIREBASE_APP_ID=... npm run build
npm run check:build
npx vite preview   # open http://localhost:4173/nfchome/
```

Production builds refuse `VITE_USE_EMULATORS=true`, and the emulator wiring is compiled out.

### Roll back

Re-run the workflow for the last known-good commit (**Actions**, open that run, **Re-run all jobs**), or `git revert` the bad commit and push. Do not delete Firestore data as part of a rollback; spot document IDs must stay stable.

### Write a tag

1. In the app, open a spot and tap **Copy link** (or select the NFC link field).
2. In an NFC-writing app (e.g. NFC Tools), choose **Write > Add a record > URL/URI**, paste the link, and write it to a standard NFC tag (NTAG213/215/216).
3. Test the tag with both phones on its final surface (metal surfaces may need a tag made for them) before labeling the rest.

Because the tag stores only the spot ID, renaming, moving, or editing a spot never requires rewriting it.
