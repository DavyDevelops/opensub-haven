import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpenSub, _resetForTests } from "../index.js";

describe("OpenSub SDK", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as never;
    OpenSub.configure({
      apiKey: "sk_live_test",
      baseUrl: "http://localhost:3000",
      userId: "user_123",
    });
  });

  afterEach(() => {
    _resetForTests();
    vi.restoreAllMocks();
  });

  it("throws when not configured", async () => {
    _resetForTests();
    await expect(OpenSub.getEntitlements("user_123")).rejects.toThrow(
      "OpenSub not configured",
    );
  });

  it("fetches entitlements", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: [
          {
            id: "sub_1",
            status: "ACTIVE",
            platform: "IOS",
            expiresAt: "2025-12-31T00:00:00.000Z",
            product: {
              id: "prod_1",
              name: "Pro",
              identifier: "com.test.pro",
            },
          },
        ],
      }),
    });

    const entitlements = await OpenSub.getEntitlements("user_123");
    expect(entitlements).toHaveLength(1);
    expect(entitlements[0].active).toBe(true);
    expect(entitlements[0].identifier).toBe("com.test.pro");
  });

  it("syncs apple receipt and notifies listeners", async () => {
    const listener = vi.fn();
    OpenSub.addCustomerInfoUpdateListener(listener);

    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: "sub_1",
            status: "ACTIVE",
            platform: "IOS",
            expiresAt: null,
            product: {
              id: "prod_1",
              name: "Pro",
              identifier: "com.test.pro",
            },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: [] }),
      });

    const sub = await OpenSub.purchases.syncAppleReceipt("receipt", "prod_1");
    expect(sub.status).toBe("ACTIVE");
    expect(listener).toHaveBeenCalled();
  });

  it("retries on network failure", async () => {
    fetchMock
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: [] }),
      });

    const entitlements = await OpenSub.getEntitlements("user_123");
    expect(entitlements).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
