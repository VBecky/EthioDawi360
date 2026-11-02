
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Star,
  ShieldCheck,
  RefreshCw,
  CalendarDays,
  Users,
  BedDouble,
  ArrowRight,
} from 'lucide-react';
import { getDestinations, getProviders } from '../lib/api';

type Provider = {
  id: string;
  name: string;
  type: string;
  region: string;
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
};

type Destination = {
  id: string;
  name: string;
  slug: string;
  region?: string;
};

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function Services() {
  const [hotels, setHotels] = useState<Provider[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);

  const [search, setSearch] = useState('');
  const [destination, setDestination] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);

  const [hotelSearchActive, setHotelSearchActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadHotels() {
    setLoading(true);
    setError('');

    try {
      const result = await getProviders('HOTEL');
      setHotels(Array.isArray(result) ? result : []);
    } catch {
      setError(
        'We could not load hotels. Check your connection to the server and try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadHotels();

    getDestinations()
      .then((result) => {
        setDestinations(Array.isArray(result) ? result : []);
      })
      .catch((err) => {
        console.error('Could not load destinations:', err);
      });
  }, []);

  async function handleHotelSearch(
    event: React.FormEvent<HTMLFormElement>,
  ) {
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

      setHotels(Array.isArray(result) ? result : []);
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
    await loadHotels();
  }

  const filteredHotels = useMemo(() => {
    const term = search.trim().toLowerCase();

    return hotels.filter((hotel) => {
      const searchableText = [
        hotel.name,
        hotel.region,
        hotel.destination?.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(term);
    });
  }, [hotels, search]);

  return (
    <main className="section">
      <div className="container">
        {/* Page heading */}
        <div style={{ maxWidth: 760, marginBottom: 32 }}>
          <span className="pill">HOTELS & ACCOMMODATION</span>

          <h1
            style={{
              fontSize: 'clamp(2.2rem, 5vw, 3.8rem)',
              lineHeight: 1.12,
              margin: '16px 0',
            }}
          >
            Find your perfect stay in Ethiopia.
          </h1>

          <p className="muted">
            Discover accommodation added by local hotel providers.
            Explore hotels, compare prices and find the right place
            for your journey.
          </p>
        </div>

        {/* Hotel search */}
        <form
          className="card"
          onSubmit={handleHotelSearch}
          style={{
            padding: 22,
            marginBottom: 24,
            display: 'grid',
            gap: 18,
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 6px' }}>
              Find your accommodation
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              Choose your destination, travel dates and guests.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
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
              gridTemplateColumns:
                'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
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

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="submit"
              className="btn primary"
              disabled={loading}
            >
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
            <h2>Available hotels</h2>
            <p className="muted">
              {loading
                ? 'Loading hotels...'
                : `${filteredHotels.length} ${
                    filteredHotels.length === 1 ? 'hotel' : 'hotels'
                  } found`}
            </p>
          </div>

          <div
            style={{
              position: 'relative',
              flex: '0 1 300px',
              minWidth: 0,
            }}
          >
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: 13,
                top: '50%',
                transform: 'translateY(-50%)',
              }}
            />
            <input
              aria-label="Search hotels"
              type="search"
              placeholder="Search hotels or destinations..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={{
                ...fieldStyle,
                paddingLeft: 40,
              }}
            />
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="card" style={{ padding: 32, textAlign: 'center' }}>
            Loading hotels from the server...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="notice" role="alert">
            <h3>Hotels unavailable</h3>
            <p>{error}</p>
            <button
              type="button"
              className="btn primary"
              onClick={() => void loadHotels()}
            >
              <RefreshCw size={16} /> Try again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filteredHotels.length === 0 && (
          <div className="card" style={{ padding: 40, textAlign: 'center' }}>
            <Search size={30} />
            <h3>
              {hotelSearchActive
                ? 'No hotels match your search'
                : hotels.length === 0
                  ? 'No hotels available yet'
                  : 'No matching hotels'}
            </h3>

            <p className="muted">
              {hotelSearchActive
                ? 'Try different dates, another destination or fewer guests.'
                : hotels.length === 0
                  ? 'Hotels added by providers will appear here when they become available.'
                  : 'Try another hotel name or destination.'}
            </p>

            {hotelSearchActive && (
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

        {/* Compact hotel cards */}
        {!loading && !error && filteredHotels.length > 0 && (
          <div
            className="grid"
            style={{
              gridTemplateColumns:
                'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
              gap: 24,
              alignItems: 'stretch',
            }}
          >
            {filteredHotels.map((hotel) => (
              <article
                className="card"
                key={hotel.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  minWidth: 0,
                }}
              >
                {/* Hotel image */}
                {hotel.imageUrl ? (
                  <img
                    src={hotel.imageUrl}
                    alt={hotel.name}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: 210,
                      objectFit: 'cover',
                    }}
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div
                    style={{
                      height: 210,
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
                  {/* Category and verification */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span className="pill">Hotel</span>

                    {hotel.verified && (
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

                  {/* Hotel name */}
                  <h3 style={{ margin: 0 }}>{hotel.name}</h3>

                  {/* Location */}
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
                    {hotel.destination?.name ||
                      hotel.region ||
                      'Location not specified'}
                  </p>

                  {/* Rating and starting price */}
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
                      {typeof hotel.rating === 'number' &&
                      Number.isFinite(hotel.rating) &&
                      hotel.rating > 0
                        ? hotel.rating.toFixed(1)
                        : 'Not rated yet'}
                    </span>

                    {typeof hotel.priceFrom === 'number' &&
                      hotel.priceFrom > 0 && (
                        <strong>
                          From {hotel.priceFrom.toLocaleString()} ETB
                          <span
                            className="muted"
                            style={{ fontWeight: 400 }}
                          >
                            {' '}/ night
                          </span>
                        </strong>
                      )}
                  </div>

                  {/* Detail button */}
                  <Link
                    className="btn primary"
                    to={`/hotels/${hotel.id}`}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      justifyContent: 'center',
                      marginTop: 'auto',
                    }}
                  >
                    Detail <ArrowRight size={16} />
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
