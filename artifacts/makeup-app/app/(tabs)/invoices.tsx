import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Booking, useBookings } from "@/context/BookingsContext";
import { useColors } from "@/hooks/useColors";

function formatDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function formatTime(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function formatEventDateTime(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return (
    d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) +
    " at " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  );
}

function generateInvoiceText(booking: Booking): string {
  const line = "─────────────────────────────";
  const rows: string[] = [
    "✦  INVOICE — MAKEUP ARTISTRY  ✦",
    line,
    `Booked:   ${formatDate(booking.date)} at ${formatTime(booking.date)}`,
    `Client:   ${booking.name}`,
    booking.phone ? `Phone:    ${booking.phone}` : "",
    line,
    `Service:  ${booking.service}`,
    booking.eventDate ? `Event:    ${formatEventDateTime(booking.eventDate)}` : "",
    booking.location ? `Location: ${booking.location}` : "",
    line,
    `Total:    $${booking.price.toFixed(2)}`,
    booking.advance > 0 ? `Advance:  $${booking.advance.toFixed(2)}` : "",
    booking.dues > 0 ? `Dues:     $${booking.dues.toFixed(2)}` : "",
    booking.notes ? `\nArtist Notes:\n${booking.notes}` : "",
    line,
    "Thank you for choosing my services! ✨",
  ];
  return rows.filter(Boolean).join("\n");
}

export default function InvoicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookings, loading } = useBookings();
  const [selected, setSelected] = useState<Booking | null>(null);
  const [copied, setCopied] = useState(false);

  const styles = makeStyles(colors, insets);

  const handleCopy = async (booking: Booking) => {
    const text = generateInvoiceText(booking);
    await Clipboard.setStringAsync(text);
    setCopied(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopied(false), 2000);
  };

  const isWeb = Platform.OS === "web";

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>Loading...</Text>
        </View>
      ) : bookings.length === 0 ? (
        <View style={styles.center}>
          <Feather name="file-text" size={48} color={colors.muted} />
          <Text style={styles.emptyTitle}>No Invoices Yet</Text>
          <Text style={styles.emptyText}>Invoices are created automatically when you book a client</Text>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, isWeb && { paddingTop: insets.top + 16 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.headerText}>{bookings.length} invoice{bookings.length !== 1 ? "s" : ""}</Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.75}
              onPress={() => setSelected(item)}
            >
              <View style={styles.cardRow}>
                <View style={styles.iconWrap}>
                  <Feather name="file-text" size={20} color={colors.primary} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{item.name}</Text>
                  <Text style={styles.cardService}>{item.service}</Text>
                  {item.eventDate ? (
                    <View style={styles.badgeRow}>
                      <Feather name="calendar" size={11} color={colors.primary} />
                      <Text style={styles.eventText}>{formatEventDateTime(item.eventDate)}</Text>
                    </View>
                  ) : null}
                  {item.location ? (
                    <View style={styles.badgeRow}>
                      <Feather name="map-pin" size={11} color={colors.mutedForeground} />
                      <Text style={styles.cardMeta}>{item.location}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={styles.cardRight}>
                  <Text style={styles.cardPrice}>${item.price.toFixed(2)}</Text>
                  {item.dues > 0 && (
                    <Text style={styles.duesTag}>${item.dues.toFixed(0)} due</Text>
                  )}
                  <TouchableOpacity
                    onPress={() => handleCopy(item)}
                    style={styles.copyBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="copy" size={16} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Invoice Preview Modal */}
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Invoice</Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            {selected && (
              <>
                <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                  <View style={styles.invoiceBody}>
                    <Text style={styles.invoiceText}>{generateInvoiceText(selected)}</Text>
                  </View>
                </ScrollView>

                <TouchableOpacity
                  style={styles.copyFullBtn}
                  onPress={() => selected && handleCopy(selected)}
                  activeOpacity={0.8}
                >
                  <Feather name={copied ? "check" : "copy"} size={16} color="#fff" />
                  <Text style={styles.copyFullBtnText}>
                    {copied ? "Copied!" : "Copy to Clipboard"}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>, insets: ReturnType<typeof useSafeAreaInsets>) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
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
    list: { padding: 16, paddingBottom: 100 },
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
    cardRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    iconWrap: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    cardInfo: { flex: 1 },
    cardName: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    cardService: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    cardMeta: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    badgeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 3,
    },
    eventText: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      color: colors.primary,
    },
    cardRight: { alignItems: "flex-end", gap: 5 },
    cardPrice: {
      fontSize: 16,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    duesTag: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      color: "#e65100",
      backgroundColor: "#fff3e0",
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
    },
    copyBtn: { padding: 4 },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.4)",
      justifyContent: "flex-end",
    },
    modalSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      paddingBottom: 40,
    },
    modalHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      alignSelf: "center",
      marginTop: 12,
      marginBottom: 16,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    modalTitle: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    invoiceBody: {
      backgroundColor: colors.card,
      borderRadius: 14,
      padding: 16,
      marginBottom: 16,
    },
    invoiceText: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      lineHeight: 22,
    },
    copyFullBtn: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      paddingVertical: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    copyFullBtnText: {
      color: "#fff",
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
    },
  });
}
