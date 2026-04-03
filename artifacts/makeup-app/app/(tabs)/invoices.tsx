import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { generateInvoiceHtml } from "@/utils/invoicePdf";

const STUDIO_NAME = "NJ Makeup Studio & Academy";
const STUDIO_PHONE = "8709005014";
const DISCLAIMER =
  "Please note: The rates listed above are part of a customized promotional bundle and are exclusive to this booking. Individual service prices may vary when booked separately.";

function formatDate(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatTime(iso: string) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatEventDateTime(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return (
    d.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) +
    " at " +
    d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })
  );
}

function generateInvoiceText(booking: Booking): string {
  const line = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━";
  const thin = "───────────────────────────────";

  const invNum = `INV-${booking.id.slice(-6).toUpperCase()}`;
  const serviceLines = booking.services
    .filter((s) => s.service)
    .map((s, i) => {
      const member = s.memberName || booking.name;
      return `  ${i + 1}. ${member} — ${s.service}\n     ₹${s.price.toFixed(2)}`;
    });

  const rows: string[] = [
    line,
    `  ${STUDIO_NAME}`,
    `  📞 ${STUDIO_PHONE}`,
    line,
    `  Invoice No: ${invNum}`,
    `  Date: ${formatDate(booking.date)} · ${formatTime(booking.date)}`,
    thin,
    `  Client:   ${booking.name}`,
    booking.phone ? `  Phone:    ${booking.phone}` : "",
    thin,
    booking.eventDate ? `  Event:    ${formatEventDateTime(booking.eventDate)}` : "",
    booking.location ? `  Location: ${booking.location}` : "",
    (booking.eventDate || booking.location) ? thin : "",
    "  SERVICES",
    ...serviceLines,
    thin,
    `  Total:    ₹${booking.price.toFixed(2)}`,
    booking.advance > 0 ? `  Advance:  ₹${booking.advance.toFixed(2)}` : "",
    booking.dues > 0 ? `  Due:      ₹${booking.dues.toFixed(2)}` : `  Status:   ✓ Paid in Full`,
    booking.notes ? `${thin}\n  Notes: ${booking.notes}` : "",
    line,
    `  ${DISCLAIMER}`,
    thin,
    "  Thank you for choosing us! 💖",
    line,
  ];
  return rows.filter((r) => r !== "").join("\n");
}

export default function InvoicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookings, loading } = useBookings();
  const [selected, setSelected] = useState<Booking | null>(null);
  const [copied, setCopied] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const styles = makeStyles(colors, insets);
  const isWeb = Platform.OS === "web";

  const handleCopy = async (booking: Booking) => {
    const text = generateInvoiceText(booking);
    await Clipboard.setStringAsync(text);
    setCopied(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleExportPDF = async (booking: Booking) => {
    if (isWeb) {
      // On web: open a new tab with the HTML invoice (browser can print/save as PDF)
      const html = generateInvoiceHtml(booking);
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      // @ts-ignore
      window.open(url, "_blank");
      return;
    }

    setPdfLoading(true);
    try {
      const html = generateInvoiceHtml(booking);
      const { uri } = await Print.printToFileAsync({ html, base64: false });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: `Invoice — ${booking.name}`,
          UTI: "com.adobe.pdf",
        });
      } else {
        Alert.alert("PDF Saved", `Invoice saved to:\n${uri}`);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", "Could not generate PDF. Please try again.");
    } finally {
      setPdfLoading(false);
    }
  };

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
          <Text style={styles.emptyText}>
            Invoices are created automatically when you book a client
          </Text>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, isWeb && { paddingTop: insets.top + 16 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.studioHeader}>
              <View style={styles.studioLogoBubble}>
                <Text style={styles.studioLogoText}>NJ</Text>
              </View>
              <View>
                <Text style={styles.studioName}>{STUDIO_NAME}</Text>
                <Text style={styles.studioPhone}>📞 {STUDIO_PHONE}</Text>
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const servicesSummary = item.services
              .filter((s) => s.service)
              .map((s) => (s.memberName ? `${s.memberName}: ${s.service}` : s.service))
              .join(", ");
            return (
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
                    <Text style={styles.cardService} numberOfLines={2}>{servicesSummary}</Text>
                    {item.services.length > 1 && (
                      <Text style={styles.memberCount}>{item.services.length} people</Text>
                    )}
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
                    <Text style={styles.cardPrice}>₹{item.price.toFixed(0)}</Text>
                    {item.dues > 0 ? (
                      <Text style={styles.duesTag}>₹{item.dues.toFixed(0)} due</Text>
                    ) : (
                      <Text style={styles.paidTag}>Paid ✓</Text>
                    )}
                    <TouchableOpacity
                      onPress={() => handleCopy(item)}
                      style={styles.actionBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Feather name="copy" size={14} color={colors.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Invoice preview modal */}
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
                <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
                  <View style={styles.invoiceBody}>
                    <Text style={styles.invoiceText}>{generateInvoiceText(selected)}</Text>
                  </View>
                </ScrollView>

                {/* Action buttons */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.copyBtn}
                    onPress={() => selected && handleCopy(selected)}
                    activeOpacity={0.8}
                  >
                    <Feather name={copied ? "check" : "copy"} size={16} color={colors.primary} />
                    <Text style={styles.copyBtnText}>
                      {copied ? "Copied!" : "Copy Text"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.pdfBtn}
                    onPress={() => selected && handleExportPDF(selected)}
                    activeOpacity={0.8}
                    disabled={pdfLoading}
                  >
                    {pdfLoading ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Feather name="download" size={16} color="#fff" />
                        <Text style={styles.pdfBtnText}>
                          {isWeb ? "Open as PDF" : "Export PDF"}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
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
      flex: 1, alignItems: "center", justifyContent: "center",
      gap: 10, paddingHorizontal: 32,
    },
    emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    emptyText: {
      fontSize: 14, fontFamily: "Inter_400Regular",
      color: colors.mutedForeground, textAlign: "center",
    },
    list: { padding: 16, paddingBottom: 100 },
    studioHeader: {
      backgroundColor: colors.primary,
      borderRadius: 16,
      padding: 16,
      marginBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    studioLogoBubble: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: "rgba(255,255,255,0.2)",
      borderWidth: 2,
      borderColor: "rgba(255,255,255,0.4)",
      alignItems: "center",
      justifyContent: "center",
    },
    studioLogoText: {
      fontSize: 18,
      fontFamily: "Inter_700Bold",
      color: "#fff",
    },
    studioName: {
      fontSize: 15,
      fontFamily: "Inter_700Bold",
      color: "#fff",
    },
    studioPhone: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: "rgba(255,255,255,0.85)",
      marginTop: 2,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16, padding: 14, marginBottom: 10,
      shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
    },
    cardRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    iconWrap: {
      width: 42, height: 42, borderRadius: 12,
      backgroundColor: colors.accent, alignItems: "center", justifyContent: "center",
    },
    cardInfo: { flex: 1 },
    cardName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    cardService: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 1 },
    memberCount: { fontSize: 11, fontFamily: "Inter_500Medium", color: colors.primary, marginTop: 2 },
    cardMeta: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    badgeRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
    eventText: { fontSize: 11, fontFamily: "Inter_500Medium", color: colors.primary },
    cardRight: { alignItems: "flex-end", gap: 4 },
    cardPrice: { fontSize: 16, fontFamily: "Inter_700Bold", color: colors.primary },
    duesTag: {
      fontSize: 10, fontFamily: "Inter_500Medium", color: "#e65100",
      backgroundColor: "#fff3e0", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5,
    },
    paidTag: {
      fontSize: 10, fontFamily: "Inter_500Medium", color: "#2e7d32",
      backgroundColor: "#e8f5e9", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5,
    },
    actionBtn: { padding: 4 },
    modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
    modalSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 24, borderTopRightRadius: 24,
      paddingHorizontal: 20, paddingBottom: 40,
    },
    modalHandle: {
      width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border,
      alignSelf: "center", marginTop: 12, marginBottom: 16,
    },
    modalHeader: {
      flexDirection: "row", justifyContent: "space-between",
      alignItems: "center", marginBottom: 14,
    },
    modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground },
    invoiceBody: {
      backgroundColor: colors.card, borderRadius: 14, padding: 14, marginBottom: 14,
    },
    invoiceText: {
      fontSize: 11, fontFamily: "Inter_400Regular",
      color: colors.foreground, lineHeight: 19,
    },
    actionRow: { flexDirection: "row", gap: 10 },
    copyBtn: {
      flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
      gap: 7, paddingVertical: 13, borderRadius: 14,
      borderWidth: 1.5, borderColor: colors.primary,
      backgroundColor: colors.secondary,
    },
    copyBtnText: { color: colors.primary, fontSize: 14, fontFamily: "Inter_600SemiBold" },
    pdfBtn: {
      flex: 1.5, flexDirection: "row", alignItems: "center", justifyContent: "center",
      gap: 7, paddingVertical: 13, borderRadius: 14, backgroundColor: colors.primary,
    },
    pdfBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  });
}
