import { Feather } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as Haptics from "expo-haptics";
import React, { useCallback, useState } from "react";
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

import { ClientProfile, ServiceEntry, useBookings } from "@/context/BookingsContext";
import { useColors } from "@/hooks/useColors";

const STUDIO_PHONE = "8709005014";

function formatBookingDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatEventDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return (
    d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) +
    " · " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
  );
}

// ─── Autocomplete dropdown ───────────────────────────────────────────────────

function AutocompleteDropdown({
  suggestions,
  onSelect,
  colors,
}: {
  suggestions: ClientProfile[];
  onSelect: (c: ClientProfile) => void;
  colors: ReturnType<typeof useColors>;
}) {
  if (suggestions.length === 0) return null;
  return (
    <View style={{
      backgroundColor: colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: -10,
      marginBottom: 14,
      overflow: "hidden",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 5,
      zIndex: 200,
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
            paddingVertical: 11,
            borderBottomWidth: idx < suggestions.length - 1 ? 1 : 0,
            borderBottomColor: colors.border,
            gap: 10,
          }}
        >
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: colors.accent,
            alignItems: "center",
            justifyContent: "center",
          }}>
            <Text style={{ fontSize: 14, fontFamily: "Inter_700Bold", color: colors.primary }}>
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
            paddingHorizontal: 7,
            paddingVertical: 3,
          }}>
            <Text style={{ fontSize: 10, fontFamily: "Inter_600SemiBold", color: colors.primary }}>
              RETURNING
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ─── Web-safe date/time inputs ────────────────────────────────────────────────

function WebDateInput({
  value,
  onChange,
  colors,
}: {
  value: Date | null;
  onChange: (d: Date) => void;
  colors: ReturnType<typeof useColors>;
}) {
  const dateStr = value
    ? value.toISOString().slice(0, 10)
    : "";
  const timeStr = value
    ? value.toTimeString().slice(0, 5)
    : "";

  const handleDate = (text: string) => {
    const base = value ?? new Date();
    const [y, m, d] = text.split("-").map(Number);
    if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
      const next = new Date(base);
      next.setFullYear(y, m - 1, d);
      onChange(next);
    }
  };

  const handleTime = (text: string) => {
    const base = value ?? new Date();
    const [h, min] = text.split(":").map(Number);
    if (!isNaN(h) && !isNaN(min)) {
      const next = new Date(base);
      next.setHours(h, min);
      onChange(next);
    }
  };

  const inputStyle = {
    flex: 1,
    backgroundColor: colors.input,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14 as const,
    fontFamily: "Inter_400Regular",
    color: colors.foreground,
    borderWidth: 1,
    borderColor: colors.border,
  };

  return (
    <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
      <TextInput
        style={inputStyle}
        value={dateStr}
        onChangeText={handleDate}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={colors.mutedForeground}
        maxLength={10}
      />
      <TextInput
        style={inputStyle}
        value={timeStr}
        onChangeText={handleTime}
        placeholder="HH:MM"
        placeholderTextColor={colors.mutedForeground}
        maxLength={5}
        keyboardType="numeric"
      />
    </View>
  );
}

// ─── Service entry row ────────────────────────────────────────────────────────

function ServiceRow({
  entry,
  index,
  canRemove,
  primaryName,
  onUpdate,
  onRemove,
  colors,
}: {
  entry: ServiceEntry;
  index: number;
  canRemove: boolean;
  primaryName: string;
  onUpdate: (idx: number, field: keyof ServiceEntry, val: string) => void;
  onRemove: (idx: number) => void;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={{
      backgroundColor: colors.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      marginBottom: 10,
      gap: 8,
    }}>
      {/* Row header */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ fontSize: 12, fontFamily: "Inter_500Medium", color: colors.primary }}>
          Person {index + 1}
        </Text>
        {canRemove && (
          <TouchableOpacity
            onPress={() => onRemove(index)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={16} color={colors.destructive} />
          </TouchableOpacity>
        )}
      </View>

      {/* Member name */}
      <TextInput
        style={{
          backgroundColor: colors.input,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontSize: 14,
          fontFamily: "Inter_400Regular",
          color: colors.foreground,
          borderWidth: 1,
          borderColor: colors.border,
        }}
        placeholder={index === 0 ? `Member name (default: ${primaryName || "primary client"})` : "Member name"}
        placeholderTextColor={colors.mutedForeground}
        value={entry.memberName}
        onChangeText={(v) => onUpdate(index, "memberName", v)}
        autoCapitalize="words"
      />

      {/* Service + price side by side */}
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          style={{
            flex: 2,
            backgroundColor: colors.input,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            fontSize: 14,
            fontFamily: "Inter_400Regular",
            color: colors.foreground,
            borderWidth: 1,
            borderColor: colors.border,
          }}
          placeholder="Service (e.g. Full Glam)"
          placeholderTextColor={colors.mutedForeground}
          value={entry.service}
          onChangeText={(v) => onUpdate(index, "service", v)}
        />
        <TextInput
          style={{
            flex: 1,
            backgroundColor: colors.input,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            fontSize: 14,
            fontFamily: "Inter_400Regular",
            color: colors.foreground,
            borderWidth: 1,
            borderColor: colors.border,
          }}
          placeholder="₹ Price"
          placeholderTextColor={colors.mutedForeground}
          value={entry.price > 0 ? String(entry.price) : ""}
          onChangeText={(v) => onUpdate(index, "price", v)}
          keyboardType="decimal-pad"
        />
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

const defaultService = (): ServiceEntry => ({ memberName: "", service: "", price: 0 });

export default function BookingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookings, addBooking, deleteBooking, clientProfiles, loading } = useBookings();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [serviceEntries, setServiceEntries] = useState<ServiceEntry[]>([defaultService()]);
  const [advance, setAdvance] = useState("");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState<Date | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [nameSuggestions, setNameSuggestions] = useState<ClientProfile[]>([]);
  const [phoneSuggestions, setPhoneSuggestions] = useState<ClientProfile[]>([]);

  // Date picker state (native only)
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<"date" | "time">("date");
  const [tempDate, setTempDate] = useState<Date>(new Date());

  const styles = makeStyles(colors, insets);
  const isWeb = Platform.OS === "web";

  // Total price = sum of all service prices
  const totalPrice = serviceEntries.reduce((sum, e) => sum + (Number(e.price) || 0), 0);
  const advanceNum = parseFloat(advance) || 0;
  const dues = Math.max(0, totalPrice - advanceNum);

  // Service entry handlers
  const updateServiceEntry = useCallback((idx: number, field: keyof ServiceEntry, val: string) => {
    setServiceEntries((prev) => {
      const next = [...prev];
      if (field === "price") {
        next[idx] = { ...next[idx], price: parseFloat(val) || 0 };
      } else {
        next[idx] = { ...next[idx], [field]: val };
      }
      return next;
    });
  }, []);

  const addServiceEntry = () => {
    setServiceEntries((prev) => [...prev, defaultService()]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const removeServiceEntry = (idx: number) => {
    setServiceEntries((prev) => prev.filter((_, i) => i !== idx));
  };

  // Autocomplete
  const handleNameChange = (val: string) => {
    setName(val);
    if (val.trim().length >= 1) {
      const lower = val.toLowerCase();
      setNameSuggestions(
        clientProfiles
          .filter((c) => c.name.toLowerCase().startsWith(lower) || c.name.toLowerCase().includes(lower))
          .slice(0, 5)
      );
    } else {
      setNameSuggestions([]);
    }
  };

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    if (val.replace(/\D/g, "").length >= 3) {
      const cleaned = val.replace(/\D/g, "");
      setPhoneSuggestions(
        clientProfiles.filter((c) => c.phone.replace(/\D/g, "").includes(cleaned)).slice(0, 5)
      );
    } else {
      setPhoneSuggestions([]);
    }
  };

  const fillClient = (client: ClientProfile) => {
    setName(client.name);
    setPhone(client.phone);
    setNotes(client.notes);
    setNameSuggestions([]);
    setPhoneSuggestions([]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Date picker (native)
  const openDatePicker = () => {
    setTempDate(eventDate ?? new Date());
    setDatePickerMode("date");
    setShowDatePicker(true);
  };

  const onNativeDateChange = (_: unknown, selected?: Date) => {
    if (!selected) {
      setShowDatePicker(false);
      return;
    }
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
    if (!name.trim()) {
      Alert.alert("Missing Field", "Please enter the client name.");
      return;
    }
    const hasService = serviceEntries.some((e) => e.service.trim());
    if (!hasService) {
      Alert.alert("Missing Field", "Please enter at least one service.");
      return;
    }
    if (totalPrice <= 0) {
      Alert.alert("Missing Field", "Please enter the price for at least one service.");
      return;
    }
    setSubmitting(true);
    try {
      await addBooking({
        name: name.trim(),
        phone: phone.trim(),
        services: serviceEntries.map((e) => ({
          memberName: e.memberName.trim(),
          service: e.service.trim(),
          price: Number(e.price) || 0,
        })),
        price: totalPrice,
        advance: advanceNum,
        dues,
        location: location.trim(),
        eventDate: eventDate?.toISOString() ?? "",
        notes: notes.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setName(""); setPhone(""); setServiceEntries([defaultService()]);
      setAdvance(""); setLocation(""); setEventDate(null); setNotes("");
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
        {/* ── NEW BOOKING FORM ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>New Booking</Text>

          {/* Client Name */}
          <Text style={styles.label}>Client Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Start typing name..."
            placeholderTextColor={colors.mutedForeground}
            value={name}
            onChangeText={handleNameChange}
            autoCapitalize="words"
          />
          <AutocompleteDropdown suggestions={nameSuggestions} onSelect={fillClient} colors={colors} />

          {/* Phone */}
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 9876543210"
            placeholderTextColor={colors.mutedForeground}
            value={phone}
            onChangeText={handlePhoneChange}
            keyboardType="phone-pad"
          />
          <AutocompleteDropdown suggestions={phoneSuggestions} onSelect={fillClient} colors={colors} />

          {/* Services & Members */}
          <Text style={styles.label}>Services & Members *</Text>
          {serviceEntries.map((entry, idx) => (
            <ServiceRow
              key={idx}
              entry={entry}
              index={idx}
              canRemove={serviceEntries.length > 1}
              primaryName={name}
              onUpdate={updateServiceEntry}
              onRemove={removeServiceEntry}
              colors={colors}
            />
          ))}

          <TouchableOpacity style={styles.addServiceBtn} onPress={addServiceEntry} activeOpacity={0.7}>
            <Feather name="plus" size={15} color={colors.primary} />
            <Text style={styles.addServiceText}>Add Another Member / Service</Text>
          </TouchableOpacity>

          {/* Price summary */}
          <View style={styles.priceSummaryBox}>
            <View style={styles.priceSummaryRow}>
              <Text style={styles.priceSummaryLabel}>Total</Text>
              <Text style={styles.priceSummaryTotal}>₹{totalPrice.toFixed(2)}</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.priceRowLabel}>Advance Paid</Text>
              <View style={styles.advanceInputWrap}>
                <Text style={styles.currencySymbol}>₹</Text>
                <TextInput
                  style={styles.advanceInput}
                  placeholder="0.00"
                  placeholderTextColor={colors.mutedForeground}
                  value={advance}
                  onChangeText={setAdvance}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <View style={styles.priceRow}>
              <Text style={[styles.priceRowLabel, { color: dues > 0 ? "#e65100" : colors.success }]}>
                Dues Remaining
              </Text>
              <Text style={[styles.duesValue, { color: dues > 0 ? "#e65100" : colors.success }]}>
                ₹{dues.toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Event Date & Time */}
          <Text style={styles.label}>Event Date & Time</Text>
          {isWeb ? (
            <WebDateInput value={eventDate} onChange={setEventDate} colors={colors} />
          ) : (
            <TouchableOpacity style={[styles.input, styles.dateField]} onPress={openDatePicker} activeOpacity={0.7}>
              <Feather name="calendar" size={16} color={eventDate ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.dateText, !eventDate && { color: colors.mutedForeground }]}>
                {eventDate ? formatEventDate(eventDate.toISOString()) : "Tap to select date & time"}
              </Text>
              {eventDate && (
                <TouchableOpacity onPress={() => setEventDate(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Feather name="x" size={14} color={colors.mutedForeground} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          )}

          {/* Event Location */}
          <Text style={styles.label}>Event Location</Text>
          <TextInput
            style={styles.input}
            placeholder="Venue or address"
            placeholderTextColor={colors.mutedForeground}
            value={location}
            onChangeText={setLocation}
          />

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
            <Text style={styles.bookBtnText}>{submitting ? "Saving..." : "Book & Save"}</Text>
          </TouchableOpacity>
        </View>

        {/* ── RECENT BOOKINGS ── */}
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
          bookings.map((booking) => {
            const servicesSummary = booking.services
              .map((s) => (s.memberName ? `${s.memberName}: ${s.service}` : s.service))
              .filter(Boolean)
              .join(", ");
            return (
              <View key={booking.id} style={styles.bookingCard}>
                <View style={styles.bookingRow}>
                  <View style={styles.bookingAvatar}>
                    <Text style={styles.bookingAvatarText}>{booking.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={styles.bookingInfo}>
                    <Text style={styles.bookingName}>{booking.name}</Text>
                    {booking.phone ? <Text style={styles.bookingMeta}>{booking.phone}</Text> : null}
                    <Text style={styles.bookingService} numberOfLines={2}>{servicesSummary}</Text>
                    {booking.services.length > 1 && (
                      <Text style={styles.memberCount}>{booking.services.length} people</Text>
                    )}
                    {booking.eventDate ? (
                      <View style={styles.eventBadge}>
                        <Feather name="calendar" size={11} color={colors.primary} />
                        <Text style={styles.eventBadgeText}>{formatEventDate(booking.eventDate)}</Text>
                      </View>
                    ) : null}
                    {booking.location ? (
                      <View style={styles.locationRow}>
                        <Feather name="map-pin" size={11} color={colors.mutedForeground} />
                        <Text style={styles.bookingMeta}>{booking.location}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.bookingRight}>
                    <Text style={styles.bookingPrice}>₹{booking.price.toFixed(0)}</Text>
                    {booking.advance > 0 && (
                      <Text style={styles.advanceTag}>+₹{booking.advance.toFixed(0)}</Text>
                    )}
                    {booking.dues > 0 && (
                      <Text style={styles.duesTag}>₹{booking.dues.toFixed(0)} due</Text>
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
                <Text style={styles.bookedOn}>Booked {formatBookingDate(booking.date)}</Text>
              </View>
            );
          })
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* ── DATE PICKER (iOS) ── */}
      {showDatePicker && Platform.OS === "ios" && (
        <Modal transparent animationType="slide">
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerSheet}>
              <View style={styles.pickerHandle} />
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
                onChange={onNativeDateChange}
                themeVariant="light"
                style={{ height: 220, width: "100%" }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* ── DATE PICKER (Android — shows natively, two-step) ── */}
      {showDatePicker && Platform.OS === "android" && (
        <DateTimePicker
          value={tempDate}
          mode={datePickerMode}
          display="default"
          onChange={onNativeDateChange}
        />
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
      marginBottom: 18,
    },
    label: {
      fontSize: 11,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      marginBottom: 6,
      textTransform: "uppercase",
      letterSpacing: 0.6,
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
    notesInput: { height: 80, paddingTop: 12 },
    dateField: { flexDirection: "row", alignItems: "center", gap: 8 },
    dateText: {
      flex: 1,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
    },
    addServiceBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 10,
      borderWidth: 1,
      borderStyle: "dashed" as const,
      borderColor: colors.primary,
      marginBottom: 16,
      justifyContent: "center",
    },
    addServiceText: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
    priceSummaryBox: {
      backgroundColor: colors.secondary,
      borderRadius: 14,
      padding: 14,
      marginBottom: 16,
      gap: 10,
    },
    priceSummaryRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    priceSummaryLabel: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    priceSummaryTotal: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.primary,
    },
    priceRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    priceRowLabel: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    advanceInputWrap: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 8,
      minWidth: 90,
    },
    currencySymbol: {
      fontSize: 14,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      marginRight: 2,
    },
    advanceInput: {
      fontSize: 14,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      paddingVertical: 6,
      minWidth: 60,
    },
    duesValue: {
      fontSize: 14,
      fontFamily: "Inter_700Bold",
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
    bookBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_600SemiBold" },
    sectionTitle: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
      marginBottom: 12,
    },
    emptyState: { alignItems: "center", paddingVertical: 40, gap: 8 },
    emptyText: { fontSize: 16, fontFamily: "Inter_500Medium", color: colors.mutedForeground },
    emptySubtext: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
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
    bookingRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    bookingAvatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    bookingAvatarText: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.primary },
    bookingInfo: { flex: 1 },
    bookingName: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    bookingMeta: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 1 },
    bookingService: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.mutedForeground, marginTop: 2 },
    memberCount: {
      fontSize: 11,
      fontFamily: "Inter_500Medium",
      color: colors.primary,
      marginTop: 2,
    },
    eventBadge: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
    eventBadgeText: { fontSize: 11, fontFamily: "Inter_500Medium", color: colors.primary },
    locationRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
    bookingRight: { alignItems: "flex-end", gap: 4, minWidth: 64 },
    bookingPrice: { fontSize: 16, fontFamily: "Inter_700Bold", color: colors.primary },
    advanceTag: {
      fontSize: 10,
      fontFamily: "Inter_500Medium",
      color: colors.success,
      backgroundColor: "#e8f5e9",
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 5,
    },
    duesTag: {
      fontSize: 10,
      fontFamily: "Inter_500Medium",
      color: "#e65100",
      backgroundColor: "#fff3e0",
      paddingHorizontal: 5,
      paddingVertical: 2,
      borderRadius: 5,
    },
    deleteBtn: { padding: 4, marginTop: 2 },
    bookedOn: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginTop: 8,
      textAlign: "right",
    },
    // Date picker
    pickerOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "flex-end",
    },
    pickerSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingBottom: 40,
    },
    pickerHandle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      alignSelf: "center",
      marginTop: 12,
    },
    pickerHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    pickerTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.foreground },
    pickerCancel: { fontSize: 16, fontFamily: "Inter_400Regular", color: colors.mutedForeground },
    pickerDone: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.primary },
  });
}
