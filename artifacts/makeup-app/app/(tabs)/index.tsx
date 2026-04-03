import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ClientProfile, useBookings } from "@/context/BookingsContext";
import { useColors } from "@/hooks/useColors";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function formatEventDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) +
    " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// Autocomplete dropdown component
function AutocompleteDropdown({
  suggestions,
  onSelect,
  colors,
}: {
  suggestions: ClientProfile[];
  onSelect: (client: ClientProfile) => void;
  colors: ReturnType<typeof useColors>;
}) {
  if (suggestions.length === 0) return null;
  return (
    <View style={{
      backgroundColor: colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: -6,
      marginBottom: 10,
      overflow: "hidden",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 4,
      zIndex: 100,
    }}>
      {suggestions.map((client, idx) => (
        <TouchableOpacity
          key={client.name + idx}
          onPress={() => onSelect(client)}
          activeOpacity={0.7}
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderBottomWidth: idx < suggestions.length - 1 ? 1 : 0,
            borderBottomColor: colors.border,
            gap: 10,
          }}
        >
          <View style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: colors.accent,
            alignItems: "center",
            justifyContent: "center",
          }}>
            <Text style={{ fontSize: 15, fontFamily: "Inter_700Bold", color: colors.primary }}>
              {client.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.foreground }}>
              {client.name}
            </Text>
            {client.phone ? (
              <Text style={{ fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground }}>
                {client.phone}
              </Text>
            ) : null}
          </View>
          <View style={{
            backgroundColor: colors.secondary,
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 3,
          }}>
            <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: colors.primary }}>
              Returning
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function BookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookings, addBooking, deleteBooking, clientProfiles, loading } = useBookings();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("");
  const [price, setPrice] = useState("");
  const [advance, setAdvance] = useState("");
  const [dues, setDues] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState<Date | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Autocomplete
  const [nameSuggestions, setNameSuggestions] = useState<ClientProfile[]>([]);
  const [phoneSuggestions, setPhoneSuggestions] = useState<ClientProfile[]>([]);

  // Date picker
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<"date" | "time">("date");
  const [tempDate, setTempDate] = useState<Date>(new Date());

  const styles = makeStyles(colors, insets);

  // Auto-calculate dues when price or advance changes
  const handlePriceChange = useCallback((val: string) => {
    setPrice(val);
    const p = parseFloat(val) || 0;
    const a = parseFloat(advance) || 0;
    const d = Math.max(0, p - a);
    setDues(d > 0 ? d.toFixed(2) : "");
  }, [advance]);

  const handleAdvanceChange = useCallback((val: string) => {
    setAdvance(val);
    const p = parseFloat(price) || 0;
    const a = parseFloat(val) || 0;
    const d = Math.max(0, p - a);
    setDues(d > 0 ? d.toFixed(2) : "");
  }, [price]);

  // Autocomplete handlers
  const handleNameChange = (val: string) => {
    setName(val);
    if (val.trim().length >= 1) {
      const lower = val.toLowerCase();
      const matches = clientProfiles.filter((c) =>
        c.name.toLowerCase().startsWith(lower) || c.name.toLowerCase().includes(lower)
      ).slice(0, 5);
      setNameSuggestions(matches);
    } else {
      setNameSuggestions([]);
    }
  };

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    if (val.replace(/\D/g, "").length >= 3) {
      const cleaned = val.replace(/\D/g, "");
      const matches = clientProfiles.filter((c) =>
        c.phone.replace(/\D/g, "").includes(cleaned)
      ).slice(0, 5);
      setPhoneSuggestions(matches);
    } else {
      setPhoneSuggestions([]);
    }
  };

  const fillClientDetails = (client: ClientProfile) => {
    setName(client.name);
    setPhone(client.phone);
    setNotes(client.notes);
    setNameSuggestions([]);
    setPhoneSuggestions([]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Date picker
  const openDatePicker = () => {
    setTempDate(eventDate ?? new Date());
    setDatePickerMode("date");
    setShowDatePicker(true);
  };

  const onDateChange = (_: unknown, selected?: Date) => {
    if (!selected) return;
    if (Platform.OS === "android") {
      if (datePickerMode === "date") {
        setTempDate(selected);
        setDatePickerMode("time");
      } else {
        setEventDate(selected);
        setShowDatePicker(false);
      }
    } else {
      setTempDate(selected);
    }
  };

  const confirmDate = () => {
    setEventDate(tempDate);
    setShowDatePicker(false);
  };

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
      await addBooking({
        name: name.trim(),
        phone: phone.trim(),
        service: service.trim(),
        price: parsedPrice,
        advance: parseFloat(advance) || 0,
        dues: parseFloat(dues) || 0,
        location: location.trim(),
        eventDate: eventDate?.toISOString() ?? "",
        notes: notes.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setName(""); setPhone(""); setService(""); setPrice("");
      setAdvance(""); setDues(""); setLocation(""); setEventDate(null); setNotes("");
      setNameSuggestions([]); setPhoneSuggestions([]);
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

  const isWeb = Platform.OS === "web";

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

          {/* Client Name with autocomplete */}
          <Text style={styles.label}>Client Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Start typing name..."
            placeholderTextColor={colors.mutedForeground}
            value={name}
            onChangeText={handleNameChange}
            returnKeyType="next"
            autoCapitalize="words"
          />
          <AutocompleteDropdown
            suggestions={nameSuggestions}
            onSelect={fillClientDetails}
            colors={colors}
          />

          {/* Phone with autocomplete */}
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. +1 234 567 8900"
            placeholderTextColor={colors.mutedForeground}
            value={phone}
            onChangeText={handlePhoneChange}
            keyboardType="phone-pad"
            returnKeyType="next"
          />
          <AutocompleteDropdown
            suggestions={phoneSuggestions}
            onSelect={fillClientDetails}
            colors={colors}
          />

          {/* Service */}
          <Text style={styles.label}>Service *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Full Glam, Bridal Makeup"
            placeholderTextColor={colors.mutedForeground}
            value={service}
            onChangeText={setService}
            returnKeyType="next"
          />

          {/* Event Date & Time */}
          <Text style={styles.label}>Event Date & Time</Text>
          <TouchableOpacity style={[styles.input, styles.dateField]} onPress={openDatePicker} activeOpacity={0.7}>
            <Feather name="calendar" size={16} color={eventDate ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.dateText, !eventDate && { color: colors.mutedForeground }]}>
              {eventDate ? formatEventDate(eventDate.toISOString()) : "Select date & time"}
            </Text>
            {eventDate && (
              <TouchableOpacity onPress={() => setEventDate(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Feather name="x" size={14} color={colors.mutedForeground} />
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          {/* Event Location */}
          <Text style={styles.label}>Event Location</Text>
          <TextInput
            style={styles.input}
            placeholder="Venue or address"
            placeholderTextColor={colors.mutedForeground}
            value={location}
            onChangeText={setLocation}
            returnKeyType="next"
          />

          {/* Price / Advance / Dues in a row */}
          <Text style={styles.label}>Payment *</Text>
          <View style={styles.rowInputs}>
            <View style={styles.rowInputWrap}>
              <Text style={styles.subLabel}>Total ($)</Text>
              <TextInput
                style={[styles.input, { marginBottom: 0 }]}
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                value={price}
                onChangeText={handlePriceChange}
                keyboardType="decimal-pad"
                returnKeyType="next"
              />
            </View>
            <View style={styles.rowInputWrap}>
              <Text style={styles.subLabel}>Advance ($)</Text>
              <TextInput
                style={[styles.input, { marginBottom: 0 }]}
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                value={advance}
                onChangeText={handleAdvanceChange}
                keyboardType="decimal-pad"
                returnKeyType="next"
              />
            </View>
            <View style={styles.rowInputWrap}>
              <Text style={styles.subLabel}>Dues ($)</Text>
              <TextInput
                style={[styles.input, { marginBottom: 0, backgroundColor: colors.muted }]}
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                value={dues}
                onChangeText={setDues}
                keyboardType="decimal-pad"
                returnKeyType="next"
              />
            </View>
          </View>
          <View style={{ height: 10 }} />

          {/* Notes */}
          <Text style={styles.label}>Artist Notes</Text>
          <TextInput
            style={[styles.input, styles.notesInput]}
            placeholder="Skin type, shades, allergies, references..."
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
                  {booking.phone ? (
                    <Text style={styles.bookingMeta}>{booking.phone}</Text>
                  ) : null}
                  <Text style={styles.bookingService}>{booking.service}</Text>
                  {booking.eventDate ? (
                    <View style={styles.eventDateBadge}>
                      <Feather name="calendar" size={11} color={colors.primary} />
                      <Text style={styles.eventDateText}>{formatEventDate(booking.eventDate)}</Text>
                    </View>
                  ) : null}
                  {booking.location ? (
                    <View style={styles.locationRow}>
                      <Feather name="map-pin" size={11} color={colors.mutedForeground} />
                      <Text style={styles.bookingMeta}>{booking.location}</Text>
                    </View>
                  ) : null}
                  {booking.notes ? (
                    <Text style={styles.bookingNotes} numberOfLines={1}>{booking.notes}</Text>
                  ) : null}
                </View>
                <View style={styles.bookingRight}>
                  <Text style={styles.bookingPrice}>${booking.price.toFixed(2)}</Text>
                  {booking.advance > 0 && (
                    <Text style={styles.advanceTag}>+${booking.advance.toFixed(0)} adv</Text>
                  )}
                  {booking.dues > 0 && (
                    <Text style={styles.duesTag}>${booking.dues.toFixed(0)} due</Text>
                  )}
                  <TouchableOpacity
                    onPress={() => handleDelete(booking.id, booking.name)}
                    style={styles.deleteBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="trash-2" size={15} color={colors.destructive} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Date Picker — iOS modal */}
      {showDatePicker && Platform.OS === "ios" && (
        <Modal transparent animationType="slide">
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerSheet}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text style={styles.pickerCancel}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.pickerTitle}>Event Date & Time</Text>
                <TouchableOpacity onPress={confirmDate}>
                  <Text style={styles.pickerDone}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="datetime"
                display="spinner"
                onChange={onDateChange}
                style={{ height: 200 }}
                minimumDate={new Date()}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Date Picker — Android (shows natively) */}
      {showDatePicker && Platform.OS === "android" && (
        <DateTimePicker
          value={tempDate}
          mode={datePickerMode}
          display="default"
          onChange={onDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* Date Picker — Web fallback */}
      {showDatePicker && isWeb && (
        <Modal transparent animationType="fade">
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerSheet}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text style={styles.pickerCancel}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.pickerTitle}>Event Date & Time</Text>
                <TouchableOpacity onPress={confirmDate}>
                  <Text style={styles.pickerDone}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="datetime"
                display="spinner"
                onChange={onDateChange}
                style={{ height: 200 }}
              />
            </View>
          </View>
        </Modal>
      )}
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
    label: {
      fontSize: 12,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginBottom: 5,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    subLabel: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginBottom: 4,
    },
    input: {
      backgroundColor: colors.input,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    notesInput: {
      height: 80,
      paddingTop: 12,
    },
    dateField: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    dateText: {
      flex: 1,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
    },
    rowInputs: {
      flexDirection: "row",
      gap: 8,
    },
    rowInputWrap: {
      flex: 1,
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
    bookingMeta: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 1,
    },
    eventDateBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 4,
    },
    eventDateText: {
      fontSize: 12,
      fontFamily: "Inter_500Medium",
      color: colors.primary,
    },
    locationRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 2,
    },
    bookingNotes: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 3,
      fontStyle: "italic",
    },
    bookingRight: {
      alignItems: "flex-end",
      gap: 4,
      minWidth: 64,
    },
    bookingPrice: {
      fontSize: 16,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    advanceTag: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      color: colors.success,
      backgroundColor: "#e8f5e9",
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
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
    deleteBtn: { padding: 4, marginTop: 4 },
    // Date picker sheet
    pickerOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.4)",
      justifyContent: "flex-end",
    },
    pickerSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingBottom: 40,
    },
    pickerHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    pickerTitle: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    pickerCancel: {
      fontSize: 16,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    pickerDone: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
  });
}
