import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  Compass,
  Search,
  Star,
  ChevronRight,
  Navigation,
} from "lucide-react";
import { getDestinations, resolveImageUrl } from "../lib/api";

type Destination = {
  id?: string | number;
  slug: string;
  name: string;
  region?: string;
  category?: string;
  description?: string;
  imageUrl?: string;
  image?: string;
  rating?: number;
  reviewCount?: number;
};

const places = [
  {
    name: "Lalibela",
    region: "Amhara",
    slug: "lalibela",
    image: "/uploads/destinations/Lalibela.png",
  },
  {
    name: "Simien Mountains",
    region: "Amhara",
    slug: "simien-mountains",
    image: "/uploads/destinations/Simienmountains.png",
  },
  {
    name: "Gondar",
    region: "Amhara",
    slug: "gondar",
    image: "/uploads/destinations/Gondar.png",
  },
  {
    name: "Axum",
    region: "Tigray",
    slug: "axum",
    image: "/uploads/destinations/Axum.png",
  },
];

const interests = [
  "History",
  "Nature",
  "Culture",
  "Adventure",
  "Food",
  "Wildlife",
  "Photography",
  "Relaxation",
];

export default function Home() {
  const navigate = useNavigate();

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [query, setQuery] = useState("");
  const [loadingDestinations, setLoadingDestinations] = useState(true);
  const [searchFocused, setSearchFocused] = useState(false);

  // Load real destinations and their ratings from the API.
  useEffect(() => {
    let cancelled = false;

    getDestinations()
      .then((data: Destination[]) => {
        if (!cancelled) {
          setDestinations(Array.isArray(data) ? data : []);
        }
      })
      .catch((error) => {
        console.error("Could not load destinations:", error);

        if (!cancelled) {
          setDestinations([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingDestinations(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Filter search suggestions as the user types.
  const suggestions = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) return [];

    return destinations
      .filter((destination) => {
        const searchableText = [
          destination.name,
          destination.region,
          destination.category,
          destination.description,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(term);
      })
      .slice(0, 6);
  }, [destinations, query]);

  const showSuggestions = searchFocused && query.trim().length > 0;

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const term = query.trim();

    setSearchFocused(false);

    if (term) {
      navigate(`/explore?q=${encodeURIComponent(term)}`);
    } else {
      navigate("/explore");
    }
  }

  // Find the database record corresponding to each featured destination.
  function getFeaturedDestination(slug: string) {
    return destinations.find((destination) => destination.slug === slug);
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-content">
          <span className="eyebrow">
            ETHIOPIA · YOUR NEXT STORY
          </span>

          <h1>
            Discover Ethiopia.
            <br />
            Experience More.
          </h1>

          <p>
            Discover remarkable places, trusted local people, stays and
            experiences — then turn them into a trip you can actually follow.
          </p>

          <div
            style={{ position: "relative", width: "100%", maxWidth: 760 }}
          >
            <form className="searchbox" onSubmit={submitSearch}>
              <Search size={20} />

              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setSearchFocused(false);
                  }
                }}
                placeholder="Search a destination, hotel, restaurant or activity…"
                aria-label="Search destinations"
                aria-autocomplete="list"
                aria-expanded={showSuggestions}
                autoComplete="off"
              />

              <button className="btn primary" type="submit">
                Explore
              </button>
            </form>

            {showSuggestions && (
              <div
                role="listbox"
                aria-label="Destination suggestions"
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  left: 0,
                  right: 0,
                  zIndex: 100,
                  background: "#ffffff",
                  borderRadius: 14,
                  boxShadow: "0 14px 40px rgba(0,0,0,0.2)",
                  border: "1px solid #e4ebe6",
                  overflow: "hidden",
                  color: "#183c30",
                  textAlign: "left",
                }}
              >
                {loadingDestinations ? (
                  <div style={{ padding: 18, fontSize: 14 }}>
                    Loading destinations...
                  </div>
                ) : suggestions.length > 0 ? (
                  <>
                    {suggestions.map((destination) => (
                      <Link
                        key={destination.id ?? destination.slug}
                        role="option"
                        aria-selected={false}
                        to={`/destinations/${encodeURIComponent(
                          destination.slug
                        )}`}
                        onClick={() => {
                          setSearchFocused(false);
                          setQuery("");
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          padding: "13px 16px",
                          textDecoration: "none",
                          color: "inherit",
                          borderBottom: "1px solid #edf1ee",
                        }}
                      >
                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 38,
                            height: 38,
                            flexShrink: 0,
                            borderRadius: 10,
                            background: "#eef4ef",
                            color: "#0b6048",
                          }}
                        >
                          <MapPin size={19} />
                        </span>

                        <span style={{ flex: 1, minWidth: 0 }}>
                          <strong
                            style={{
                              display: "block",
                              fontSize: 14,
                              marginBottom: 3,
                            }}
                          >
                            {destination.name}
                          </strong>

                          <span
                            style={{
                              display: "block",
                              fontSize: 12,
                              color: "#6c8076",
                            }}
                          >
                            {[destination.region, destination.category]
                              .filter(Boolean)
                              .join(" · ") || "Explore destination"}
                          </span>
                        </span>

                        <ChevronRight size={18} />
                      </Link>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        navigate(
                          `/explore?q=${encodeURIComponent(query.trim())}`
                        );
                      }}
                      style={{
                        width: "100%",
                        border: 0,
                        padding: "13px 16px",
                        background: "#f6f9f6",
                        color: "#0b6048",
                        fontWeight: 600,
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      See all results for "{query.trim()}" →
                    </button>
                  </>
                ) : (
                  <div style={{ padding: 18 }}>
                    <strong style={{ display: "block", fontSize: 14 }}>
                      No destinations found
                    </strong>

                    <p
                      style={{
                        margin: "5px 0 12px",
                        color: "#6c8076",
                        fontSize: 13,
                      }}
                    >
                      Try another name, region or category.
                    </p>

                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => {
                        setSearchFocused(false);
                        navigate(
                          `/explore?q=${encodeURIComponent(query.trim())}`
                        );
                      }}
                    >
                      Search Explore anyway
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="tagrow" style={{ marginTop: 16 }}>
            <span style={{ fontSize: 12, color: "#e1ece6" }}>
              <ShieldCheck size={14} /> Trusted local services
            </span>
            <span style={{ fontSize: 12, color: "#e1ece6" }}>
              <MapPin size={14} /> Ethiopia-wide discovery
            </span>
          </div>
        </div>
      </section>

      <section className="section compact">
        <div className="container">
          <div className="stats">
            <div className="stat">
              <strong>6+</strong>
              <small>Featured destinations</small>
            </div>
            <div className="stat">
              <strong>8</strong>
              <small>Travel interests</small>
            </div>
            <div className="stat">
              <strong>ETB</strong>
              <small>Local pricing</small>
            </div>
            <div className="stat">
              <strong>360°</strong>
              <small>One travel companion</small>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="pill">START EXPLORING</span>
              <h2 style={{ marginTop: 9 }}>
                Places worth the journey.
              </h2>
              <p className="muted">
                A curated starting point for your Ethiopia adventure.
              </p>
            </div>

            <Link to="/explore" className="btn secondary">
              See all <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid">
            {places.map((place) => {
              const destination = getFeaturedDestination(place.slug);
              const rating = Number(destination?.rating ?? 0);
              const reviewCount = Number(destination?.reviewCount ?? 0);
              const hasReviews =
                destination !== undefined &&
                reviewCount > 0 &&
                Number.isFinite(rating);

              return (
                <Link
                  to={`/destinations/${place.slug}`}
                  className="card hover"
                  key={place.slug}
                  style={{ textDecoration: "none" }}
                >
                  <img
                    src={resolveImageUrl(place.image)}
                    alt={place.name}
                    loading="lazy"
                  />

                  <div className="card-body">
                    <span className="pill">{place.region}</span>
                    <h3>{place.name}</h3>

                    {loadingDestinations ? (
                      <span className="muted">Loading rating...</span>
                    ) : hasReviews ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 6,
                        }}
                      >
                        <span className="rating">
                          <Star size={14} fill="currentColor" />
                          {rating.toFixed(1)}
                        </span>

                        <span className="muted">
                          · {reviewCount}{" "}
                          {reviewCount === 1 ? "review" : "reviews"}
                        </span>
                      </div>
                    ) : (
                      <span className="muted">No reviews yet</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section" style={{ background: "#eef4ef" }}>
        <div className="container">
          <div className="section-head">
            <div>
              <span className="pill">TRAVEL BY INTEREST</span>
              <h2 style={{ marginTop: 9 }}>
                What kind of story do you want?
              </h2>
            </div>
          </div>

          <div className="grid-4">
            {interests.map((interest) => (
              <Link
                className="card hover"
                key={interest}
                to={`/explore?category=${encodeURIComponent(interest)}`}
                style={{ padding: 20, textDecoration: "none" }}
              >
                <Compass size={22} color="var(--green)" />
                <h3 style={{ fontSize: 17 }}>{interest}</h3>
                <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                  Find experiences around {interest.toLowerCase()}.
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div>
            <span className="pill">PLAN WITH CONFIDENCE</span>
            <h2 style={{ marginTop: 10 }}>
              From inspiration to itinerary in one place.
            </h2>
            <p className="muted" style={{ fontSize: 17 }}>
              Save destinations, build a day-by-day trip, discover nearby
              services and send booking requests without jumping between
              different travel sites.
            </p>

            <div className="tagrow" style={{ marginTop: 20 }}>
              <span className="pill">
                <ShieldCheck size={14} /> Trusted providers
              </span>
              <span className="pill">
                <MapPin size={14} /> Map discovery
              </span>
              <span className="pill">ETB budgets</span>
            </div>

            <Link
              to="/trips"
              className="btn primary"
              style={{ marginTop: 22 }}
            >
              Plan my trip <ArrowRight size={16} />
            </Link>
          </div>

          <div className="map">
            <span className="marker" style={{ left: "25%", top: "28%" }}>
              Lalibela
            </span>
            <span className="marker" style={{ left: "55%", top: "45%" }}>
              Gondar
            </span>
            <span className="marker" style={{ left: "70%", top: "62%" }}>
              Harar
            </span>

            <div
              style={{
                position: "absolute",
                right: 18,
                bottom: 18,
                zIndex: 3,
                background: "#fff",
                padding: 15,
                borderRadius: 15,
                boxShadow: "var(--shadow)",
              }}
            >
              <strong>Explore nearby</strong>
              <p
                className="muted"
                style={{ margin: "4px 0 10px", fontSize: 13 }}
              >
                Places, stays and experiences.
              </p>

              <Link className="btn secondary" to="/map">
                <Navigation size={15} /> Open map{" "}
                <ChevronRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <strong>EthioDawi360</strong>
          <p style={{ maxWidth: 520, color: "#a9c2b7" }}>
            Discover Ethiopia. Experience More. A tourism discovery and
            services platform connecting travelers with places and trusted
            local providers.
          </p>
        </div>
      </footer>
    </>
  );
}
