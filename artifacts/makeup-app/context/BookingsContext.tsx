import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface ServiceEntry {
  memberName: string;
  service: string;
  price: number;
}

export interface Booking {
  id: string;
  name: string;
  phone: string;
  services: ServiceEntry[];
  price: number;
  advance: number;
  dues: number;
  location: string;
  eventDate: string;
  notes: string;
  date: string;
  // legacy compat
  service?: string;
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
  clientProfiles: ClientProfile[];
  loading: boolean;
}

const BookingsContext = createContext<BookingsContextType | null>(null);
const STORAGE_KEY = "@makeup_bookings_v2";

function migrateBooking(b: Booking): Booking {
  if (!b.services || b.services.length === 0) {
    return {
      ...b,
      services: [{ memberName: "", service: b.service ?? "", price: b.price ?? 0 }],
    };
  }
  return b;
}

export function BookingsProvider({ children }: { children: React.ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        // Try new key first, then migrate from old key
        let stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!stored) {
          const old = await AsyncStorage.getItem("@makeup_bookings");
          if (old) {
            const parsed: Booking[] = JSON.parse(old);
            const migrated = parsed.map(migrateBooking);
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
            setBookings(migrated);
            return;
          }
        }
        if (stored) setBookings(JSON.parse(stored).map(migrateBooking));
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

  const clientProfiles: ClientProfile[] = React.useMemo(() => {
    const map = new Map<string, ClientProfile>();
    const sorted = [...bookings].sort((a, b) => a.date.localeCompare(b.date));
    for (const b of sorted) {
      const key = b.name.toLowerCase().trim();
      map.set(key, { name: b.name, phone: b.phone || "", notes: b.notes || "" });
    }
    return Array.from(map.values());
  }, [bookings]);

  return (
    <BookingsContext.Provider value={{ bookings, addBooking, deleteBooking, clientProfiles, loading }}>
      {children}
    </BookingsContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingsContext);
  if (!ctx) throw new Error("useBookings must be used within BookingsProvider");
  return ctx;
}
