import { API_KEY_HEADER } from "@opensub-haven/shared";

export interface OpenSubConfig {
  apiKey: string;
  baseUrl?: string;
  userId?: string;
}

export interface Subscription {
  id: string;
  status: string;
  platform: string;
  expiresAt: string | null;
  product: {
    id: string;
    name: string;
    identifier: string;
  };
}

export interface Entitlement {
  productId: string;
  identifier: string;
  active: boolean;
  expiresAt: string | null;
}

type CustomerInfoListener = (entitlements: Entitlement[]) => void;

let config: OpenSubConfig | null = null;
const listeners = new Set<CustomerInfoListener>();

/** @internal Test helper */
export function _resetForTests(): void {
  config = null;
  listeners.clear();
  memoryStore.clear();
}

const memoryStore = new Map<string, string>();

async function getStorageItem(key: string): Promise<string | null> {
  try {
    const SecureStore = await import("expo-secure-store");
    return await SecureStore.getItemAsync(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

async function setStorageItem(key: string, value: string): Promise<void> {
  try {
    const SecureStore = await import("expo-secure-store");
    await SecureStore.setItemAsync(key, value);
  } catch {
    memoryStore.set(key, value);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!config) {
    throw new Error("OpenSub not configured. Call OpenSub.configure() first.");
  }

  const baseUrl = config.baseUrl ?? "http://localhost:3000";
  const maxRetries = 3;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          [API_KEY_HEADER]: config.apiKey,
          ...options.headers,
        },
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(
          (body as { error?: { message?: string } }).error?.message ??
            `Request failed: ${response.status}`,
        );
      }

      const json = (await response.json()) as { data: T };
      return json.data;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries - 1) {
        await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
      }
    }
  }

  throw lastError ?? new Error("Request failed");
}

async function resolveUserId(): Promise<string> {
  if (config?.userId) return config.userId;

  const stored = await getStorageItem("opensub_user_id");
  if (stored) return stored;

  const user = await request<{ id: string }>("/v1/users", {
    method: "POST",
    body: JSON.stringify({}),
  });
  await setStorageItem("opensub_user_id", user.id);
  return user.id;
}

function toEntitlements(subscriptions: Subscription[]): Entitlement[] {
  return subscriptions.map((sub) => ({
    productId: sub.product.id,
    identifier: sub.product.identifier,
    active: ["ACTIVE", "RENEWED", "GRACE_PERIOD"].includes(sub.status),
    expiresAt: sub.expiresAt,
  }));
}

async function notifyListeners(): Promise<void> {
  const entitlements = await OpenSub.getEntitlements();
  for (const listener of listeners) {
    listener(entitlements);
  }
}

export const OpenSub = {
  configure(options: OpenSubConfig): void {
    config = options;
  },

  async getEntitlements(userId?: string): Promise<Entitlement[]> {
    const uid = userId ?? (await resolveUserId());
    const subscriptions = await request<Subscription[]>(
      `/v1/subscriptions/${uid}`,
    );
    return toEntitlements(subscriptions);
  },

  addCustomerInfoUpdateListener(listener: CustomerInfoListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  purchases: {
    async syncAppleReceipt(receipt: string, productId: string): Promise<Subscription> {
      const userId = await resolveUserId();
      const subscription = await request<Subscription>("/v1/apple/verify", {
        method: "POST",
        body: JSON.stringify({ userId, productId, receipt }),
      });
      await notifyListeners();
      return subscription;
    },

    async syncGooglePurchase(
      purchaseToken: string,
      productId: string,
      packageName: string,
    ): Promise<Subscription> {
      const userId = await resolveUserId();
      const subscription = await request<Subscription>("/v1/google/verify", {
        method: "POST",
        body: JSON.stringify({
          userId,
          productId,
          purchaseToken,
          packageName,
        }),
      });
      await notifyListeners();
      return subscription;
    },
  },
};

export default OpenSub;
