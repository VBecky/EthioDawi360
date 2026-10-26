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
  MessageSquare,
} from "lucide-react";
import { getDestination, submitDestinationReview } from "../lib/api";

type DestinationReview = {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  user?: {
    name: string;
  };
};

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
  reviews?: DestinationReview[];
  priceFrom?: number | string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  bestTimeToVisit?: string | null;
  recommendedDuration?: string | null;
  entranceFee?: string | number | null;
  openingHours?: string | null;
  difficultyLevel?: string | null;
  duration?: string | null;
  entryFee?: string | number | null;
  difficulty?: string | null;
  amenities?: string[];
  highlights?: string[];
  images?: string[];
  gallery?: string[];
  [key: string]: unknown;
};

const green = "var(--green, #176b4d)";
const line = "var(--line, #e5e9e5)";
const muted = "var(--muted, #68736c)";

function textValue(...values: unknown[]): string {
  for (const value of values) {
    if (
      typeof value === "string" &&
      value.trim().length > 0
    ) {
      return value.trim();
    }

    if (
      typeof value === "number" &&
      Number.isFinite(value)
    ) {
      return String(value);
    }
  }

  return "";
}

function formatMoney(value: unknown): string {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "";
  }

  const amount = Number(value);

  return Number.isFinite(amount)
    ? `${amount.toLocaleString()} ETB`
    : "";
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

      <div
        style={{
          fontSize: 13,
          color: muted,
          marginBottom: 6,
        }}
      >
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

  const [reviewRating, setReviewRating] = useState(0);
  const [reviewBody, setReviewBody] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");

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
          throw new Error(
            "We couldn't find this destination."
          );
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
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDestination();

    return () => {
      active = false;
    };
  }, [slug, retry]);

  async function handleReviewSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setReviewError("");
    setReviewSuccess("");

    if (!destination?.id) {
      setReviewError(
        "Destination information is missing."
      );
      return;
    }

    if (!localStorage.getItem("ethio_token")) {
      setReviewError(
        "Please sign in before submitting a review."
      );
      return;
    }

    if (
      reviewRating < 1 ||
      reviewRating > 5
    ) {
      setReviewError(
        "Please select a rating from 1 to 5 stars."
      );
      return;
    }

    if (reviewBody.trim().length < 5) {
      setReviewError(
        "Your review must contain at least 5 characters."
      );
      return;
    }

    setReviewBusy(true);

    try {
      await submitDestinationReview({
        destinationId: String(destination.id),
        rating: reviewRating,
        body: reviewBody.trim(),
      });

      setReviewBody("");
      setReviewRating(0);

      setReviewSuccess(
        "Your review was submitted successfully."
      );

      setRetry((current) => current + 1);
    } catch (err) {
      setReviewError(
        err instanceof Error
          ? err.message
          : "Unable to submit your review."
      );
    } finally {
      setReviewBusy(false);
    }
  }

  if (loading) {
    return (
      <main className="section">
        <div className="container">
          <div className="empty" role="status">
            <Compass size={30} />
            <h2>Preparing your destination guide</h2>
            <p className="muted">
              Loading place information...
            </p>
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
              {error ||
                "We couldn't find this destination."}
            </p>

            <div
              className="tagrow"
              style={{ justifyContent: "center" }}
            >
              <button
                className="btn primary"
                onClick={() =>
                  setRetry((value) => value + 1)
                }
                type="button"
              >
                <RefreshCw size={16} />
                Try again
              </button>

              <Link
                to="/destinations"
                className="btn secondary"
              >
                <ArrowLeft size={16} />
                All destinations
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const name =
    textValue(destination.name) || "Destination";

  const region = textValue(destination.region);
  const category = textValue(destination.category);
  const description = textValue(destination.description);

  // Use the actual Prisma field names first.
  const bestTime = textValue(
    destination.bestTimeToVisit,
    destination["best_time_to_visit"]
  );

  const duration = textValue(
    destination.recommendedDuration,
    destination.duration,
    destination["visitDuration"],
    destination["visit_duration"]
  );

  const hours = textValue(
    destination.openingHours,
    destination["opening_hours"]
  );

  const difficulty = textValue(
    destination.difficultyLevel,
    destination.difficulty,
    destination["difficulty_level"]
  );

  // Entrance fee is stored as a string, so preserve values
  // such as "Free", "200 ETB", or "Adults: 100 ETB".
  const entryFee = textValue(
    destination.entranceFee,
    destination.entryFee,
    destination["entrance_fee"],
    destination["entry_fee"]
  );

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

  const hasReviews =
    reviews !== null &&
    Number.isFinite(reviews) &&
    reviews > 0 &&
    rating !== null &&
    Number.isFinite(rating);

  const price = formatMoney(destination.priceFrom);

  const latitude = Number(
    destination.lat ?? destination.latitude
  );

  const longitude = Number(
    destination.lng ?? destination.longitude
  );

  const hasCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    (destination.lat != null ||
      destination.latitude != null) &&
    (destination.lng != null ||
      destination.longitude != null);

  const galleryItems = [
    destination.imageUrl,
    ...(Array.isArray(destination.images)
      ? destination.images
      : []),
    ...(Array.isArray(destination.gallery)
      ? destination.gallery
      : []),
  ].filter(
    (value, index, array): value is string =>
      typeof value === "string" &&
      value.trim().length > 0 &&
      array.indexOf(value) === index
  );

  const highlights = Array.isArray(
    destination.highlights
  )
    ? destination.highlights.filter(
        (item): item is string =>
          typeof item === "string" &&
          item.trim().length > 0
      )
    : [];

  const amenities = Array.isArray(
    destination.amenities
  )
    ? destination.amenities.filter(
        (item): item is string =>
          typeof item === "string" &&
          item.trim().length > 0
      )
    : [];

  const directionsUrl = hasCoordinates
    ? `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${name}${region ? `, ${region}` : ""}, Ethiopia`
      )}`;

  return (
    <main
      className="section"
      style={{ paddingTop: 28 }}
    >
      <div
        className="container"
        style={{ maxWidth: 1380 }}
      >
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

          <span
            className="muted"
            style={{ fontSize: 13 }}
          >
            Ethiopia / {region || "Explore"} / {name}
          </span>
        </div>

        {/* Main destination heading */}
        <header style={{ marginBottom: 26 }}>
          <div
            className="tagrow"
            style={{
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            {category && (
              <span className="pill">
                {category}
              </span>
            )}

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
            style={{
              alignItems: "center",
              gap: 14,
            }}
          >
            {hasReviews ? (
              <>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    fontWeight: 750,
                  }}
                >
                  <Star
                    size={17}
                    fill="#d5a43b"
                    color="#d5a43b"
                  />
                  {rating!.toFixed(1)}
                </span>

                <span
                  className="muted"
                  style={{ fontSize: 14 }}
                >
                  {reviews}{" "}
                  {reviews === 1 ? "review" : "reviews"}
                </span>
              </>
            ) : (
              <span
                className="muted"
                style={{ fontSize: 14 }}
              >
                No reviews yet
              </span>
            )}

            {price && (
              <span
                style={{
                  color: green,
                  fontWeight: 750,
                }}
              >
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
                <span>
                  Photos will appear here when available
                </span>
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
                {Math.max(
                  0,
                  galleryItems.indexOf(selectedImage) + 1
                )}{" "}
                of {galleryItems.length} photos
              </span>
            )}
          </div>

          {galleryItems.length > 1 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(2, minmax(0, 1fr))",
                gap: 10,
                minWidth: 0,
              }}
            >
              {galleryItems.slice(0, 4).map(
                (image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() =>
                      setSelectedImage(image)
                    }
                    aria-label={`View destination photo ${
                      index + 1
                    }`}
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
                      background:
                        "var(--line, #edf0ed)",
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
                )
              )}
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
            {/* About */}
            <section style={{ marginBottom: 34 }}>
              <h2 style={{ marginBottom: 12 }}>
                About this destination
              </h2>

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
                <p
                  className="muted"
                  style={{ lineHeight: 1.8 }}
                >
                  A detailed description has not been added
                  yet. More information about this destination
                  can be added as the guide is developed.
                </p>
              )}
            </section>

            {/* Reviews and ratings */}
            <section
              className="card"
              style={{
                padding: 24,
                marginBottom: 34,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 8,
                }}
              >
                <MessageSquare size={22} />
                <h2 style={{ margin: 0 }}>
                  Reviews and ratings
                </h2>
              </div>

              <p className="muted">
                Share your experience to help other travelers
                plan their visit.
              </p>

              <div style={{ margin: "18px 0 24px" }}>
                {destination.reviews?.length ? (
                  destination.reviews.map((review) => (
                    <article
                      key={review.id}
                      style={{
                        padding: "16px 0",
                        borderTop: `1px solid ${line}`,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 12,
                          flexWrap: "wrap",
                        }}
                      >
                        <strong>
                          {review.user?.name || "Traveler"}
                        </strong>

                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Star
                            size={15}
                            fill="#d5a43b"
                            color="#d5a43b"
                          />
                          {review.rating}/5
                        </span>
                      </div>

                      <p
                        style={{
                          margin: "8px 0",
                          lineHeight: 1.7,
                        }}
                      >
                        {review.body}
                      </p>

                      <span
                        className="muted"
                        style={{ fontSize: 12 }}
                      >
                        {new Date(
                          review.createdAt
                        ).toLocaleDateString()}
                      </span>
                    </article>
                  ))
                ) : (
                  <p className="muted">
                    No reviews yet. Be the first traveler to
                    share an experience.
                  </p>
                )}
              </div>

              <div
                style={{
                  borderTop: `1px solid ${line}`,
                  paddingTop: 20,
                }}
              >
                <h3 style={{ marginTop: 0 }}>
                  Write a review
                </h3>

                <form onSubmit={handleReviewSubmit}>
                  <label
                    style={{
                      display: "block",
                      marginBottom: 8,
                    }}
                  >
                    Your rating
                  </label>

                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      marginBottom: 16,
                    }}
                    aria-label="Choose a rating from 1 to 5 stars"
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`${star} star${
                          star === 1 ? "" : "s"
                        }`}
                        aria-pressed={
                          reviewRating === star
                        }
                        onClick={() =>
                          setReviewRating(star)
                        }
                        style={{
                          border: 0,
                          background: "transparent",
                          cursor: "pointer",
                          padding: 4,
                          color:
                            star <= reviewRating
                              ? "#D99A24"
                              : muted,
                        }}
                      >
                        <Star
                          size={28}
                          fill={
                            star <= reviewRating
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>
                    ))}
                  </div>

                  <label
                    htmlFor="destination-review"
                    style={{
                      display: "block",
                      marginBottom: 8,
                    }}
                  >
                    Your experience
                  </label>

                  <textarea
                    id="destination-review"
                    value={reviewBody}
                    onChange={(event) =>
                      setReviewBody(event.target.value)
                    }
                    placeholder="What did you enjoy? What should other travelers know?"
                    minLength={5}
                    maxLength={2000}
                    required
                    rows={5}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      resize: "vertical",
                      padding: 12,
                      borderRadius: 10,
                      border: `1px solid ${line}`,
                      font: "inherit",
                      marginBottom: 12,
                    }}
                  />

                  <div
                    className="muted"
                    style={{
                      fontSize: 12,
                      marginBottom: 14,
                    }}
                  >
                    {reviewBody.length}/2000 characters
                  </div>

                  {reviewError && (
                    <p
                      style={{ color: "var(--danger)" }}
                      role="alert"
                    >
                      {reviewError}
                    </p>
                  )}

                  {reviewSuccess && (
                    <p role="status">
                      {reviewSuccess}
                    </p>
                  )}

                  <button
                    className="btn primary"
                    type="submit"
                    disabled={reviewBusy}
                  >
                    {reviewBusy
                      ? "Submitting…"
                      : "Submit review"}
                  </button>

                  {!localStorage.getItem("ethio_token") && (
                    <p
                      className="muted"
                      style={{ marginBottom: 0 }}
                    >
                      You need to{" "}
                      <Link to="/login">sign in</Link> to
                      submit a review.
                    </p>
                  )}
                </form>
              </div>
            </section>

            {/* Plan your visit */}
            <section style={{ marginBottom: 34 }}>
              <h2 style={{ marginBottom: 8 }}>
                Plan your visit
              </h2>

              <p
                className="muted"
                style={{
                  marginTop: 0,
                  lineHeight: 1.7,
                }}
              >
                Check these details before setting off.
                Information not available yet is clearly
                identified.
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

            {/* Highlights */}
            {highlights.length > 0 && (
              <section style={{ marginBottom: 34 }}>
                <h2 style={{ marginBottom: 16 }}>
                  Things to see and do
                </h2>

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
                        style={{
                          flexShrink: 0,
                          marginTop: 2,
                        }}
                      />

                      <span style={{ lineHeight: 1.6 }}>
                        {highlight}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Amenities */}
            {amenities.length > 0 && (
              <section style={{ marginBottom: 34 }}>
                <h2 style={{ marginBottom: 14 }}>
                  Facilities and amenities
                </h2>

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
              <h2 style={{ marginBottom: 14 }}>
                Location and directions
              </h2>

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
                    <h3 style={{ margin: "0 0 6px" }}>
                      {name}
                    </h3>

                    <p
                      className="muted"
                      style={{
                        margin: 0,
                        lineHeight: 1.7,
                      }}
                    >
                      {region
                        ? `${region}, Ethiopia`
                        : "Ethiopia — exact region not provided"}
                    </p>

                    {hasCoordinates && (
                      <p
                        className="muted"
                        style={{ fontSize: 13 }}
                      >
                        {latitude.toFixed(5)},{" "}
                        {longitude.toFixed(5)}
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
                  <Link
                    to="/map"
                    className="btn secondary"
                  >
                    <Compass size={16} />
                    Explore site map
                  </Link>

                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn primary"
                    style={{ textDecoration: "none" }}
                  >
                    <Navigation size={16} />
                    Get directions
                    <ArrowUpRight size={15} />
                  </a>
                </div>
              </div>
            </section>

            {/* Travel reminder */}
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
              <Info
                size={21}
                color={green}
                style={{ flexShrink: 0 }}
              />

              <div>
                <h3 style={{ margin: "0 0 7px" }}>
                  Before you travel
                </h3>

                <p
                  className="muted"
                  style={{
                    margin: 0,
                    lineHeight: 1.7,
                  }}
                >
                  Confirm current entrance fees, opening
                  times, transport arrangements, and local
                  conditions before your journey. These
                  details may change and should be verified
                  locally.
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
            <span className="pill">
              YOUR NEXT JOURNEY
            </span>

            <h2
              style={{
                margin: "16px 0 10px",
                fontSize: 24,
              }}
            >
              Explore {name}
            </h2>

            <p
              className="muted"
              style={{ lineHeight: 1.75 }}
            >
              Use this guide to review the destination and
              start planning your visit.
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
              <h3
                style={{
                  fontSize: 15,
                  margin: "0 0 14px",
                }}
              >
                Destination summary
              </h3>

              {[
                ["Location", region || "Not provided"],
                [
                  "Experience",
                  category || "Not categorized",
                ],
                [
                  "Rating",
                  hasReviews
                    ? `${rating!.toFixed(1)} / 5`
                    : "No reviews yet",
                ],
                [
                  "Entrance fee",
                  entryFee || "Not provided",
                ],
                [
                  "Difficulty level",
                  difficulty || "Not provided",
                ],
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