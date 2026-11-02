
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
  CalendarDays,
  Users,
  BedDouble,
} from 'lucide-react';
import { getDestinations, getProviders } from '../lib/api';

type RoomType = {
  id: string;
  name: string;
  description?: string | null;
  pricePerNight: number | string;
  maxAdults: number;
  maxChildren: number;
  totalRooms: number;
  availableRooms: number | null;
  availableForSearch: boolean;
  amenities: string[];
};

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
  destination?: {
    id: string;
    name: string;
    slug: string;
    region?: string;
  } | null;
  roomTypes?: RoomType[];
  availableForSearch?: boolean | null;
};

type Destination = {
  id: string;
  name: string;
  slug: string;
  region?: string;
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

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function Services() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');

  const [destination, setDestination] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);

  const [hotelSearchActive, setHotelSearchActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadProviders(type = '') {
    setLoading(true);
    setError('');

    try {
      const result = await getProviders(type);
      setProviders(Array.isArray(result) ? result : []);
    } catch {
      setError(
        'We could not load services. Check your connection to the server and try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProviders();

    getDestinations()
      .then((result) => {
        setDestinations(Array.isArray(result) ? result : []);
      })
      .catch((err) => {
        console.error('Could not load destinations:', err);
      });
  }, []);

  async function handleCategoryChange(value: string) {
    setCategory(value);
    setSearch('');
    setHotelSearchActive(false);

    if (value === 'HOTEL') {
      await loadProviders('HOTEL');
    } else {
      await loadProviders(value === 'ALL' ? '' : value);
    }
  }

  async function handleHotelSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!checkIn || !checkOut) {
      setError('Please select both check-in and check-out dates.');
      return;
    }

    if (checkOut <= checkIn) {
      setError('Check-out must be after check-in.');
      return;
    }

    setLoading(true);
    setError('');
    setHotelSearchActive(true);

    try {
      const result = await getProviders('HOTEL', destination, {
        checkIn,
        checkOut,
        adults,
        children,
        rooms,
      });

      setProviders(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Hotel search failed. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function clearHotelSearch() {
    setDestination('');
    setCheckIn('');
    setCheckOut('');
    setAdults(2);
    setChildren(0);
    setRooms(1);
    setHotelSearchActive(false);
    setSearch('');
    await loadProviders('HOTEL');
  }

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
        provider.destination?.name,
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
            Find the right services and send a booking request to your chosen
            provider.
          </p>
        </div>

        {/* Category and general search */}
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <div
            style={{
              display: 'flex',
              gap: 14,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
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

            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <SlidersHorizontal size={18} />
              <span className="muted">Filter:</span>
            </div>

            <select
              aria-label="Filter by service category"
              value={category}
              onChange={(event) => void handleCategoryChange(event.target.value)}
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

        {/* Hotel-specific search */}
        {category === 'HOTEL' && (
          <form
            className="card"
            onSubmit={handleHotelSearch}
            style={{
              padding: 22,
              marginBottom: 30,
              display: 'grid',
              gap: 18,
            }}
          >
            <div>
              <h2 style={{ margin: '0 0 6px' }}>Find your accommodation</h2>
              <p className="muted" style={{ margin: 0 }}>
                Search hotels using your destination, travel dates and guests.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
                gap: 14,
              }}
            >
              <label style={{ display: 'grid', gap: 7 }}>
                <span style={{ fontWeight: 600 }}>
                  <MapPin size={15} style={{ verticalAlign: 'middle' }} /> Destination
                </span>

                <select
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                  style={fieldStyle}
                >
                  <option value="">All destinations</option>
                  {destinations.map((item) => (
                    <option key={item.id} value={item.slug}>
                      {item.name}
                      {item.region ? `, ${item.region}` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'grid', gap: 7 }}>
                <span style={{ fontWeight: 600 }}>
                  <CalendarDays size={15} style={{ verticalAlign: 'middle' }} /> Check-in
                </span>

                <input
                  type="date"
                  required
                  min={getToday()}
                  value={checkIn}
                  onChange={(event) => setCheckIn(event.target.value)}
                  style={fieldStyle}
                />
              </label>

              <label style={{ display: 'grid', gap: 7 }}>
                <span style={{ fontWeight: 600 }}>
                  <CalendarDays size={15} style={{ verticalAlign: 'middle' }} /> Check-out
                </span>

                <input
                  type="date"
                  required
                  min={checkIn || getToday()}
                  value={checkOut}
                  onChange={(event) => setCheckOut(event.target.value)}
                  style={fieldStyle}
                />
              </label>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
                gap: 14,
              }}
            >
              <label style={{ display: 'grid', gap: 7 }}>
                <span style={{ fontWeight: 600 }}>
                  <Users size={15} style={{ verticalAlign: 'middle' }} /> Adults
                </span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={adults}
                  onChange={(event) => setAdults(Number(event.target.value))}
                  style={fieldStyle}
                />
              </label>

              <label style={{ display: 'grid', gap: 7 }}>
                <span style={{ fontWeight: 600 }}>Children</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={children}
                  onChange={(event) => setChildren(Number(event.target.value))}
                  style={fieldStyle}
                />
              </label>

              <label style={{ display: 'grid', gap: 7 }}>
                <span style={{ fontWeight: 600 }}>
                  <BedDouble size={15} style={{ verticalAlign: 'middle' }} /> Rooms
                </span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={rooms}
                  onChange={(event) => setRooms(Number(event.target.value))}
                  style={fieldStyle}
                />
              </label>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <button type="submit" className="btn primary" disabled={loading}>
                <Search size={17} />
                Search available hotels
              </button>

              {hotelSearchActive && (
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => void clearHotelSearch()}
                  disabled={loading}
                >
                  Clear hotel search
                </button>
              )}
            </div>
          </form>
        )}

        {/* Results heading */}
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
            <h2>
              {category === 'HOTEL' ? 'Hotels & accommodation' : 'Explore services'}
            </h2>

            <p className="muted">
              {loading
                ? 'Loading available services...'
                : `${filteredProviders.length} ${
                    filteredProviders.length === 1 ? 'result' : 'results'
                  } found`}
            </p>
          </div>

          {(search || category !== 'ALL') && (
            <button
              type="button"
              className="btn secondary"
              onClick={() => {
                setSearch('');
                void handleCategoryChange('ALL');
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
              onClick={() =>
                void loadProviders(category === 'ALL' ? '' : category)
              }
            >
              <RefreshCw size={16} /> Try again
            </button>
          </div>
        )}

        {!loading && !error && filteredProviders.length === 0 && (
          <div className="card" style={{ padding: 40, textAlign: 'center' }}>
            <Search size={30} />
            <h3>
              {hotelSearchActive
                ? 'No hotels match your search'
                : providers.length === 0
                  ? 'No services available yet'
                  : 'No matching services'}
            </h3>

            <p className="muted">
              {hotelSearchActive
                ? 'Try different dates, another destination or fewer guests.'
                : providers.length === 0
                  ? 'Services will appear here when providers are available in the database.'
                  : 'Try a different search term or select another category.'}
            </p>

            {category === 'HOTEL' && hotelSearchActive && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => void clearHotelSearch()}
              >
                Clear hotel search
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
            {filteredProviders.map((provider) => {
              const roomTypes = provider.roomTypes ?? [];

              const displayedRooms = hotelSearchActive
                ? roomTypes.filter((room) => room.availableForSearch)
                : roomTypes;

              return (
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
                      {provider.destination?.name ||
                        provider.region ||
                        'Location not specified'}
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

                    {/* Hotel room information */}
                    {provider.type === 'HOTEL' && (
                      <div
                        style={{
                          borderTop: '1px solid var(--border, #deded5)',
                          paddingTop: 12,
                          display: 'grid',
                          gap: 10,
                        }}
                      >
                        <strong>
                          {displayedRooms.length > 0
                            ? 'Available room types'
                            : 'Room information'}
                        </strong>

                        {displayedRooms.length === 0 ? (
                          <p className="muted" style={{ margin: 0 }}>
                            {hotelSearchActive
                              ? 'No room types match these dates and guest requirements.'
                              : 'Room information has not been added yet.'}
                          </p>
                        ) : (
                          displayedRooms.map((room) => (
                            <div
                              key={room.id}
                              style={{
                                background: 'var(--surface, #f8f7f2)',
                                borderRadius: 10,
                                padding: 12,
                                display: 'grid',
                                gap: 6,
                              }}
                            >
                              <strong>{room.name}</strong>

                              {room.description && (
                                <span className="muted" style={{ fontSize: 13 }}>
                                  {room.description}
                                </span>
                              )}

                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                  flexWrap: 'wrap',
                                }}
                              >
                                <strong>
                                  {Number(room.pricePerNight).toLocaleString()} ETB
                                  <span className="muted" style={{ fontWeight: 400 }}>
                                    {' '}/ night
                                  </span>
                                </strong>

                                {room.availableRooms !== null && (
                                  <span
                                    style={{
                                      fontSize: 12,
                                      color: 'var(--success, #287a48)',
                                    }}
                                  >
                                    {room.availableRooms} rooms available
                                  </span>
                                )}
                              </div>

                              <span className="muted" style={{ fontSize: 12 }}>
                                Up to {room.maxAdults} adults
                                {room.maxChildren > 0
                                  ? ` and ${room.maxChildren} children`
                                  : ''}
                              </span>
                            </div>
                          ))
                        )}

                        {!hotelSearchActive && displayedRooms.length > 0 && (
                          <p className="muted" style={{ fontSize: 12, margin: 0 }}>
                            Select travel dates to check room availability.
                          </p>
                        )}
                      </div>
                    )}

                    <Link
                      className="btn primary"
                      to={`/hotels/${provider.id}`}
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        justifyContent: 'center',
                        marginTop: 'auto',
                      }}
                    >
                      Request booking <ArrowRight size={16} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

const fieldStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 13px',
  borderRadius: 10,
  border: '1px solid var(--border, #deded5)',
  background: 'var(--surface, #fff)',
  color: 'inherit',
  minWidth: 0,
};
