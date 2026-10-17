
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  LocateFixed,
  Navigation,
  Search,
  MapPin,
  Route as RouteIcon,
  X,
  Compass,
  ArrowUpRight,
  SlidersHorizontal,
  Clock3,
  ListFilter,
} from "lucide-react";
import { getDestinations } from "../lib/api";

declare global {
  interface Window {
    L: any;
  }
}

const leafletCss =
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const leafletJs =
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

type Destination = {
  id?: string | number;
  slug: string;
  name: string;
  region?: string;
  category?: string;
  lat: number;
  lng: number;
  rating?: number;
  description?: string;
  image?: string;
  imageUrl?: string;
};

export default function MapPage() {
  const [searchParams] = useSearchParams();

  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null);

  // Prevent automatic directions from running repeatedly.
  const autoLocationRequestedRef = useRef(false);
  const autoRouteRequestedRef = useRef(false);

  const [ready, setReady] = useState(!!window.L);
  const [places, setPlaces] = useState<Destination[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<Destination | null>(null);
  const [loc, setLoc] = useState<[number, number] | null>(null);
  const [route, setRoute] = useState<any>(null);
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  const [placesError, setPlacesError] = useState("");

  // Load Leaflet.
  useEffect(() => {
    if (window.L) {
      setReady(true);
      return;
    }

    const existingLink = document.querySelector(
      'link[data-ethiodawi-leaflet="true"]'
    ) as HTMLLinkElement | null;

    const link = existingLink ?? document.createElement("link");
    link.rel = "stylesheet";
    link.href = leafletCss;
    link.dataset.ethiodawiLeaflet = "true";

    if (!existingLink) {
      document.head.appendChild(link);
    }

    const script = document.createElement("script");
    script.src = leafletJs;
    script.async = true;
    script.onload = () => setReady(true);
    script.onerror = () => {
      setPlacesError(
        "The map library could not load. Check your internet connection and refresh the page."
      );
    };

    document.body.appendChild(script);

    return () => {
      script.remove();
    };
  }, []);

  // Load destinations from the existing backend API.
  useEffect(() => {
    let cancelled = false;

    setLoadingPlaces(true);
    setPlacesError("");

    getDestinations()
      .then((data: Destination[]) => {
        if (cancelled) return;

        const validPlaces = Array.isArray(data) ? data : [];
        setPlaces(validPlaces);

        const slug = searchParams.get("destination");
        if (slug) {
          const found = validPlaces.find((place) => place.slug === slug);
          if (found) setSelected(found);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPlacesError(
            "We couldn't load destinations. Please try refreshing the page."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPlaces(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const categories = useMemo(() => {
    const values = places
      .map((place) => place.category?.trim())
      .filter((value): value is string => Boolean(value));

    return ["All", ...Array.from(new Set(values)).sort()];
  }, [places]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return places.filter((place) => {
      const searchable = [
        place.name,
        place.region,
        place.category,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !term || searchable.includes(term);
      const matchesCategory =
        category === "All" || place.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [places, query, category]);

  // Create the interactive map.
  useEffect(() => {
    if (!ready || !mapElementRef.current || mapRef.current) return;

    const L = window.L;
    const map = L.map(mapElementRef.current, {
      zoomControl: false,
      scrollWheelZoom: true,
    }).setView([9.145, 40.489], 6);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);

    mapRef.current = map;
    markersRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
      userMarkerRef.current = null;
      routeLayerRef.current = null;
    };
  }, [ready]);

  // Render markers whenever search or category filters change.
  useEffect(() => {
    if (!ready || !mapRef.current || !markersRef.current) return;

    const L = window.L;
    markersRef.current.clearLayers();

    filtered.forEach((place) => {
      const lat = Number(place.lat);
      const lng = Number(place.lng);

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return;

      const marker = L.marker([lat, lng]).addTo(markersRef.current);

      marker.bindTooltip(place.name, {
        direction: "top",
        offset: [0, -12],
      });

      marker.on("click", () => setSelected(place));
    });
  }, [filtered, ready]);

  // Focus the map on a selected destination.
  useEffect(() => {
    if (!selected || !mapRef.current) return;

    const lat = Number(selected.lat);
    const lng = Number(selected.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    mapRef.current.flyTo([lat, lng], 11, { duration: 0.8 });
  }, [selected]);

  const locate = () => {
    if (!navigator.geolocation) {
      setLocError("Your browser doesn't support location services.");
      return;
    }

    setLocating(true);
    setLocError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: [number, number] = [
          position.coords.latitude,
          position.coords.longitude,
        ];

        setLoc(coords);
        setLocating(false);

        const L = window.L;
        const map = mapRef.current;

        if (!L || !map) return;

        if (userMarkerRef.current) {
          userMarkerRef.current.remove();
        }

        userMarkerRef.current = L.circleMarker(coords, {
          radius: 9,
          color: "#ffffff",
          weight: 3,
          fillColor: "#0b6048",
          fillOpacity: 1,
        })
          .addTo(map)
          .bindTooltip("Your current location");

        map.flyTo(coords, 12, { duration: 0.8 });
      },
      (error) => {
        setLocating(false);

        if (error.code === error.PERMISSION_DENIED) {
          setLocError(
            "Location permission was denied. You can still explore destinations manually."
          );
        } else {
          setLocError(
            "We couldn't determine your location. Check your device settings and try again."
          );
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  const directions = async () => {
    if (!selected) return;

    if (!loc) {
      locate();
      return;
    }

    const destinationLat = Number(selected.lat);
    const destinationLng = Number(selected.lng);

    if (!Number.isFinite(destinationLat) || !Number.isFinite(destinationLng)) {
      setRoute({ error: true });
      return;
    }

    setLoadingRoute(true);
    setLocError("");
    setRoute(null);

    try {
      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${loc[1]},${loc[0]};${destinationLng},${destinationLat}` +
        "?overview=full&geometries=geojson";

      const response = await fetch(url);
      if (!response.ok) throw new Error("Routing service unavailable");

      const data = await response.json();
      const result = data.routes?.[0];

      if (!result) throw new Error("No route found");

      setRoute(result);

      const L = window.L;
      if (routeLayerRef.current) routeLayerRef.current.remove();

      routeLayerRef.current = L.geoJSON(result.geometry, {
        style: { color: "#0b6048", weight: 6, opacity: 0.85 },
      }).addTo(mapRef.current);

      mapRef.current.fitBounds(routeLayerRef.current.getBounds(), {
        padding: [45, 45],
      });
    } catch {
      setRoute({ error: true });
    } finally {
      setLoadingRoute(false);
    }
  };
    // Automatically start navigation when opened from a destination page.
  useEffect(() => {
    const shouldStartDirections =
      searchParams.get("directions") === "1";

    if (
      !shouldStartDirections ||
      !selected ||
      !ready ||
      !mapRef.current
    ) {
      return;
    }

    // First, request the user's current location.
    if (!loc) {
      if (!locating && !autoLocationRequestedRef.current) {
        autoLocationRequestedRef.current = true;
        locate();
      }

      return;
    }

    // Once the location is available, calculate the route.
    if (!autoRouteRequestedRef.current) {
      autoRouteRequestedRef.current = true;
      void directions();
    }
  }, [searchParams, selected, ready, loc, locating]);

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
  };

  const closeDestination = () => {
    setSelected(null);
    setRoute(null);

    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }
  };

  const formatRating = (rating?: number) => {
    const value = Number(rating);
    return Number.isFinite(value) && value > 0
      ? value.toFixed(1)
      : null;
  };

  return (
    <main className="map-page">
      <div className="container">
        <header className="map-page-header">
          <div className="map-intro">
            <span className="pill">
              <Compass size={15} />
              YOUR ETHIOPIA ADVENTURE
            </span>

            <h1>Explore Ethiopia on the map</h1>

            <p>
              Discover remarkable places, find destinations by name or region,
              and plan how to get there.
            </p>
          </div>

          <button
            className="btn primary map-location-button"
            onClick={locate}
            disabled={locating}
          >
            <LocateFixed size={18} />
            {locating ? "Finding you..." : "Find my location"}
          </button>
        </header>

        <div className="map-stats">
          <div className="map-stat">
            <MapPin size={19} />
            <div>
              <strong>{filtered.length}</strong>
              <span>
                {filtered.length === 1 ? "Destination found" : "Destinations found"}
              </span>
            </div>
          </div>

          <div className="map-stat">
            <Search size={19} />
            <div>
              <strong>{category === "All" ? "All categories" : category}</strong>
              <span>Explore at your own pace</span>
            </div>
          </div>

          <div className="map-stat map-stat-hint">
            <Navigation size={19} />
            <div>
              <strong>Choose a place</strong>
              <span>Select a destination to see more</span>
            </div>
          </div>
        </div>

        {placesError && (
          <div className="map-message map-error" role="alert">
            {placesError}
          </div>
        )}

        {locError && (
          <div className="map-message" role="status">
            <span>{locError}</span>
            <button
              className="map-message-close"
              onClick={() => setLocError("")}
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="map-workspace">
          <aside className="destination-panel">
            <div className="destination-panel-heading">
              <div>
                <h2>Find a destination</h2>
                <p>Search and select a place to explore.</p>
              </div>
              <ListFilter size={21} />
            </div>

            <label className="map-panel-search">
              <Search size={18} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Place, region, category..."
                aria-label="Search destinations"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </label>

            <label className="map-category-label" htmlFor="map-category">
              <SlidersHorizontal size={15} />
              Filter by category
            </label>

            <select
              id="map-category"
              className="map-category-select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item === "All" ? "All categories" : item}
                </option>
              ))}
            </select>

            <div className="destination-list-heading">
              <span>Destinations</span>
              <span>{filtered.length}</span>
            </div>

            <div className="destination-list">
              {loadingPlaces ? (
                <div className="map-list-empty">
                  <div className="map-loading-dot" />
                  <p>Loading destinations...</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="map-list-empty">
                  <Search size={27} />
                  <strong>No destinations found</strong>
                  <p>Try another name or change your category filter.</p>
                  <button
                    className="btn secondary"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                filtered.map((place, index) => (
                  <button
                    type="button"
                    key={place.id ?? place.slug ?? `${place.name}-${index}`}
                    className={`destination-list-item ${
                      selected?.slug === place.slug ? "selected" : ""
                    }`}
                    onClick={() => setSelected(place)}
                  >
                    <span className="destination-list-icon">
                      <MapPin size={19} />
                    </span>

                    <span className="destination-list-copy">
                      <strong>{place.name}</strong>
                      <span>{place.region || "Ethiopia"}</span>
                      <span className="destination-category">
                        {place.category || "Destination"}
                      </span>
                    </span>

                    <ArrowUpRight size={17} className="destination-list-arrow" />
                  </button>
                ))
              )}
            </div>

            <div className="map-panel-footer">
              <span>Explore at your own pace</span>
              <button onClick={clearFilters} type="button">
                Reset
              </button>
            </div>
          </aside>

          <section className="map-content" aria-label="Destination map">
            <div className="map-content-heading">
              <div>
                <h2>Explore the map</h2>
                <p>
                  Select a marker or a destination from the list to get started.
                </p>
              </div>
              <span className="map-live-indicator">
                <span />
                Interactive map
              </span>
            </div>

            <div className="map-shell">
              <div className="map-toolbar">
                <div className="map-toolbar-search">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search places on the map..."
                    aria-label="Search places on the map"
                  />
                  {query && (
                    <button
                      onClick={() => setQuery("")}
                      aria-label="Clear map search"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="btn outline map-toolbar-location"
                  onClick={locate}
                  disabled={locating}
                  title="Center map on your location"
                >
                  <LocateFixed size={17} />
                  <span>{locating ? "Locating..." : "My location"}</span>
                </button>
              </div>

              <div
                ref={mapElementRef}
                className="real-map"
                aria-label="Interactive map of Ethiopia showing destinations"
              />

              {!ready && (
                <div className="map-loading-overlay">
                  <div className="map-loading-dot" />
                  <strong>Preparing your map...</strong>
                  <span>Please wait a moment.</span>
                </div>
              )}

              <div className="map-help-chip">
                <MapPin size={15} />
                Click a marker to explore
              </div>

              {selected && (
                <aside className="map-card" aria-label="Selected destination">
                  <button
                    className="icon-btn close"
                    onClick={closeDestination}
                    aria-label="Close destination details"
                  >
                    <X size={17} />
                  </button>

                  <span className="pill">
                    {selected.category || "Destination"}
                  </span>

                  <h3>{selected.name}</h3>

                  <p className="map-card-location">
                    <MapPin size={15} />
                    {selected.region || "Ethiopia"}
                    {formatRating(selected.rating) && (
                      <span className="map-card-rating">
                        ★ {formatRating(selected.rating)}
                      </span>
                    )}
                  </p>

                  {selected.description && (
                    <p className="map-card-description">
                      {selected.description}
                    </p>
                  )}

                  <div className="map-actions">
                    <Link
                      className="btn secondary"
                      to={`/destinations/${selected.slug}`}
                    >
                      View details
                    </Link>

                    <button
                      className="btn primary"
                      onClick={directions}
                      disabled={loadingRoute || locating}
                    >
                      <Navigation size={16} />
                      {loadingRoute
                        ? "Finding route..."
                        : !loc
                          ? "Find my location"
                          : "Get directions"}
                    </button>
                  </div>

                  {!loc && !route && (
                    <p className="map-route-hint">
                      Allow location access to calculate a driving route from
                      your current position.
                    </p>
                  )}

                  {route && !route.error && (
                    <div className="route-summary">
                      <RouteIcon size={17} />
                      <strong>
                        {(route.distance / 1000).toFixed(1)} km
                      </strong>
                      <span>
                        <Clock3 size={14} />
                        {Math.round(route.duration / 60)} min driving
                      </span>
                    </div>
                  )}

                  {route?.error && (
                    <div className="map-route-error" role="alert">
                      A driving route couldn't be found. Try again or choose
                      another destination.
                    </div>
                  )}
                </aside>
              )}

              <div className="map-legend">
                <span className="map-legend-dot" />
                <strong>{filtered.length}</strong>
                <span>
                  {filtered.length === 1 ? "place" : "places"} matching your search
                </span>
              </div>
            </div>

            <div className="map-instructions">
              <div>
                <span className="map-instruction-icon">
                  <Search size={18} />
                </span>
                <p>
                  <strong>Search</strong>
                  <span>Find places by name, region or category.</span>
                </p>
              </div>

              <div>
                <span className="map-instruction-icon">
                  <MapPin size={18} />
                </span>
                <p>
                  <strong>Select</strong>
                  <span>Choose a marker or item from the destination list.</span>
                </p>
              </div>

              <div>
                <span className="map-instruction-icon">
                  <Navigation size={18} />
                </span>
                <p>
                  <strong>Navigate</strong>
                  <span>View destination details and request a driving route.</span>
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
