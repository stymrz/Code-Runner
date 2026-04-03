import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBookings } from "@/context/BookingsContext";
import { useColors } from "@/hooks/useColors";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export default function BookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookings, addBooking, deleteBooking, loading } = useBookings();

  const [name, setName] = useState("");
  const [service, setService] = useState("");
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const styles = makeStyles(colors, insets);

  const handleBook = async () => {
    if (!name.trim() || !service.trim() || !price.trim()) {
      Alert.alert("Missing Fields", "Please fill in client name, service, and price.");
      return;
    }
    const parsedPrice = parseFloat(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      Alert.alert("Invalid Price", "Please enter a valid price.");
      return;
    }
    setSubmitting(true);
    try {
      await addBooking({ name: name.trim(), service: service.trim(), price: parsedPrice, notes: notes.trim() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setName("");
      setService("");
      setPrice("");
      setNotes("");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: string, clientName: string) => {
    Alert.alert("Remove Booking", `Remove booking for ${clientName}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await deleteBooking(id);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* New Booking Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>New Booking</Text>

          <TextInput
            style={styles.input}
            placeholder="Client Name"
            placeholderTextColor={colors.mutedForeground}
            value={name}
            onChangeText={setName}
            returnKeyType="next"
          />
          <TextInput
            style={styles.input}
            placeholder="Service (e.g., Full Glam)"
            placeholderTextColor={colors.mutedForeground}
            value={service}
            onChangeText={setService}
            returnKeyType="next"
          />
          <TextInput
            style={styles.input}
            placeholder="Price ($)"
            placeholderTextColor={colors.mutedForeground}
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
            returnKeyType="next"
          />
          <TextInput
            style={[styles.input, styles.notesInput]}
            placeholder="Notes (skin type, shades, allergies...)"
            placeholderTextColor={colors.mutedForeground}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={[styles.bookBtn, submitting && styles.bookBtnDisabled]}
            onPress={handleBook}
            activeOpacity={0.8}
            disabled={submitting}
          >
            <Feather name="calendar" size={16} color="#fff" />
            <Text style={styles.bookBtnText}>
              {submitting ? "Saving..." : "Book & Save"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Bookings */}
        <Text style={styles.sectionTitle}>Recent Bookings</Text>

        {loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Loading...</Text>
          </View>
        ) : bookings.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="calendar" size={40} color={colors.muted} />
            <Text style={styles.emptyText}>No bookings yet</Text>
            <Text style={styles.emptySubtext}>Add your first client booking above</Text>
          </View>
        ) : (
          bookings.map((booking) => (
            <View key={booking.id} style={styles.bookingCard}>
              <View style={styles.bookingRow}>
                <View style={styles.bookingAvatar}>
                  <Text style={styles.bookingAvatarText}>
                    {booking.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.bookingInfo}>
                  <Text style={styles.bookingName}>{booking.name}</Text>
                  <Text style={styles.bookingService}>{booking.service}</Text>
                  <Text style={styles.bookingDate}>
                    {formatDate(booking.date)} at {formatTime(booking.date)}
                  </Text>
                  {booking.notes ? (
                    <Text style={styles.bookingNotes} numberOfLines={2}>
                      {booking.notes}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.bookingRight}>
                  <Text style={styles.bookingPrice}>${booking.price.toFixed(2)}</Text>
                  <TouchableOpacity
                    onPress={() => handleDelete(booking.id, booking.name)}
                    style={styles.deleteBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="trash-2" size={16} color={colors.destructive} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>, insets: ReturnType<typeof useSafeAreaInsets>) {
  const isWeb = Platform.OS === "web";
  return StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: isWeb ? insets.top + 16 : 16,
      paddingBottom: 40,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 20,
      marginBottom: 24,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    cardTitle: {
      fontSize: 18,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      marginBottom: 16,
    },
    input: {
      backgroundColor: colors.input,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    notesInput: {
      height: 80,
      paddingTop: 12,
    },
    bookBtn: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      paddingVertical: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      marginTop: 4,
    },
    bookBtnDisabled: { opacity: 0.6 },
    bookBtnText: {
      color: "#fff",
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
    },
    sectionTitle: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      marginBottom: 12,
    },
    emptyState: {
      alignItems: "center",
      paddingVertical: 40,
      gap: 8,
    },
    emptyText: {
      fontSize: 16,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    emptySubtext: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    bookingCard: {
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
    bookingRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
    },
    bookingAvatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    bookingAvatarText: {
      fontSize: 18,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    bookingInfo: { flex: 1 },
    bookingName: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    bookingService: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 1,
    },
    bookingDate: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 2,
    },
    bookingNotes: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 4,
      fontStyle: "italic",
    },
    bookingRight: {
      alignItems: "flex-end",
      gap: 8,
    },
    bookingPrice: {
      fontSize: 16,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    deleteBtn: {
      padding: 4,
    },
  });
}
