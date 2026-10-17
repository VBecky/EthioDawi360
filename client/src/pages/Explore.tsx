
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  MapPin,
  Star,
  Compass,
  ArrowUpRight,
  RotateCcw,
  SlidersHorizontal,
  Mountain,
  Landmark,
  Trees,
  Camera,
  Utensils,
  Bird,
} from "lucide-react";
import { getDestinations } from "../lib/api";

type DestinationItem = {
  id: string | number;
  slug: string;
  name: string;
  region?: string | null;
  category?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  rating?: number | string | null;
  reviewCount?: number | string | null;
  priceFrom?: number | string | null;
};

const categories = [
  { name: "All", icon: Compass },
  { name: "Nature", icon: Trees },
  { name: "History", icon: Landmark },
  { name: "Adventure", icon: Mountain },
  { name: "Culture", icon: Camera },
  { name: "Food", icon: Utensils },
  { name: "Wildlife", icon: Bird },
  { name: "Photography", icon: Camera },
  { name: "Relaxation", icon: Star },
];

function getValidCategory(value: string | null) {
  const match = categories.find(
    (item) => item.name.toLowerCase() === value?.toLowerCase()
  );

  return match?.name || "All";
}

export default function Explore() {
  const [params, setParams] = useSearchParams();

  const [query, setQuery] = useState(() => params.get("q") || "");
  const [category, setCategory] = useState(() =>
    getValidCategory(params.get("category"))
  );

  const [data, setData] = useState<DestinationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("recommended");
  const [retry, setRetry] = useState(0);

  // Respond to URL changes, including navigation from Travel by Interest.
  useEffect(() => {
    const urlQuery = params.get("q") || "";
    const urlCategory = getValidCategory(params.get("category"));

    setQuery((current) =>
      current === urlQuery ? current : urlQuery
    );

    setCategory((current) =>
      current === urlCategory ? current : urlCategory
    );
  }, [params]);

  // Load destinations from the existing API.
  useEffect(() => {
    let active = true;

    const timer = window.setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const results = await getDestinations(
          query.trim(),
          category === "All" ? "" : category
        );

        if (active) {
          setData(Array.isArray(results) ? results : []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load destinations."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, category, retry]);

  // Keep the URL synchronized with the search and selected category.
  useEffect(() => {
    const nextParams = new URLSearchParams(params);

    if (query.trim()) {
      nextParams.set("q", query.trim());
    } else {
      nextParams.delete("q");
    }

    if (category !== "All") {
      nextParams.set("category", category);
    } else {
      nextParams.delete("category");
    }

    if (nextParams.toString() !== params.toString()) {
      setParams(nextParams, { replace: true });
    }
  }, [query, category, params, setParams]);

  const destinations = useMemo(() => {
    const items = [...data];

    if (sortBy === "rating") {
      items.sort(
        (a, b) =>
          (Number(b.rating) || 0) - (Number(a.rating) || 0)
      );
    } else if (sortBy === "name") {
      items.sort((a, b) => a.name.localeCompare(b.name));
    }

    return items;
  }, [data, sortBy]);

  function clearFilters() {
    setQuery("");
    setCategory("All");
    setSortBy("recommended");
  }

  return (
    <main className="section">
      <div className="container">
        {/* Tourism hero with landscape photograph */}
        <section
          style={{
            position: "relative",
            isolation: "isolate",
            overflow: "hidden",
            minHeight: 460,
            padding: "clamp(26px, 5vw, 64px)",
            borderRadius: 24,
            marginBottom: 38,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            color: "#ffffff",
            backgroundColor: "#174d3a",
            backgroundImage: `
              linear-gradient(
                90deg,
                rgba(7, 37, 28, 0.88) 0%,
                rgba(7, 37, 28, 0.65) 52%,
                rgba(7, 37, 28, 0.24) 100%
              ),
              url("https://images.unsplash.com/photo-1572888195250-3037a59d3578?auto=format&fit=crop&w=2000&q=85")
            `,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          }}
        >
          <span
            className="pill"
            style={{
              alignSelf: "flex-start",
              background: "rgba(255,255,255,0.14)",
              color: "#ffffff",
              borderColor: "rgba(255,255,255,0.3)",
            }}
          >
            DISCOVER ETHIOPIA
          </span>

          <h1
            style={{
              fontSize: "clamp(2.2rem, 5.5vw, 4rem)",
              lineHeight: 1.1,
              maxWidth: 760,
              margin: "22px 0 16px",
              color: "#ffffff",
            }}
          >
            Find your next
            <br />
            great adventure.
          </h1>

          <p
            style={{
              maxWidth: 600,
              lineHeight: 1.8,
              color: "rgba(255,255,255,0.9)",
              fontSize: "clamp(1rem, 2vw, 1.12rem)",
              marginBottom: 28,
            }}
          >
            From ancient wonders and historic cities to dramatic mountains
            and unforgettable cultural experiences, explore the beauty
            of Ethiopia.
          </p>

          <div
            className="searchbox"
            style={{
              background: "#ffffff",
              color: "#26352f",
              boxShadow: "0 12px 35px rgba(0,0,0,0.18)",
              maxWidth: 760,
              width: "100%",
              marginBottom: 20,
              boxSizing: "border-box",
            }}
          >
            <Search size={20} />

            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search destinations, regions, or experiences..."
              aria-label="Search destinations"
              style={{
                minWidth: 0,
                color: "#26352f",
              }}
            />

            {query && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                Clear
              </button>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <Link
              to="/map"
              className="btn"
              style={{
                background: "#ffffff",
                color: "#155b43",
                textDecoration: "none",
                border: "1px solid #ffffff",
              }}
            >
              <MapPin size={17} />
              Explore the map
              <ArrowUpRight size={16} />
            </Link>

            <Link
              to="/destinations"
              className="btn"
              style={{
                background: "rgba(255,255,255,0.12)",
                color: "#ffffff",
                border: "1px solid rgba(255,255,255,0.55)",
                textDecoration: "none",
              }}
            >
              Browse destinations
            </Link>
          </div>
        </section>

        {/* Travel interests */}
        <section style={{ marginBottom: 40 }}>
          <div className="section-head">
            <div>
              <span className="pill">FIND YOUR EXPERIENCE</span>
              <h2 style={{ marginTop: 10 }}>What interests you?</h2>
              <p className="muted">
                Choose a travel interest to discover places that match
                your plans.
              </p>
            </div>
          </div>

          <div className="tagrow" style={{ marginBottom: 20 }}>
            {categories.map(({ name, icon: Icon }) => (
              <button
                key={name}
                type="button"
                className={`btn ${
                  category === name ? "primary" : "outline"
                }`}
                onClick={() => setCategory(name)}
                aria-pressed={category === name}
              >
                <Icon size={16} />
                {name}
              </button>
            ))}
          </div>
        </section>

        {/* Results heading and sorting */}
        <section>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 16,
              flexWrap: "wrap",
              marginBottom: 22,
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>
                {category === "All"
                  ? "Places worth discovering"
                  : `${category} destinations`}
              </h2>

              {!loading && !error && (
                <p className="muted" style={{ marginTop: 6 }}>
                  {destinations.length}{" "}
                  {destinations.length === 1
                    ? "destination"
                    : "destinations"}{" "}
                  to explore
                </p>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <label
                htmlFor="explore-sort"
                className="muted"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <SlidersHorizontal size={16} />
                Sort:
              </label>

              <select
                id="explore-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  padding: "10px 12px",
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  background: "var(--surface, white)",
                  color: "inherit",
                }}
              >
                <option value="recommended">Recommended</option>
                <option value="rating">Highest rated</option>
                <option value="name">Name: A–Z</option>
              </select>

              {(query ||
                category !== "All" ||
                sortBy !== "recommended") && (
                <button
                  type="button"
                  className="btn secondary"
                  onClick={clearFilters}
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="empty" role="status">
              <Compass size={28} />
              <p>Finding places for your next journey...</p>
            </div>
          )}

          {/* Error state */}
          {!loading && error && (
            <div className="empty" role="alert">
              <h3>We couldn't load the destinations</h3>
              <p className="muted">{error}</p>

              <button
                className="btn primary"
                type="button"
                onClick={() => setRetry((value) => value + 1)}
              >
                Try again
              </button>
            </div>
          )}

          {/* No destinations found */}
          {!loading && !error && destinations.length === 0 && (
            <div className="empty">
              <Search size={32} />
              <h3>No places found</h3>
              <p className="muted">
                Try another search or choose a different travel interest.
              </p>

              <button
                className="btn secondary"
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            </div>
          )}

          {/* Destination cards */}
          {!loading && !error && destinations.length > 0 && (
            <div className="grid">
              {destinations.map((destination) => {
                const rating = Number(destination.rating);
                const reviewCount = Number(destination.reviewCount);
                const price = Number(destination.priceFrom);

                return (
                  <Link
                    key={destination.id}
                    to={`/destinations/${encodeURIComponent(
                      destination.slug
                    )}`}
                    className="card hover"
                    style={{
                      textDecoration: "none",
                      overflow: "hidden",
                    }}
                  >
                    {destination.imageUrl ? (
                      <img
                        src={destination.imageUrl}
                        alt={destination.name}
                        loading="lazy"
                        style={{
                          width: "100%",
                          height: 230,
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          height: 230,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "var(--line)",
                        }}
                      >
                        <Compass size={42} />
                      </div>
                    )}

                    <div className="card-body">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <span className="pill">
                          {destination.category || "Destination"}
                        </span>
                        <ArrowUpRight size={18} />
                      </div>

                      <h3 style={{ marginTop: 13 }}>
                        {destination.name}
                      </h3>

                      <p className="muted">
                        <MapPin
                          size={14}
                          style={{
                            display: "inline",
                            verticalAlign: "middle",
                          }}
                        />{" "}
                        {destination.region || "Ethiopia"}
                      </p>

                      {destination.description && (
                        <p
                          className="muted"
                          style={{
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                            lineHeight: 1.6,
                          }}
                        >
                          {destination.description}
                        </p>
                      )}

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                          marginTop: 12,
                        }}
                      >
                        {destination.rating != null &&
                          Number.isFinite(rating) && (
                            <span className="rating">
                              <Star size={14} fill="currentColor" />
                              {rating.toFixed(1)}
                            </span>
                          )}

                        {destination.reviewCount != null &&
                          Number.isFinite(reviewCount) && (
                            <span className="muted">
                              ({reviewCount} reviews)
                            </span>
                          )}
                      </div>

                      {destination.priceFrom != null &&
                        Number.isFinite(price) &&
                        price > 0 && (
                          <div
                            style={{
                              marginTop: 14,
                              fontWeight: 800,
                              color: "var(--green)",
                            }}
                          >
                            From {price.toLocaleString()} ETB
                          </div>
                        )}

                      <div style={{ marginTop: 18 }}>
                        <span className="btn secondary">
                          Discover place
                          <ArrowUpRight size={15} />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
