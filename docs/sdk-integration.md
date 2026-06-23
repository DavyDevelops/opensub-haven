# SDK Integration Guide

Integrate OpenSub Haven into your Expo or React Native app using `@opensub-haven/sdk`.

## Installation

```bash
npm install @opensub-haven/sdk expo-secure-store
```

## Configure

```typescript
import { OpenSub } from "@opensub-haven/sdk";

OpenSub.configure({
  apiKey: "sk_live_your_api_key",
  baseUrl: "https://api.your-domain.com", // optional, defaults to localhost
});
```

## iOS — sync App Store receipt

Use `react-native-iap` or Expo's in-app purchase APIs to obtain the receipt, then sync:

```typescript
import { OpenSub } from "@opensub-haven/sdk";

// productId is your OpenSub product ID (from POST /v1/products)
const subscription = await OpenSub.purchases.syncAppleReceipt(
  receiptData,
  "clxxxxxxxx_product_id",
);

console.log(subscription.status); // ACTIVE
```

## Android — sync Play purchase

```typescript
const subscription = await OpenSub.purchases.syncGooglePurchase(
  purchaseToken,
  "clxxxxxxxx_product_id",
  "com.yourapp.package",
);
```

## Check entitlements

```typescript
const entitlements = await OpenSub.getEntitlements();

for (const e of entitlements) {
  if (e.active) {
    console.log(`User has access to ${e.identifier}`);
  }
}
```

## Listen for updates

```typescript
const unsubscribe = OpenSub.addCustomerInfoUpdateListener((entitlements) => {
  // Update UI when subscription state changes
});

// Later
unsubscribe();
```

## User identity

By default the SDK creates an anonymous user via `POST /v1/users` and stores the ID in `expo-secure-store`. To use your own user ID:

```typescript
OpenSub.configure({
  apiKey: "sk_live_xxx",
  userId: "your-internal-user-id",
});
```

Ensure the user exists in OpenSub (create via API) before syncing purchases.

## Error handling

The SDK retries failed requests up to 3 times with exponential backoff. Wrap calls in try/catch:

```typescript
try {
  await OpenSub.purchases.syncAppleReceipt(receipt, productId);
} catch (err) {
  console.error("Sync failed:", err);
}
```
