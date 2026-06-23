import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { OpenSub, type Entitlement } from "@opensub-haven/sdk";
import {
  E2E_ANDROID_PACKAGE,
  E2E_ANDROID_PURCHASE_TOKEN,
  E2E_IOS_RECEIPT,
} from "@opensub-haven/shared";

const apiKey = process.env.EXPO_PUBLIC_API_KEY ?? "";
const baseUrl =
  Platform.OS === "android"
    ? process.env.EXPO_PUBLIC_API_URL_ANDROID
    : process.env.EXPO_PUBLIC_API_URL_IOS;
const iosProductId = process.env.EXPO_PUBLIC_IOS_PRODUCT_ID ?? "";
const androidProductId = process.env.EXPO_PUBLIC_ANDROID_PRODUCT_ID ?? "";

function apiBaseLabel(): string {
  return baseUrl ?? "not configured";
}

export default function App() {
  const [apiStatus, setApiStatus] = useState<"checking" | "ok" | "error">(
    "checking",
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);

  useEffect(() => {
    if (!apiKey || !baseUrl) {
      setApiStatus("error");
      setMessage("Missing EXPO_PUBLIC_API_KEY or API URL. Run db:seed:e2e.");
      return;
    }

    OpenSub.configure({ apiKey, baseUrl });
    void checkHealth();
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      setApiStatus("checking");
      const res = await fetch(`${baseUrl}/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setApiStatus("ok");
      setMessage("Backend connected");
    } catch (err) {
      setApiStatus("error");
      setMessage(err instanceof Error ? err.message : "API unreachable");
    }
  }, []);

  const refreshEntitlements = useCallback(async () => {
    setBusy(true);
    try {
      const items = await OpenSub.getEntitlements();
      setEntitlements(items);
      setMessage(`Loaded ${items.length} entitlement(s)`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setBusy(false);
    }
  }, []);

  const syncIos = useCallback(async () => {
    setBusy(true);
    try {
      await OpenSub.purchases.syncAppleReceipt(E2E_IOS_RECEIPT, iosProductId);
      await refreshEntitlements();
      setMessage("iOS sandbox receipt synced");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "iOS sync failed");
    } finally {
      setBusy(false);
    }
  }, [iosProductId, refreshEntitlements]);

  const syncAndroid = useCallback(async () => {
    setBusy(true);
    try {
      await OpenSub.purchases.syncGooglePurchase(
        E2E_ANDROID_PURCHASE_TOKEN,
        androidProductId,
        E2E_ANDROID_PACKAGE,
      );
      await refreshEntitlements();
      setMessage("Google Play sandbox purchase synced");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Android sync failed");
    } finally {
      setBusy(false);
    }
  }, [androidProductId, refreshEntitlements]);

  const proEntitlement = entitlements.find((e) => e.active);

  return (
    <ScrollView contentContainerStyle={styles.container} testID="home-screen">
      <StatusBar style="auto" />
      <Text style={styles.title}>OpenSub Haven E2E</Text>
      <Text style={styles.subtitle} testID="api-url-label">
        API: {apiBaseLabel()}
      </Text>

      <View style={styles.card} testID="api-status-card">
        <Text style={styles.label}>API status</Text>
        <Text
          style={styles.value}
          testID="api-status"
          accessibilityLabel={`api-status-${apiStatus}`}
        >
          {apiStatus === "checking" ? "Checking…" : apiStatus.toUpperCase()}
        </Text>
      </View>

      {busy && <ActivityIndicator size="large" testID="loading-indicator" />}

      <Text style={styles.message} testID="status-message">
        {message}
      </Text>

      {Platform.OS === "ios" && (
        <Pressable
          style={styles.button}
          onPress={() => void syncIos()}
          testID="sync-ios-button"
          accessibilityLabel="Sync iOS subscription"
        >
          <Text style={styles.buttonText}>Sync iOS (sandbox)</Text>
        </Pressable>
      )}

      {Platform.OS === "android" && (
        <Pressable
          style={styles.button}
          onPress={() => void syncAndroid()}
          testID="sync-android-button"
          accessibilityLabel="Sync Android subscription"
        >
          <Text style={styles.buttonText}>Sync Google Play (sandbox)</Text>
        </Pressable>
      )}

      <Pressable
        style={[styles.button, styles.secondary]}
        onPress={() => void refreshEntitlements()}
        testID="refresh-entitlements-button"
      >
        <Text style={styles.buttonText}>Refresh entitlements</Text>
      </Pressable>

      <Pressable
        style={[styles.button, styles.secondary]}
        onPress={() => void checkHealth()}
        testID="check-api-button"
      >
        <Text style={styles.buttonText}>Check API health</Text>
      </Pressable>

      <View style={styles.card} testID="entitlements-card">
        <Text style={styles.label}>Entitlements</Text>
        {proEntitlement ? (
          <Text style={styles.active} testID="entitlement-pro">
            {proEntitlement.identifier} — Active
          </Text>
        ) : (
          <Text style={styles.value} testID="entitlement-empty">
            No active entitlements
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 64,
    backgroundColor: "#0f172a",
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#f8fafc",
  },
  subtitle: {
    color: "#94a3b8",
    marginBottom: 8,
  },
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 12,
    padding: 16,
    gap: 4,
  },
  label: {
    color: "#94a3b8",
    fontSize: 12,
    textTransform: "uppercase",
  },
  value: {
    color: "#e2e8f0",
    fontSize: 16,
  },
  active: {
    color: "#4ade80",
    fontSize: 16,
    fontWeight: "600",
  },
  message: {
    color: "#cbd5e1",
    minHeight: 20,
  },
  button: {
    backgroundColor: "#3b82f6",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  secondary: {
    backgroundColor: "#334155",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
});
