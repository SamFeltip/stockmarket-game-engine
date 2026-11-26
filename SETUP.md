# Set up the Stockmarket workspace

Use Git, Node.js **22.18 or newer**, and npm. Keep the directories together because the web app imports TypeScript directly from the shared engine.

## Clone and update

```sh
git clone https://github.com/SamFeltip/stockmarket-game-engine.git stockmarket
cd stockmarket
git submodule update --init --recursive stockmarket-convex stockmarket-tv
npm run setup
```

All commands below run from this root unless shown in a subshell. For an existing clean checkout:

```sh
git pull --ff-only
git submodule update --init --recursive stockmarket-convex stockmarket-tv
```

The parent records compatible commits of the web, TV and legacy repositories. The web app's `shared-workspace.json` also records its required shared-code baseline; later parent commits may change documentation without changing that baseline. Submodules initially have detached HEADs; create a branch inside a submodule before editing it. Do not use `git submodule update --remote` to reproduce the workspace. Default branches are parent `main`, web `main`, TV `master`, and legacy `main`. Commit and push submodule changes in their own repositories first, then commit and push their updated pointers in the parent.

## Shared engine and headless environment

To run the in-memory game tests without Convex, credentials, environment variables or dependency installation:

```sh
npm test --prefix stockmarket-ai
```

For TypeScript checking as well:

```sh
npm ci --prefix stockmarket-shared
npm ci --prefix stockmarket-ai
npm run check --prefix stockmarket-shared
npm run check --prefix stockmarket-ai
```

See the [shared engine](stockmarket-shared/README.md) and [headless API](stockmarket-ai/README.md). The environment reuses the live game's rules and existing NPC policies. No training GUI, terminal trainer or learning algorithm is included.

## Environment ownership

Each app loads its own configuration; there is no shared root `.env` file. See the web
[environment guide](https://github.com/SamFeltip/stockmarket.js/blob/main/ENVIRONMENT.md),
TV [environment guide](https://github.com/SamFeltip/stockmarket-tv/blob/master/ENVIRONMENT.md)
and legacy [environment guide](https://github.com/SamFeltip/stockmarket/blob/main/ENVIRONMENT.md)
for variable references and loading instructions. The shared engine and headless environment
need no environment variables. Keep Convex server secrets on the selected deployment.

## Web development

```sh
npm run dev
```

On a fresh machine, choose a local Convex deployment or select a cloud development project. The CLI writes the deployment selection and `VITE_CONVEX_URL` to ignored `stockmarket-convex/.env.local`.

**Only for a new, unconfigured Convex deployment**, initialize password-auth signing keys in a second terminal while the backend is running:

```sh
(cd stockmarket-convex && node scripts/init-auth.mjs)
```

This sets `JWT_PRIVATE_KEY` and `JWKS` directly in Convex. Do not repeat it for an already configured deployment unless deliberately rotating its keys. Existing production keys are already configured. Keep environment files, deployment keys and signing material out of Git.

The root command runs the Convex watcher and serves the phone app on <http://localhost:5173> and the TV app on <http://localhost:5174>. Both apps use the selected development backend. Ctrl+C stops the workspace. To run the web app by itself, use `npm run dev --prefix stockmarket-convex`. Accounts and games are specific to the selected deployment.

## TV browser development

When using the root dev command, the TV app defaults its join QR code to `http://localhost:5173`. Set `VITE_PHONE_URL` in the command environment to use a LAN-reachable phone frontend. Physical devices also need a reachable Convex backend.

For standalone TV development, set up the web/backend first, then:

```sh
npm ci --prefix stockmarket-tv
# Fresh checkout only; preserve any existing .env.local.
cp stockmarket-tv/.env.example stockmarket-tv/.env.local
```

Edit `stockmarket-tv/.env.local` before starting. The example contains the live production pair; use your development pair for local testing:

```dotenv
VITE_CONVEX_URL=https://your-development-deployment.convex.cloud
VITE_PHONE_URL=http://localhost:5173
```

The Convex URL must match the phone web app's backend. The phone URL is the **phone frontend**, not the TV frontend. `localhost` works only when opening the QR destination on the same computer. For physical phones or TVs, use this computer's LAN address (for example `http://192.168.1.100:5173`), keep devices on the same network, and allow access to the web development server. Use HTTPS for a deployed frontend.

```sh
npm run dev --prefix stockmarket-tv
```

Open <http://localhost:5174>. A browser build needs no Android tooling:

```sh
npm run build --prefix stockmarket-tv
```

For an APK, install JDK 17 and Android SDK Platform 35 / Build Tools 35, accept SDK licenses and configure the SDK path. Follow the TV project's [build instructions](https://github.com/SamFeltip/stockmarket-tv/blob/master/README.md#build-and-sideload-on-a-tv), [Fire TV setup](https://github.com/SamFeltip/stockmarket-tv/blob/master/FIRE_TV.md) and [publishing guide](https://github.com/SamFeltip/stockmarket-tv/blob/master/PUBLISHING.md). Restore existing release signing material for store updates; it is intentionally not in Git.

## Verify changes

After installing the relevant packages:

```sh
npm run check --prefix stockmarket-shared
npm run check --prefix stockmarket-ai
npm test --prefix stockmarket-ai
npm run check --prefix stockmarket-convex
npm test --prefix stockmarket-tv
npm run build --prefix stockmarket-tv
```

The web checks include lint, backend/gameplay integration tests, TypeScript, frontend build and asset validation. Integration tests compare seeded full games through the Convex and memory adapters. The TV tests include installer checks; a physical device is still needed to assess its remote and display.

Use [DEPLOYMENT.md](DEPLOYMENT.md) for production updates and [RELEASE_VERIFICATION.md](RELEASE_VERIFICATION.md) for the last recorded release evidence. The original Go/HTMX app has its own [setup instructions](https://github.com/SamFeltip/stockmarket/blob/main/README.md); it is not needed for the current game.
