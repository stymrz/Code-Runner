import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface Booking {
  id: string;
  name: string;
  phone: string;
  service: string;
  price: number;
  advance: number;
  dues: number;
  location: string;
  eventDate: string;
  notes: string;
  date: string;
}

export interface ClientProfile {
  name: string;
  phone: string;
  notes: string;
}

interface BookingsContextType {
  bookings: Booking[];
  addBooking: (booking: Omit<Booking, "id" | "date">) => Promise<Booking>;
  deleteBooking: (id: string) => Promise<void>;
  getClientByName: (name: string) => ClientProfile | null;
  getClientByPhone: (phone: string) => ClientProfile | null;
  clientProfiles: ClientProfile[];
  loading: boolean;
}

const BookingsContext = createContext<BookingsContextType | null>(null);

const STORAGE_KEY = "@makeup_bookings";

export function BookingsProvider({ children }: { children: React.ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setBookings(JSON.parse(stored));
      } catch (e) {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = useCallback(async (data: Booking[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, []);

  const addBooking = useCallback(
    async (booking: Omit<Booking, "id" | "date">) => {
      const newBooking: Booking = {
        ...booking,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        date: new Date().toISOString(),
      };
      const updated = [newBooking, ...bookings];
      setBookings(updated);
      await persist(updated);
      return newBooking;
    },
    [bookings, persist]
  );

  const deleteBooking = useCallback(
    async (id: string) => {
      const updated = bookings.filter((b) => b.id !== id);
      setBookings(updated);
      await persist(updated);
    },
    [bookings, persist]
  );

  // Build unique client profiles from booking history (most recent data wins)
  const clientProfiles: ClientProfile[] = React.useMemo(() => {
    const map = new Map<string, ClientProfile>();
    const sorted = [...bookings].sort((a, b) => a.date.localeCompare(b.date));
    for (const b of sorted) {
      const key = b.name.toLowerCase().trim();
      map.set(key, { name: b.name, phone: b.phone || "", notes: b.notes || "" });
    }
    return Array.from(map.values());
  }, [bookings]);

  const getClientByName = useCallback(
    (name: string): ClientProfile | null => {
      const key = name.toLowerCase().trim();
      return clientProfiles.find((c) => c.name.toLowerCase().trim() === key) ?? null;
    },
    [clientProfiles]
  );

  const getClientByPhone = useCallback(
    (phone: string): ClientProfile | null => {
      const cleaned = phone.replace(/\D/g, "");
      if (cleaned.length < 4) return null;
      return (
        clientProfiles.find((c) => c.phone.replace(/\D/g, "").includes(cleaned)) ?? null
      );
    },
    [clientProfiles]
  );

  return (
    <BookingsContext.Provider
      value={{ bookings, addBooking, deleteBooking, getClientByName, getClientByPhone, clientProfiles, loading }}
    >
      {children}
    </BookingsContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingsContext);
  if (!ctx) throw new Error("useBookings must be used within BookingsProvider");
  return ctx;
}
