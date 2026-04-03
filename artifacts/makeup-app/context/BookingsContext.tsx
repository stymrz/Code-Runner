import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface Booking {
  id: string;
  name: string;
  service: string;
  price: number;
  notes: string;
  date: string;
}

interface BookingsContextType {
  bookings: Booking[];
  addBooking: (booking: Omit<Booking, "id" | "date">) => Promise<Booking>;
  deleteBooking: (id: string) => Promise<void>;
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

  return (
    <BookingsContext.Provider value={{ bookings, addBooking, deleteBooking, loading }}>
      {children}
    </BookingsContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingsContext);
  if (!ctx) throw new Error("useBookings must be used within BookingsProvider");
  return ctx;
}
