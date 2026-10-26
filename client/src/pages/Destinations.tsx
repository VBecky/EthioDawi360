import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  MapPin,
  Star,
  Compass,
  ArrowUpRight,
  RotateCcw,
} from "lucide-react";
import { getDestinations, resolveImageUrl } from '../lib/api';

type DestinationItem = {
  id: string | number;
  slug: string;
  name: string;
  region?: string;
  category?: string;
  description?: string;
  imageUrl?: string;
  rating?: number;
  reviewCount?: number;
  priceFrom?: number;
};

const categories = [
  "All",
  "History",
  "Nature",
  "Culture",
  "Relaxation",
  "Adventure",
];

export default function Destinations() {
  const [data, setData] = useState<DestinationItem[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [region, setRegion] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDestinations() {
      try {
        setLoading(true);
        setError("");

        const result = await getDestinations();

        if (active) {
          setData(Array.isArray(result) ? result : []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load destinations. Please try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDestinations();

    return () => {
      active = false;
    };
  }, []);

  const regions = useMemo(
    () =>
      Array.from(
        new Set(
          data
            .map((destination) => destination.region?.trim())
            .filter((value): value is string => Boolean(value))
        )
      ).sort((a, b) => a.localeCompare(b)),
    [data]
  );

  const filteredDestinations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return data.filter((destination) => {
      const matchesQuery =
        !normalizedQuery ||
        [
          destination.name,
          destination.region,
          destination.category,
          destination.description,
        ].some((value) =>
          value?.toLowerCase().includes(normalizedQuery)
        );

      const matchesCategory =
        category === "All" ||
        destination.category?.toLowerCase() === category.toLowerCase();

      const matchesRegion =
        region === "All" || destination.region === region;

      return matchesQuery && matchesCategory && matchesRegion;
    });
  }, [data, query, category, region]);

  function clearFilters() {
    setQuery("");
    setCategory("All");
    setRegion("All");
  }

  return (
    <main className="section">
      <div className="container">
        {/* Page introduction */}
        <div className="section-head">
          <div>
            <span className="pill">DESTINATION DIRECTORY</span>

            <h1 style={{ marginTop: 12 }}>
              Discover the places of Ethiopia.
            </h1>

            <p className="muted">
              From ancient civilizations to breathtaking landscapes,
              find the destination that belongs on your next journey.
            </p>
          </div>

          <Link to="/map" className="btn secondary">
            <MapPin size={16} />
            Explore map
          </Link>
        </div>

        {/* Search and region filter */}
        <div
          className="searchbox"
          style={{
            boxShadow: "none",
            border: "1px solid var(--line)",
            marginBottom: 18,
          }}
        >
          <Search size={19} />

          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search places, regions, or experiences..."
            aria-label="Search destinations"
          />

          <select
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            aria-label="Filter by region"
            style={{
              maxWidth: 190,
              minWidth: 125,
              padding: "10px",
              border: "1px solid var(--line)",
              borderRadius: 10,
              background: "var(--surface, white)",
              color: "inherit",
            }}
          >
            <option value="All">All regions</option>

            {regions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* Category filters */}
        <div className="tagrow" style={{ marginBottom: 26 }}>
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`btn ${
                category === item ? "primary" : "outline"
              }`}
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
            >
              {item}
            </button>
          ))}
        </div>

        {/* Results summary */}
        {!loading && !error && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              marginBottom: 20,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>Explore destinations</h2>
              <p className="muted" style={{ marginTop: 5 }}>
                {filteredDestinations.length}{" "}
                {filteredDestinations.length === 1
                  ? "destination"
                  : "destinations"}{" "}
                found
              </p>
            </div>

            {(query || category !== "All" || region !== "All") && (
              <button
                type="button"
                className="btn secondary"
                onClick={clearFilters}
              >
                <RotateCcw size={15} />
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="empty" role="status">
            Discovering destinations...
          </div>
        )}

        {/* API error */}
        {!loading && error && (
          <div className="empty" role="alert">
            <h3>We couldn't load destinations</h3>
            <p className="muted">{error}</p>

            <button
              type="button"
              className="btn primary"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty database */}
        {!loading && !error && data.length === 0 && (
          <div className="empty">
            <Compass size={32} />

            <h3>No destinations available yet</h3>

            <p className="muted">
              Destinations will appear here when they are available
              through the EthioDawi360 API.
            </p>
          </div>
        )}

        {/* No filter matches */}
        {!loading &&
          !error &&
          data.length > 0 &&
          filteredDestinations.length === 0 && (
            <div className="empty">
              <Search size={30} />

              <h3>No matching destinations</h3>

              <p className="muted">
                Try another search term, category, or region.
              </p>

              <button
                type="button"
                className="btn secondary"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            </div>
          )}

        {/* Destination cards */}
        {!loading && !error && filteredDestinations.length > 0 && (
          <div className="grid">
            {filteredDestinations.map((destination) => {
              const rating = Number(destination.rating);
              const price = Number(destination.priceFrom);
              const reviewCount = Number(destination.reviewCount);

              return (
                <Link
                  key={destination.id}
                  to={`/destinations/${destination.slug}`}
                  className="card hover"
                  style={{
                    textDecoration: "none",
                    overflow: "hidden",
                  }}
                >
                  {destination.imageUrl ? (
                    <img
                      src={resolveImageUrl(destination.imageUrl)}
                      alt={destination.name}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: 220,
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        height: 220,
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
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <span className="pill">
                        {destination.category || "Destination"}
                      </span>

                      <ArrowUpRight size={18} />
                    </div>

                    <h3 style={{ marginTop: 12 }}>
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
                        }}
                      >
                        {destination.description}
                      </p>
                    )}

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        flexWrap: "wrap",
                        marginTop: 10,
                      }}
                    >
                      {Number.isFinite(rating) && (
                        <span className="rating">
                          <Star size={14} fill="currentColor" />
                          {rating.toFixed(1)}
                        </span>
                      )}

                      {Number.isFinite(reviewCount) &&
                        reviewCount >= 0 && (
                          <span className="muted">
                            ({reviewCount} reviews)
                          </span>
                        )}
                    </div>

                    {Number.isFinite(price) && price > 0 && (
                      <div
                        style={{
                          marginTop: 12,
                          fontWeight: 800,
                          color: "var(--green)",
                        }}
                      >
                        From {price.toLocaleString()} ETB
                      </div>
                    )}

                    <div style={{ marginTop: 16 }}>
                      <span className="btn secondary">
                        View destination
                        <ArrowUpRight size={15} />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}