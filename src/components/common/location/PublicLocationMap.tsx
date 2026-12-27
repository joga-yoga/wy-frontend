"use client";

import "leaflet/dist/leaflet.css";

import { Expand } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import useIsMobile from "@/hooks/useIsMobile";

interface PublicLocationMapProps {
  defer?: boolean;
  latitude: number;
  longitude: number;
  title?: string | null;
}

interface LeafletMapProps {
  dragging: boolean;
  latitude: number;
  longitude: number;
  scrollWheelZoom: boolean;
}

function LeafletMap({ dragging, latitude, longitude, scrollWheelZoom }: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let isMounted = true;

    const initMap = async () => {
      if (!containerRef.current || !isMounted) return;

      const L = await import("leaflet");
      if (!isMounted || !containerRef.current) return;

      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "/leaflet/marker-icon-2x.png",
        iconUrl: "/leaflet/marker-icon.png",
        shadowUrl: "/leaflet/marker-shadow.png",
      });

      map = L.map(containerRef.current, {
        center: [latitude, longitude],
        dragging,
        scrollWheelZoom,
        zoom: 13,
        attributionControl: false,
      });

      L.control.attribution({ prefix: false }).addTo(map);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none">OpenStreetMap</a>',
      }).addTo(map);
      L.marker([latitude, longitude]).addTo(map);

      setTimeout(() => map?.invalidateSize(), 0);
    };

    initMap();

    return () => {
      isMounted = false;
      map?.remove();
      map = null;
    };
  }, [dragging, latitude, longitude, scrollWheelZoom]);

  return (
    <div
      ref={containerRef}
      className="z-0 h-full w-full md:rounded-lg [&_.leaflet-control-attribution]:!rounded-tl-[6px] [&_.leaflet-control-attribution]:!bg-white [&_.leaflet-control-attribution]:!pr-[10px] [&_.leaflet-control-attribution]:!pl-[3px]"
    />
  );
}

export function PublicLocationMap({
  latitude,
  longitude,
  title,
  defer = false,
}: PublicLocationMapProps) {
  const isMobile = useIsMobile();
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [ready, setReady] = useState(false);
  const placeholder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = placeholder.current;
    if (!target) return;
    // A streamed section may arrive after the browser has tried to follow #map.
    const anchor = defer && window.location.hash === "#map" ? target.closest("#map") : null;
    if (anchor) {
      setReady(true);
      const frame = requestAnimationFrame(() => {
        if (window.location.hash === "#map") anchor.scrollIntoView({ behavior: "instant" });
      });
      return () => cancelAnimationFrame(frame);
    }
    if (!defer || typeof IntersectionObserver === "undefined") {
      setReady(true);
      return;
    }

    // The parent reserves the map's full size, including for direct #map navigation.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setReady(true);
        }
      },
      { rootMargin: "480px 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [defer]);

  if (!ready) {
    return (
      <div
        ref={placeholder}
        className="flex h-full items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground"
      >
        Ładowanie mapy…
      </div>
    );
  }

  return (
    <Dialog open={isFullScreen} onOpenChange={setIsFullScreen}>
      <div className="relative h-full w-full">
        <LeafletMap
          dragging={!isMobile}
          latitude={latitude}
          longitude={longitude}
          scrollWheelZoom={false}
        />
        {isMobile && (
          <DialogTrigger
            render={
              <Button
                aria-label="Powiększ mapę"
                className="absolute top-2 right-2 z-10 rounded-full"
                variant="secondary"
                size="icon"
              >
                <Expand className="h-4 w-4" />
              </Button>
            }
          />
        )}
      </div>
      <DialogContent className="h-full w-full max-w-full rounded-none p-0">
        <div className="hidden">
          <DialogTitle>{title ? `Mapa: ${title}` : "Mapa lokalizacji"}</DialogTitle>
        </div>
        {isFullScreen ? (
          <LeafletMap
            dragging={true}
            latitude={latitude}
            longitude={longitude}
            scrollWheelZoom={true}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
