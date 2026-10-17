
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock3,
  Compass,
  MapPin,
  Navigation,
  RefreshCw,
  Star,
  Wallet,
  Mountain,
  Info,
  Route,
} from "lucide-react";
import { getDestination } from "../lib/api";

type DestinationData = {
  id?: string | number;
  slug?: string;
  name?: string;
  region?: string;
  category?: string;
  description?: string;
  imageUrl?: string;
  rating?: number | string | null;
  reviewCount?: number | string | null;
  priceFrom?: number | string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  bestTimeToVisit?: string;
  duration?: string;
  entryFee?: number | string | null;
  openingHours?: string;
  difficulty?: string;
  amenities?: string[];
  highlights?: string[];
  images?: string[];
  gallery?: string[];
  [key: string]: unknown;
};

const green = "var(--green, #176b4d)";
const line = "var(--line, #e5e9e5)";
const muted = "var(--muted, #68736c)";

function textValue(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "";
  }
  return String(value);
}

function formatMoney(value: unknown) {
  if (value === null || value === undefined || value === "") return "";
  const amount = Number(value);
  return Number.isFinite(amount) ? `${amount.toLocaleString()} ETB` : "";
}

function InfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        padding: 18,
        border: `1px solid ${line}`,
        borderRadius: 16,
        background: "var(--surface, #fff)",
        minWidth: 0,
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          display: "grid",
          placeItems: "center",
          background: "var(--soft-green, #edf5ef)",
          color: green,
          marginBottom: 12,
        }}
      >
        {icon}
      </div>
      <div style={{ fontSize: 13, color: muted, marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontWeight: 750, lineHeight: 1.5 }}>
        {value || "Not provided yet"}
      </div>
    </div>
  );
}

export default function DestinationDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [destination, setDestination] =
    useState<DestinationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [selectedImage, setSelectedImage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDestination() {
      if (!slug) {
        setError("The destination address is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setDestination(null);

      try {
        const result = await getDestination(slug);
        const response = result as {
          destination?: DestinationData;
          data?: DestinationData;
        } & DestinationData;

        const item =
          response?.destination ??
          response?.data ??
          response;

        if (!item || !item.name) {
          throw new Error("We couldn't find this destination.");
        }

        if (active) {
          setDestination(item);
          setSelectedImage(item.imageUrl || "");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "We couldn't load this destination."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDestination();

    return () => {
      active = false;
    };
  }, [slug, retry]);

  if (loading) {
    return (
      <main className="section">
        <div className="container">
          <div className="empty" role="status">
            <Compass size={30} />
            <h2>Preparing your destination guide</h2>
            <p className="muted">Loading place information...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error || !destination) {
    return (
      <main className="section">
        <div className="container">
          <div className="empty" role="alert">
            <Compass size={32} />
            <h2>Destination unavailable</h2>
            <p className="muted">
              {error || "We couldn't find this destination."}
            </p>
            <div
              className="tagrow"
              style={{ justifyContent: "center" }}
            >
              <button
                className="btn primary"
                onClick={() => setRetry((value) => value + 1)}
                type="button"
              >
                <RefreshCw size={16} />
                Try again
              </button>
              <Link to="/destinations" className="btn secondary">
                <ArrowLeft size={16} />
                All destinations
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const name = textValue(destination.name) || "Destination";
  const region = textValue(destination.region);
  const category = textValue(destination.category);
  const description = textValue(destination.description);
  const bestTime = textValue(
    destination.bestTimeToVisit,
    destination["best_time_to_visit"]
  );
  const duration = textValue(
    destination.duration,
    destination["recommendedDuration"],
    destination["visitDuration"]
  );
  const hours = textValue(
    destination.openingHours,
    destination["opening_hours"]
  );
  const difficulty = textValue(destination.difficulty);

  const rating =
    destination.rating !== null &&
    destination.rating !== undefined &&
    destination.rating !== ""
      ? Number(destination.rating)
      : null;

  const reviews =
    destination.reviewCount !== null &&
    destination.reviewCount !== undefined &&
    destination.reviewCount !== ""
      ? Number(destination.reviewCount)
      : null;

  const price = formatMoney(destination.priceFrom);
  const entryFee = formatMoney(destination.entryFee);

  const latitude = Number(destination.lat ?? destination.latitude);
  const longitude = Number(destination.lng ?? destination.longitude);
  const hasCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    (destination.lat != null || destination.latitude != null) &&
    (destination.lng != null || destination.longitude != null);

  const galleryItems = [
    destination.imageUrl,
    ...(Array.isArray(destination.images) ? destination.images : []),
    ...(Array.isArray(destination.gallery) ? destination.gallery : []),
  ].filter(
    (value, index, array): value is string =>
      typeof value === "string" &&
      value.trim().length > 0 &&
      array.indexOf(value) === index
  );

  const highlights = Array.isArray(destination.highlights)
    ? destination.highlights.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0
      )
    : [];

  const amenities = Array.isArray(destination.amenities)
    ? destination.amenities.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0
      )
    : [];

  const directionsUrl = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${name}${region ? `, ${region}` : ""}, Ethiopia`
      )}`;

  return (
    <main className="section" style={{ paddingTop: 28 }}>
      <div className="container" style={{ maxWidth: 1380 }}>
        {/* Breadcrumb and navigation */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
            marginBottom: 24,
          }}
        >
          <Link
            to="/destinations"
            className="btn secondary"
            style={{ textDecoration: "none" }}
          >
            <ArrowLeft size={16} />
            All destinations
          </Link>

          <span className="muted" style={{ fontSize: 13 }}>
            Ethiopia / {region || "Explore"} / {name}
          </span>
        </div>

        {/* Main destination heading */}
        <header style={{ marginBottom: 26 }}>
          <div
            className="tagrow"
            style={{ alignItems: "center", marginBottom: 12 }}
          >
            {category && <span className="pill">{category}</span>}
            {region && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  color: muted,
                  fontSize: 14,
                }}
              >
                <MapPin size={15} />
                {region}, Ethiopia
              </span>
            )}
          </div>

          <h1
            style={{
              fontSize: "clamp(2rem, 5vw, 3.6rem)",
              lineHeight: 1.1,
              letterSpacing: "-0.035em",
              margin: "0 0 12px",
            }}
          >
            {name}
          </h1>

          <div
            className="tagrow"
            style={{ alignItems: "center", gap: 14 }}
          >
            {rating !== null && Number.isFinite(rating) && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontWeight: 750,
                }}
              >
                <Star size={17} fill="#d5a43b" color="#d5a43b" />
                {rating.toFixed(1)}
              </span>
            )}

            {reviews !== null &&
              Number.isFinite(reviews) &&
              reviews >= 0 && (
                <span className="muted" style={{ fontSize: 14 }}>
                  {reviews} {reviews === 1 ? "review" : "reviews"}
                </span>
              )}

            {price && (
              <span style={{ color: green, fontWeight: 750 }}>
                From {price}
              </span>
            )}
          </div>
        </header>

        {/* Image gallery */}
        <section
          aria-label="Destination photos"
          style={{
            display: "grid",
            gridTemplateColumns:
              galleryItems.length > 1
                ? "minmax(0, 1.7fr) minmax(230px, 1fr)"
                : "minmax(0, 1fr)",
            gap: 12,
            marginBottom: 34,
          }}
        >
          <div
            style={{
              minWidth: 0,
              minHeight: 300,
              height: "clamp(300px, 43vw, 510px)",
              overflow: "hidden",
              borderRadius: 22,
              background: "var(--line, #edf0ed)",
              position: "relative",
            }}
          >
            {selectedImage ? (
              <img
                src={selectedImage}
                alt={`${name} in Ethiopia`}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            ) : (
              <div
                style={{
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexDirection: "column",
                  gap: 12,
                  color: muted,
                }}
              >
                <Camera size={42} />
                <span>Photos will appear here when available</span>
              </div>
            )}

            {galleryItems.length > 1 && (
              <span
                style={{
                  position: "absolute",
                  left: 16,
                  bottom: 16,
                  padding: "8px 12px",
                  borderRadius: 99,
                  color: "#fff",
                  background: "rgba(0,0,0,.62)",
                  fontSize: 13,
                }}
              >
                {galleryItems.indexOf(selectedImage) + 1} of{" "}
                {galleryItems.length} photos
              </span>
            )}
          </div>

          {galleryItems.length > 1 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: 10,
                minWidth: 0,
              }}
            >
              {galleryItems.slice(0, 4).map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setSelectedImage(image)}
                  aria-label={`View destination photo ${index + 1}`}
                  style={{
                    minWidth: 0,
                    minHeight: 100,
                    overflow: "hidden",
                    borderRadius: 14,
                    padding: 0,
                    cursor: "pointer",
                    border:
                      selectedImage === image
                        ? `3px solid ${green}`
                        : `1px solid ${line}`,
                    background: "var(--line, #edf0ed)",
                  }}
                >
                  <img
                    src={image}
                    alt={`${name} photo ${index + 1}`}
                    loading="lazy"
                    style={{
                      width: "100%",
                      height: "100%",
                      minHeight: 100,
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Main content and trip planner */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: 30,
            alignItems: "start",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <section style={{ marginBottom: 34 }}>
              <h2 style={{ marginBottom: 12 }}>About this destination</h2>
              {description ? (
                <p
                  style={{
                    color: "var(--text, #35443b)",
                    fontSize: 16,
                    lineHeight: 1.9,
                    whiteSpace: "pre-line",
                    margin: 0,
                  }}
                >
                  {description}
                </p>
              ) : (
                <p className="muted" style={{ lineHeight: 1.8 }}>
                  A detailed description has not been added yet.
                  More information about this destination can be added
                  as the guide is developed.
                </p>
              )}
            </section>

            <section style={{ marginBottom: 34 }}>
              <h2 style={{ marginBottom: 8 }}>Plan your visit</h2>
              <p className="muted" style={{ marginTop: 0, lineHeight: 1.7 }}>
                Check these details before setting off. Information not
                available yet is clearly identified.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
                  gap: 12,
                  marginTop: 18,
                }}
              >
                <InfoCard
                  icon={<CalendarDays size={20} />}
                  label="Best time to visit"
                  value={bestTime}
                />
                <InfoCard
                  icon={<Clock3 size={20} />}
                  label="Recommended duration"
                  value={duration}
                />
                <InfoCard
                  icon={<Wallet size={20} />}
                  label="Entrance fee"
                  value={entryFee}
                />
                <InfoCard
                  icon={<Clock3 size={20} />}
                  label="Opening hours"
                  value={hours}
                />
                <InfoCard
                  icon={<Mountain size={20} />}
                  label="Difficulty level"
                  value={difficulty}
                />
                <InfoCard
                  icon={<Wallet size={20} />}
                  label="Estimated starting price"
                  value={price}
                />
              </div>
            </section>

            {highlights.length > 0 && (
              <section style={{ marginBottom: 34 }}>
                <h2 style={{ marginBottom: 16 }}>Things to see and do</h2>
                <div style={{ display: "grid", gap: 12 }}>
                  {highlights.map((highlight, index) => (
                    <div
                      key={`${highlight}-${index}`}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 12,
                        padding: 16,
                        border: `1px solid ${line}`,
                        borderRadius: 14,
                      }}
                    >
                      <CheckCircle2
                        size={20}
                        color={green}
                        style={{ flexShrink: 0, marginTop: 2 }}
                      />
                      <span style={{ lineHeight: 1.6 }}>{highlight}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {amenities.length > 0 && (
              <section style={{ marginBottom: 34 }}>
                <h2 style={{ marginBottom: 14 }}>Facilities and amenities</h2>
                <div className="tagrow">
                  {amenities.map((amenity) => (
                    <span className="pill" key={amenity}>
                      {amenity}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Location and directions */}
            <section style={{ marginBottom: 34 }}>
              <h2 style={{ marginBottom: 14 }}>Location and directions</h2>
              <div
                style={{
                  border: `1px solid ${line}`,
                  borderRadius: 18,
                  overflow: "hidden",
                  background: "var(--surface, #fff)",
                }}
              >
                <div
                  style={{
                    padding: 22,
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      flexShrink: 0,
                      borderRadius: 13,
                      display: "grid",
                      placeItems: "center",
                      color: green,
                      background: "var(--soft-green, #edf5ef)",
                    }}
                  >
                    <MapPin size={22} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{ margin: "0 0 6px" }}>{name}</h3>
                    <p className="muted" style={{ margin: 0, lineHeight: 1.7 }}>
                      {region
                        ? `${region}, Ethiopia`
                        : "Ethiopia — exact region not provided"}
                    </p>
                    {hasCoordinates && (
                      <p className="muted" style={{ fontSize: 13 }}>
                        {latitude.toFixed(5)}, {longitude.toFixed(5)}
                      </p>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    borderTop: `1px solid ${line}`,
                    padding: 16,
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  <Link to="/map" className="btn secondary">
                    <Compass size={16} />
                    Explore site map
                  </Link>
                  
<Link
  to={`/map?destination=${encodeURIComponent(
    destination.slug || slug || name
  )}&directions=1`}
  className="btn primary"
>
  <Navigation size={16} />
  Get directions
  <ArrowUpRight size={15} />
</Link>

                </div>
              </div>
            </section>

            <section
              style={{
                border: `1px solid ${line}`,
                background: "var(--surface, #fff)",
                borderRadius: 18,
                padding: 20,
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
              }}
            >
              <Info size={21} color={green} style={{ flexShrink: 0 }} />
              <div>
                <h3 style={{ margin: "0 0 7px" }}>
                  Before you travel
                </h3>
                <p className="muted" style={{ margin: 0, lineHeight: 1.7 }}>
                  Confirm current entrance fees, opening times, transport
                  arrangements, and local conditions before your journey.
                  These details may change and should be verified locally.
                </p>
              </div>
            </section>
          </div>

          {/* Trip actions sidebar */}
          <aside
            style={{
              border: `1px solid ${line}`,
              borderRadius: 20,
              padding: 24,
              background: "var(--surface, #fff)",
              boxShadow: "0 10px 35px rgba(20,50,30,.06)",
              minWidth: 0,
            }}
          >
            <span className="pill">YOUR NEXT JOURNEY</span>
            <h2 style={{ margin: "16px 0 10px", fontSize: 24 }}>
              Explore {name}
            </h2>
            <p className="muted" style={{ lineHeight: 1.75 }}>
              Use this guide to review the destination and start planning
              your visit.
            </p>

            {destination.id != null && (
              <Link
                to={`/book/${destination.id}`}
                className="btn primary"
                style={{
                  width: "100%",
                  justifyContent: "center",
                  marginTop: 12,
                  textDecoration: "none",
                  boxSizing: "border-box",
                }}
              >
                Plan a visit
                <ArrowUpRight size={16} />
              </Link>
            )}

            <Link
              to="/trips"
              className="btn secondary"
              style={{
                width: "100%",
                justifyContent: "center",
                marginTop: 10,
                textDecoration: "none",
                boxSizing: "border-box",
              }}
            >
              <Route size={16} />
              My trips
            </Link>

            <div
              style={{
                borderTop: `1px solid ${line}`,
                marginTop: 22,
                paddingTop: 20,
              }}
            >
              <h3 style={{ fontSize: 15, margin: "0 0 14px" }}>
                Destination summary
              </h3>

              {[
                ["Location", region || "Not provided"],
                ["Experience", category || "Not categorized"],
                ["Rating", rating !== null && Number.isFinite(rating)
                  ? `${rating.toFixed(1)} / 5`
                  : "Not rated"],
                ["Entrance fee", entryFee || "Not provided"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 14,
                    padding: "11px 0",
                    borderBottom: `1px solid ${line}`,
                    fontSize: 14,
                  }}
                >
                  <span className="muted">{label}</span>
                  <span
                    style={{
                      fontWeight: 650,
                      textAlign: "right",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <Link
              to="/destinations"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                color: green,
                fontWeight: 700,
                textDecoration: "none",
                marginTop: 20,
              }}
            >
              Discover more places
              <ArrowUpRight size={16} />
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
