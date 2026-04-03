import { Feather } from "@expo/vector-icons";
import React, { useMemo } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBookings } from "@/context/BookingsContext";
import { useColors } from "@/hooks/useColors";

interface ClientSummary {
  name: string;
  totalSpent: number;
  visits: number;
  lastService: string;
  lastDate: string;
}

export default function ClientsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookings, loading } = useBookings();

  const clients = useMemo<ClientSummary[]>(() => {
    const map = new Map<string, ClientSummary>();
    for (const b of bookings) {
      const key = b.name.toLowerCase().trim();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name: b.name,
          totalSpent: b.price,
          visits: 1,
          lastService: b.service,
          lastDate: b.date,
        });
      } else {
        existing.totalSpent += b.price;
        existing.visits += 1;
        if (b.date > existing.lastDate) {
          existing.lastDate = b.date;
          existing.lastService = b.service;
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [bookings]);

  const styles = makeStyles(colors, insets);

  const isWeb = Platform.OS === "web";

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>Loading...</Text>
        </View>
      ) : clients.length === 0 ? (
        <View style={styles.center}>
          <Feather name="users" size={48} color={colors.muted} />
          <Text style={styles.emptyTitle}>No Clients Yet</Text>
          <Text style={styles.emptyText}>Book your first client in the Bookings tab</Text>
        </View>
      ) : (
        <FlatList
          data={clients}
          keyExtractor={(item) => item.name}
          contentContainerStyle={[
            styles.list,
            isWeb && { paddingTop: insets.top + 16 },
          ]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.headerText}>{clients.length} client{clients.length !== 1 ? "s" : ""}</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={styles.info}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.sub}>
                    {item.visits} visit{item.visits !== 1 ? "s" : ""} · Last: {item.lastService}
                  </Text>
                </View>
                <View style={styles.right}>
                  <Text style={styles.total}>${item.totalSpent.toFixed(2)}</Text>
                  <Text style={styles.totalLabel}>total</Text>
                </View>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>, insets: ReturnType<typeof useSafeAreaInsets>) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      paddingHorizontal: 32,
    },
    emptyTitle: {
      fontSize: 18,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      textAlign: "center",
    },
    list: {
      padding: 16,
      paddingBottom: 100,
    },
    headerText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginBottom: 12,
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      marginBottom: 10,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 1,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    avatar: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: colors.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    info: { flex: 1 },
    name: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    sub: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
    },
    right: {
      alignItems: "flex-end",
    },
    total: {
      fontSize: 17,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    totalLabel: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
  });
}
