import { cache } from "react";

export class EventDetailNotFoundError extends Error {
  constructor(
    readonly eventType: "class" | "retreat" | "workshop" | "course",
    readonly id: string,
    readonly url: string,
  ) {
    super(`${eventType} detail not found: ${id}`);
    this.name = "EventDetailNotFoundError";
  }
}

export function isEventDetailNotFoundError(error: unknown): error is EventDetailNotFoundError {
  return (
    error instanceof EventDetailNotFoundError ||
    (error as Error)?.name === "EventDetailNotFoundError"
  );
}

function safeErrorDetails(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return { message: String(error) };
}

// Share the result between metadata and the page only for this render.
// A later request must see both removals and newly published events.
export const fetchEventDetail = cache(
  async <T>(eventType: "class" | "retreat" | "workshop" | "course", id: string): Promise<T> => {
    const baseUrl = process.env.NEXT_PUBLIC_API_ENDPOINT;
    if (!baseUrl) {
      throw new Error("NEXT_PUBLIC_API_ENDPOINT is not configured");
    }

    const collection =
      eventType === "class" ? "classes" : eventType === "course" ? "courses" : `${eventType}s`;

    const url = `${baseUrl}/${collection}/${encodeURIComponent(id)}`;
    const startedAt = Date.now();

    try {
      const res = await fetch(url, { cache: "no-store" });
      const durationMs = Date.now() - startedAt;

      if (res.status === 404) {
        throw new EventDetailNotFoundError(eventType, id, url);
      }

      if (!res.ok) {
        const body = await res.text().catch(() => null);
        console.error("[event-detail] backend returned error", {
          eventType,
          id,
          url,
          status: res.status,
          statusText: res.statusText,
          durationMs,
          body,
        });
        throw new Error(`Failed to fetch ${eventType}: ${res.status} ${res.statusText}`);
      }

      const data = await res.json();
      if (eventType !== "class" && data.is_public === false) {
        throw new EventDetailNotFoundError(eventType, id, url);
      }

      return {
        ...(data as object),
        organizer: data.partner ?? data.organizer ?? null,
      } as T;
    } catch (error) {
      if (isEventDetailNotFoundError(error)) {
        throw error;
      }

      console.error("[event-detail] request failed", {
        eventType,
        id,
        url,
        durationMs: Date.now() - startedAt,
        error: safeErrorDetails(error),
      });
      throw error;
    }
  },
);
