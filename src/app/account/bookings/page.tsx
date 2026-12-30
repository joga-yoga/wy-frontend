"use client";

import { ChevronLeft, MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { axiosInstance } from "@/lib/axiosInstance";
import { cn } from "@/lib/utils";

import type { MyBookingItem, MyBookingsResponse, MyInquiryItem } from "../types";
import { BookingCard } from "./BookingCard";
import { BookingLoadError } from "./BookingLoadError";

const EVENT_TYPE_LABELS: Record<string, string> = {
  retreat: "Wyjazd",
  workshop: "Wydarzenie",
  course: "Kurs",
};

function InquiryRow({ inquiry }: { inquiry: MyInquiryItem }) {
  const isAnswered = inquiry.status === "handled";
  const title = inquiry.event_title?.trim();
  const subtitle = title
    ? EVENT_TYPE_LABELS[inquiry.event_type ?? ""]
    : new Date(inquiry.created_at).toLocaleDateString("pl-PL", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Europe/Warsaw",
      });
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-class-sand-500/25 text-class-sand-700">
        <MessageCircle size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-gray-900">{title || "Zapytanie"}</p>
        {subtitle && <p className="truncate text-xs text-gray-500">{subtitle}</p>}
        <p
          className={cn(
            "mt-0.5 text-xs font-semibold",
            isAnswered ? "text-b2b-green-text" : "text-b2b-amber-text",
          )}
        >
          {isAnswered ? "Odpowiedziano" : "Zapytanie wysłane"}
        </p>
      </div>
    </div>
  );
}

export default function MyBookingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [data, setData] = useState<MyBookingsResponse | "failed" | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/account/login?next=${encodeURIComponent("/account/bookings")}`);
    }
  }, [loading, user, router]);

  const load = useCallback(() => {
    setData(null);
    axiosInstance
      .get<MyBookingsResponse>("/users/me/bookings")
      .then((r) => setData(r.data))
      .catch(() => setData("failed"));
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (loading || !user || !data) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b bg-background px-4">
        <button
          // Return to the parent instead of going back to the last booking detail.
          onClick={() => router.replace("/account")}
          aria-label="Wróć"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200"
        >
          <ChevronLeft size={20} />
        </button>
        <h1 className="truncate text-xl font-bold text-gray-900">Rezerwacje</h1>
      </header>

      {data === "failed" ? (
        <BookingLoadError message="Nie udało się wczytać listy." onRetry={load} />
      ) : (
        <BookingList data={data} />
      )}
    </div>
  );
}

function BookingList({ data }: { data: MyBookingsResponse }) {
  const router = useRouter();
  // The same session can be booked, cancelled and booked again.
  const openBooking = (booking: MyBookingItem) =>
    router.push(`/account/bookings/${booking.booking_id}`);

  const upcomingClasses = data.bookings
    .filter(
      (b) =>
        b.event_type === "class" &&
        !b.is_past &&
        (b.status === "booked" || (b.status === "cancelled" && b.cancelled_by_organizer)),
    )
    .sort((a, b) => {
      const aTime = Date.parse(a.start_time ?? "");
      const bTime = Date.parse(b.start_time ?? "");
      if (!Number.isFinite(aTime)) return Number.isFinite(bTime) ? 1 : 0;
      if (!Number.isFinite(bTime)) return -1;
      return aTime - bTime;
    });
  const upcomingTripEvents = data.bookings.filter(
    (b) => b.event_type !== "class" && !b.is_past && b.status !== "cancelled",
  );
  const openInquiries = data.inquiries.filter((i) => !i.is_past);
  const past = data.bookings.filter((b) => b.is_past);

  const isEmpty =
    upcomingClasses.length === 0 &&
    upcomingTripEvents.length === 0 &&
    openInquiries.length === 0 &&
    past.length === 0;

  return (
    <div className="max-w-md mx-auto px-4 py-5 space-y-6">
      {isEmpty && <p className="py-10 text-center text-sm text-gray-400">Brak rezerwacji.</p>}

      {upcomingClasses.length > 0 && (
        <section className="space-y-2">
          <h2 className="px-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Nadchodzące zajęcia
          </h2>
          <div className="space-y-2">
            {upcomingClasses.map((b) => (
              <BookingCard key={b.booking_id} booking={b} onOpen={openBooking} />
            ))}
          </div>
        </section>
      )}

      {upcomingTripEvents.length > 0 && (
        <section className="space-y-2">
          <h2 className="px-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Wyjazdy i wydarzenia
          </h2>
          <div className="space-y-2">
            {upcomingTripEvents.map((b) => (
              <BookingCard key={b.booking_id} booking={b} onOpen={openBooking} />
            ))}
          </div>
        </section>
      )}

      {openInquiries.length > 0 && (
        <section className="space-y-2">
          <h2 className="px-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Zapytania
          </h2>
          <div className="rounded-b2b border bg-white overflow-hidden divide-y">
            {openInquiries.map((i) => (
              <InquiryRow key={i.id} inquiry={i} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="space-y-2">
          <h2 className="px-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            Minione
          </h2>
          <div className="space-y-2">
            {past.map((b) => (
              <BookingCard key={b.booking_id} booking={b} onOpen={openBooking} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
