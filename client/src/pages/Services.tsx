
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Star,
  ShieldCheck,
  ArrowRight,
  SlidersHorizontal,
  RefreshCw,
} from 'lucide-react';
import { getProviders } from '../lib/api';

type Provider = {
  id: string;
  name: string;
  type: string;
  region: string;
  description: string;
  imageUrl?: string | null;
  rating?: number | null;
  priceFrom?: number | null;
  verified?: boolean;
};

const categories = [
  { label: 'All services', value: 'ALL' },
  { label: 'Tour guides', value: 'GUIDE' },
  { label: 'Hotels & stays', value: 'HOTEL' },
  { label: 'Restaurants', value: 'RESTAURANT' },
  { label: 'Activities', value: 'ACTIVITY' },
  { label: 'Transport', value: 'TRANSPORT' },
];

const categoryNames: Record<string, string> = {
  GUIDE: 'Tour guide',
  HOTEL: 'Hotel & stay',
  RESTAURANT: 'Restaurant',
  ACTIVITY: 'Activity',
  TRANSPORT: 'Transport',
};

export default function Services() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadProviders() {
    setLoading(true);
    setError('');

    try {
      const result = await getProviders();
      setProviders(Array.isArray(result) ? result : []);
    } catch {
      setError(
        'We could not load services. Check your connection to the server and try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProviders();
  }, []);

  const filteredProviders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return providers.filter((provider) => {
      const matchesCategory =
        category === 'ALL' || provider.type === category;

      const searchableText = [
        provider.name,
        provider.type,
        provider.region,
        provider.description,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return matchesCategory && searchableText.includes(term);
    });
  }, [providers, search, category]);

  return (
    <main className="section">
      <div className="container">
        <div style={{ maxWidth: 760, marginBottom: 32 }}>
          <span className="pill">TRAVEL SERVICES</span>
          <h1
            style={{
              fontSize: 'clamp(2.2rem, 5vw, 3.8rem)',
              lineHeight: 1.12,
              margin: '16px 0',
            }}
          >
            Make your Ethiopian journey extraordinary.
          </h1>
          <p className="muted">
            Discover local guides, places to stay, restaurants and experiences.
            Explore the available services and send a booking request to the
            provider you choose.
          </p>
        </div>

        <div
          className="card"
          style={{ padding: 20, marginBottom: 28 }}
        >
          <div
            style={{
              display: 'flex',
              gap: 14,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                position: 'relative',
                flex: '1 1 260px',
              }}
            >
              <Search
                size={19}
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />
              <input
                aria-label="Search services"
                type="search"
                placeholder="Search by name, location or service..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '13px 14px 13px 43px',
                  borderRadius: 10,
                  border: '1px solid var(--border, #deded5)',
                  background: 'var(--surface, #fff)',
                  color: 'inherit',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
              }}
            >
              <SlidersHorizontal size={18} />
              <span className="muted">Filter:</span>
            </div>

            <select
              aria-label="Filter by service category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              style={{
                padding: '13px 14px',
                borderRadius: 10,
                border: '1px solid var(--border, #deded5)',
                background: 'var(--surface, #fff)',
                color: 'inherit',
                maxWidth: '100%',
              }}
            >
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className="section-head"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2>Explore services</h2>
            <p className="muted">
              {loading
                ? 'Loading available services...'
                : `${filteredProviders.length} ${
                    filteredProviders.length === 1 ? 'service' : 'services'
                  } found`}
            </p>
          </div>

          {(search || category !== 'ALL') && (
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                setSearch('');
                setCategory('ALL');
              }}
            >
              Clear filters
            </button>
          )}
        </div>

        {loading && (
          <div className="card" style={{ padding: 32, textAlign: 'center' }}>
            Loading services from the server...
          </div>
        )}

        {!loading && error && (
          <div className="notice" role="alert">
            <h3>Services unavailable</h3>
            <p>{error}</p>
            <button
              type="button"
              className="btn primary"
              onClick={() => void loadProviders()}
            >
              <RefreshCw size={16} /> Try again
            </button>
          </div>
        )}

        {!loading && !error && filteredProviders.length === 0 && (
          <div className="card" style={{ padding: 40, textAlign: 'center' }}>
            <Search size={30} />
            <h3>
              {providers.length === 0
                ? 'No services available yet'
                : 'No matching services'}
            </h3>
            <p className="muted">
              {providers.length === 0
                ? 'Services will appear here when providers are available in the database.'
                : 'Try a different search term or select another category.'}
            </p>
            {providers.length > 0 && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => {
                  setSearch('');
                  setCategory('ALL');
                }}
              >
                Show all services
              </button>
            )}
          </div>
        )}

        {!loading && !error && filteredProviders.length > 0 && (
          <div
            className="grid"
            style={{
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: 24,
              alignItems: 'stretch',
            }}
          >
            {filteredProviders.map((provider) => (
              <article
                className="card"
                key={provider.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  minWidth: 0,
                }}
              >
                {provider.imageUrl ? (
                  <img
                    src={provider.imageUrl}
                    alt={provider.name}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: 220,
                      objectFit: 'cover',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div
                    aria-label="No provider image available"
                    style={{
                      height: 150,
                      display: 'grid',
                      placeItems: 'center',
                      background: 'var(--surface, #f4f1e8)',
                    }}
                  >
                    <MapPin size={32} />
                    <span className="muted">Image not available</span>
                  </div>
                )}

                <div
                  className="card-body"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span className="pill">
                      {categoryNames[provider.type] ?? provider.type}
                    </span>

                    {provider.verified && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 12,
                        }}
                        title="Verified provider"
                      >
                        <ShieldCheck size={15} />
                        Verified
                      </span>
                    )}
                  </div>

                  <h3 style={{ margin: 0 }}>{provider.name}</h3>

                  <p
                    className="muted"
                    style={{
                      display: 'flex',
                      gap: 6,
                      alignItems: 'center',
                      margin: 0,
                    }}
                  >
                    <MapPin size={15} />
                    {provider.region || 'Location not specified'}
                  </p>

                  <p
                    className="muted"
                    style={{
                      margin: 0,
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {provider.description || 'No description provided yet.'}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      marginTop: 'auto',
                      paddingTop: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <Star size={16} />
                      {typeof provider.rating === 'number' &&
                      Number.isFinite(provider.rating) &&
                      provider.rating > 0
                        ? provider.rating.toFixed(1)
                        : 'Not rated yet'}
                    </span>

                    {typeof provider.priceFrom === 'number' &&
                      provider.priceFrom > 0 && (
                        <span className="muted">
                          From {provider.priceFrom.toLocaleString()} ETB
                        </span>
                      )}
                  </div>

                  <Link
                    className="btn primary"
                    to={`/book/${provider.id}`}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      justifyContent: 'center',
                      marginTop: 8,
                    }}
                  >
                    Request booking <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
