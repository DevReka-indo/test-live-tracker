import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Location from "expo-location";

const formatNumber = (value: number | null, digits = 6) => {
  if (value === null) {
    return "-";
  }
  return value.toFixed(digits);
};

const formatSpeed = (value: number | null) => {
  if (value === null) {
    return "-";
  }
  const kph = value * 3.6;
  return `${kph.toFixed(1)} km/jam`;
};

export default function App() {
  const [permissionStatus, setPermissionStatus] = useState<string>("meminta izin");
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [tracking, setTracking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingPermission, setLoadingPermission] = useState(true);
  const [watcher, setWatcher] = useState<Location.LocationSubscription | null>(null);

  useEffect(() => {
    let isActive = true;
    const requestPermission = async () => {
      setLoadingPermission(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!isActive) {
        return;
      }
      setPermissionStatus(status);
      setLoadingPermission(false);
      if (status !== "granted") {
        setErrorMessage("Izin lokasi belum diberikan.");
      }
    };

    requestPermission();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (watcher) {
        watcher.remove();
      }
    };
  }, [watcher]);

  const toggleTracking = async () => {
    if (tracking) {
      if (watcher) {
        watcher.remove();
        setWatcher(null);
      }
      setTracking(false);
      return;
    }

    setErrorMessage(null);
    try {
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Highest,
          timeInterval: 2000,
          distanceInterval: 2,
        },
        (result) => {
          setLocation(result);
        }
      );
      setWatcher(subscription);
      setTracking(true);
    } catch (error) {
      setErrorMessage("Gagal memulai pelacakan. Pastikan GPS aktif.");
      setTracking(false);
    }
  };

  const statusLabel = useMemo(() => {
    if (loadingPermission) {
      return "Memeriksa izin lokasi...";
    }
    if (permissionStatus !== "granted") {
      return "Izin lokasi belum diberikan";
    }
    if (tracking) {
      return "Pelacakan aktif";
    }
    return "Pelacakan berhenti";
  }, [loadingPermission, permissionStatus, tracking]);

  const coords = location?.coords;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Live GPS Tracker</Text>
          <Text style={styles.subtitle}>
            Pantau posisi perangkat secara real-time menggunakan Expo Location.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Status</Text>
          <View style={styles.statusRow}>
            {loadingPermission ? (
              <ActivityIndicator color="#62d2a2" />
            ) : (
              <View style={[styles.statusDot, tracking ? styles.dotActive : styles.dotIdle]} />
            )}
            <Text style={styles.statusText}>{statusLabel}</Text>
          </View>
          <Text style={styles.permissionText}>Izin: {permissionStatus}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Koordinat Terkini</Text>
          <View style={styles.grid}>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Latitude</Text>
              <Text style={styles.gridValue}>{formatNumber(coords?.latitude ?? null)}</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Longitude</Text>
              <Text style={styles.gridValue}>{formatNumber(coords?.longitude ?? null)}</Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Akurasi</Text>
              <Text style={styles.gridValue}>
                {coords?.accuracy ? `${coords.accuracy.toFixed(1)} m` : "-"}
              </Text>
            </View>
            <View style={styles.gridItem}>
              <Text style={styles.gridLabel}>Kecepatan</Text>
              <Text style={styles.gridValue}>{formatSpeed(coords?.speed ?? null)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Kontrol</Text>
          <Pressable
            style={[styles.button, tracking ? styles.buttonStop : styles.buttonStart]}
            onPress={toggleTracking}
            disabled={permissionStatus !== "granted"}
          >
            <Text style={styles.buttonText}>{tracking ? "Hentikan" : "Mulai"}</Text>
          </Pressable>
          {permissionStatus !== "granted" && (
            <Text style={styles.helperText}>
              Aktifkan izin lokasi di pengaturan perangkat untuk mulai pelacakan.
            </Text>
          )}
          {errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Detail Teknis</Text>
          <Text style={styles.detailText}>
            Update otomatis setiap 2 detik atau perpindahan 2 meter.
          </Text>
          <Text style={styles.detailText}>
            Mode akurasi tertinggi digunakan untuk hasil terbaik.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0b1020",
  },
  container: {
    padding: 24,
    gap: 20,
  },
  header: {
    gap: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#f5f7ff",
  },
  subtitle: {
    color: "#c7cbe3",
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    backgroundColor: "#141a2f",
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  sectionLabel: {
    color: "#8f9bbf",
    textTransform: "uppercase",
    letterSpacing: 1,
    fontSize: 12,
    fontWeight: "600",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dotActive: {
    backgroundColor: "#62d2a2",
  },
  dotIdle: {
    backgroundColor: "#fdb44b",
  },
  statusText: {
    color: "#f5f7ff",
    fontSize: 16,
    fontWeight: "600",
  },
  permissionText: {
    color: "#9aa3c7",
    fontSize: 13,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  gridItem: {
    flexBasis: "48%",
    backgroundColor: "#1c2440",
    padding: 12,
    borderRadius: 12,
    gap: 6,
  },
  gridLabel: {
    color: "#9aa3c7",
    fontSize: 12,
  },
  gridValue: {
    color: "#f5f7ff",
    fontSize: 16,
    fontWeight: "600",
  },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonStart: {
    backgroundColor: "#3e7bfa",
  },
  buttonStop: {
    backgroundColor: "#f05d5e",
  },
  buttonText: {
    color: "#f5f7ff",
    fontSize: 16,
    fontWeight: "700",
  },
  helperText: {
    color: "#c7cbe3",
    fontSize: 13,
  },
  errorText: {
    color: "#f8b4b4",
    fontSize: 13,
  },
  detailText: {
    color: "#c7cbe3",
    fontSize: 14,
    lineHeight: 20,
  },
});
