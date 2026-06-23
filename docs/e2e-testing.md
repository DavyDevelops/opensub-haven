# End-to-End Testing with Maestro

This guide covers full-stack E2E testing for OpenSub Haven: Docker backend, the sample Expo app, sandbox Apple/Google flows, and [Maestro](https://maestro.dev/) UI automation on iOS and Android.

## What gets tested

| Layer | Tool | What it validates |
|-------|------|-------------------|
| Backend API | Docker + health check | Postgres, Redis, API, worker |
| Store verification | `E2E_MOCK_STORES=true` | iOS/Android receipt sync without real store credentials |
| Mobile SDK | Sample app | Configure, sync, entitlements |
| UI | Maestro YAML flows | Tap-through on emulator/simulator |

Maestro runs human-readable YAML tests on real emulators — the same approach used for mobile UI testing at scale on [maestro.dev](https://maestro.dev/).

## Architecture

```
┌─────────────────┐     HTTP      ┌──────────────────┐
│  Sample App     │──────────────▶│  API (:3000)     │
│  (Expo/RN)      │               │  E2E_MOCK_STORES │
└────────┬────────┘               └────────┬─────────┘
         │                                 │
    Maestro CLI                      Postgres :5433
    taps testIDs                     Redis :6380
```

**Android emulator** reaches the host API at `http://10.0.2.2:3000`.  
**iOS Simulator** uses `http://localhost:3000`.

---

## Prerequisites

1. **Docker Desktop** — for the E2E Postgres/Redis/API stack
2. **Node.js 20+**
3. **Maestro CLI** — [install guide](https://maestro.mobile.dev/getting-started/installing-maestro)
4. **Android Studio** (emulator) and/or **Xcode** (iOS Simulator)
5. **Expo dev environment** — for building the sample app

```bash
# Install Maestro (macOS / Linux)
curl -Ls "https://get.maestro.mobile.dev" | bash

# Verify
maestro --version
```

---

## Step 1 — Start the E2E backend (Docker)

### Option A: Full stack in Docker (recommended)

Starts Postgres, Redis, API, and worker. API runs with `E2E_MOCK_STORES=true` and auto-seeds E2E data.

```bash
npm run e2e:up
```

This uses [`docker/e2e-compose.yml`](../docker/e2e-compose.yml):

| Service | Host port | Notes |
|---------|-----------|-------|
| Postgres | `5433` | DB `opensub_haven_e2e` |
| Redis | `6380` | |
| API | `3000` | Mock Apple/Google verifiers |
| Worker | — | Webhooks + expiry jobs |

Stop and remove volumes:

```bash
npm run e2e:down
```

### Option B: Postgres + Redis only (API runs locally)

Faster iteration when editing API code:

```bash
bash scripts/e2e-local.sh

# In separate terminals:
export DATABASE_URL=postgresql://opensub:opensub@localhost:5433/opensub_haven_e2e
export REDIS_URL=redis://localhost:6380
export E2E_MOCK_STORES=true
npm run dev --workspace=@opensub-haven/api
npm run dev --workspace=@opensub-haven/worker
```

### Verify backend

```bash
curl http://localhost:3000/health
# {"status":"ok","service":"opensub-haven-api"}
```

---

## Step 2 — Seed E2E data

The Docker `e2e:up` script seeds automatically. For local mode:

```bash
export DATABASE_URL=postgresql://opensub:opensub@localhost:5433/opensub_haven_e2e
npm run db:push
npm run db:seed:e2e
```

This creates:

- API key: `sk_live_e2e_opensub_haven_test`
- iOS/Android products with identifier `com.opensubhaven.e2e.pro.monthly`
- `apps/sample-app/.env` with product IDs for the sample app

---

## Step 3 — Build and install the sample app

```bash
cd apps/sample-app
npm install
```

### Android

```bash
# Start an emulator (Android Studio → Device Manager)
npx expo run:android
```

### iOS (macOS only)

```bash
npx expo run:ios
```

The sample app (`dev.opensubhaven.sample`) exposes Maestro `testID`s:

| testID | Purpose |
|--------|---------|
| `home-screen` | Main screen loaded |
| `api-status` | Backend health |
| `sync-ios-button` | iOS sandbox receipt sync |
| `sync-android-button` | Google Play sandbox sync |
| `refresh-entitlements-button` | Reload entitlements |
| `entitlement-pro` | Active subscription visible |

---

## Step 4 — Run Maestro E2E tests

From the **repo root**, with the emulator/simulator running and the app installed:

```bash
# Android
maestro test .maestro/android/

# iOS
maestro test .maestro/ios/

# Single flow
maestro test .maestro/android/subscription-flow.yaml
```

### What the flows do

1. Launch app with clean state
2. Wait for home screen and API health
3. Tap **Sync iOS** or **Sync Google Play** (sandbox tokens)
4. Assert **entitlement-pro** shows `Active`
5. Refresh entitlements and re-assert

Flows live in [`.maestro/`](../.maestro/).

---

## iOS App Store sandbox (real devices / TestFlight)

For testing against **real** Apple receipts (not E2E mocks):

1. Set `E2E_MOCK_STORES=false` (or unset) on the API
2. Configure Apple credentials in `.env`:
   - `APPLE_ISSUER_ID`, `APPLE_KEY_ID`, `APPLE_BUNDLE_ID`, `APPLE_PRIVATE_KEY`
3. Create a [Sandbox Apple ID](https://developer.apple.com/help/app-store-connect/test-in-app-purchases/create-a-sandbox-apple-id)
4. Add a subscription product in App Store Connect matching your `Product.identifier`
5. Integrate `react-native-iap` or StoreKit 2 in your app to obtain a real receipt
6. Pass that receipt to `OpenSub.purchases.syncAppleReceipt(receipt, productId)`

Maestro can still automate the UI after a sandbox purchase — record the flow in [Maestro Studio](https://maestro.dev/) if your app uses native purchase dialogs.

---

## Google Play sandbox (real devices / internal testing)

For **real** Google Play Billing:

1. Set `E2E_MOCK_STORES=false` on the API
2. Set `GOOGLE_SERVICE_ACCOUNT_JSON` with Play Developer API access
3. Upload a build to **Internal testing** in Google Play Console
4. Add license testers in Play Console → Setup → License testing
5. Create an in-app subscription with product ID matching your backend `Product.identifier`
6. Use `react-native-iap` to get `purchaseToken`, then `OpenSub.purchases.syncGooglePurchase(token, productId, packageName)`

Maestro flows can tap through your purchase UI once the Play billing sheet is testable on the emulator (requires Play Store signed build).

---

## E2E mock tokens (CI / local without stores)

When `E2E_MOCK_STORES=true`, the API accepts fixed sandbox tokens:

| Platform | Token | Package |
|----------|-------|---------|
| iOS | `e2e-ios-receipt-sandbox` | — |
| Android | `e2e-android-purchase-sandbox` | `dev.opensubhaven.sample` |

These are defined in [`packages/shared/src/integrations/e2e-verifiers.ts`](../packages/shared/src/integrations/e2e-verifiers.ts).

---

## CI integration (optional)

Example GitHub Actions job (requires macOS for iOS, Linux for Android):

```yaml
e2e-maestro-android:
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
    - run: npm ci && npm run build
    - run: npm run e2e:up
    - uses: reactivecircus/android-emulator-runner@v2
      with:
        api-level: 34
        script: |
          cd apps/sample-app && npm ci && npx expo run:android --no-bundler
          curl -Ls "https://get.maestro.mobile.dev" | bash
          maestro test .maestro/android/
```

See [Maestro Cloud](https://maestro.dev/) for parallel device matrices without maintaining emulators locally.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| API unreachable on Android | Use `10.0.2.2:3000`, not `localhost` |
| API unreachable on iOS | Use `localhost:3000`; ensure `e2e:up` is running |
| Missing product IDs in app | Run `npm run db:seed:e2e` and restart Expo |
| `Invalid Apple receipt` | Ensure `E2E_MOCK_STORES=true` on API |
| Maestro can't find app | Build first: `npx expo run:android` / `run:ios` |
| Postgres port conflict | E2E uses `5433` (not `5432`) to avoid clashing with dev compose |

---

## npm scripts reference

| Script | Description |
|--------|-------------|
| `npm run e2e:up` | Start full Docker E2E stack |
| `npm run e2e:down` | Stop E2E stack and remove volumes |
| `npm run db:seed:e2e` | Seed deterministic E2E data + sample app `.env` |
| `bash scripts/e2e-local.sh` | Postgres + Redis only, API local |

---

## Related docs

- [SDK integration](./sdk-integration.md)
- [CONTRIBUTING.md](../CONTRIBUTING.md)
- [Maestro documentation](https://maestro.mobile.dev/)
