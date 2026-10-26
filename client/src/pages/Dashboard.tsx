import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Compass,
  Heart,
  LogOut,
  MapPinned,
  Plane,
  RefreshCw,
  Route,
} from 'lucide-react';
import { api, getBookings } from '../lib/api';

interface User {
  id: string;
  name?: string;
  fullName?: string;
  email: string;
  role: 'TOURIST' | 'PROVIDER' | 'ADMIN';
}

interface BookingProvider {
  id: string;
  name: string;
  type?: string;
  location?: string;
}

interface Booking {
  id: string;
  date: string;
  guests: number;
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
  createdAt?: string;
  note?: string | null;
  provider?: BookingProvider;
}

interface TripStop {
  id: string;
  day: number;
  position: number;
  destination?: {
    id: string;
    name: string;
    region?: string;
    imageUrl?: string;
  };
}

interface Trip {
  id: string;
  name: string;
  budget?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt?: string;
  stops?: TripStop[];
}

const formatDate = (value?: string | null) => {
  if (!value) return 'Date not specified';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date not specified';
  }

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const formatDateTime = (value?: string | null) => {
  if (!value) return 'Date not specified';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date not specified';
  }

  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatETB = (amount?: number | null) => {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return 'Not set';
  }

  return `${amount.toLocaleString()} ETB`;
};

const getStatusClass = (status: Booking['status']) => {
  switch (status) {
    case 'CONFIRMED':
      return 'status-confirmed';
    case 'PENDING':
      return 'status-pending';
    case 'REJECTED':
      return 'status-rejected';
    case 'CANCELLED':
      return 'status-cancelled';
    case 'COMPLETED':
      return 'status-completed';
    default:
      return '';
  }
};

const getDisplayName = (user: User | null) => {
  if (!user) return 'Traveler';

  const name = user.name || user.fullName;

  if (name?.trim()) {
    return name.trim().split(/\s+/)[0];
  }

  return user.email.split('@')[0] || 'Traveler';
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [tripError, setTripError] = useState('');

  const loadDashboard = useCallback(async () => {
    let cancelled = false;

    setLoading(true);
    setPageError('');
    setBookingError('');
    setTripError('');

    try {
      const token = localStorage.getItem('ethio_token');

      if (!token) {
        navigate('/login');
        return;
      }

      const currentUser = await api<User>('/auth/me');

      if (cancelled) return;

      setUser(currentUser);

      if (currentUser.role === 'ADMIN') {
        navigate('/admin', { replace: true });
        return;
      }

      if (currentUser.role === 'PROVIDER') {
        navigate('/provider', { replace: true });
        return;
      }

      const results = await Promise.allSettled([
        getBookings(),
        api<Trip[]>('/trips'),
      ]);

      if (cancelled) return;

      if (results[0].status === 'fulfilled') {
        setBookings(
          Array.isArray(results[0].value)
            ? (results[0].value as Booking[])
            : [],
        );
      } else {
        setBookingError(
          'Your bookings could not be loaded. Please try refreshing the page.',
        );
      }

      if (results[1].status === 'fulfilled') {
        setTrips(
          Array.isArray(results[1].value)
            ? results[1].value
            : [],
        );
      } else {
        setTripError(
          'Your trips could not be loaded. Please try refreshing the page.',
        );
      }
    } catch (error) {
      if (cancelled) return;

      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong while loading your dashboard.';

      setPageError(message);
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setPageError('');
      setBookingError('');
      setTripError('');

      try {
        const token = localStorage.getItem('ethio_token');

        if (!token) {
          navigate('/login', { replace: true });
          return;
        }

        const currentUser = await api<User>('/auth/me');

        if (!active) return;

        setUser(currentUser);

        if (currentUser.role === 'ADMIN') {
          navigate('/admin', { replace: true });
          return;
        }

        if (currentUser.role === 'PROVIDER') {
          navigate('/provider', { replace: true });
          return;
        }

        const results = await Promise.allSettled([
          getBookings(),
          api<Trip[]>('/trips'),
        ]);

        if (!active) return;

        if (results[0].status === 'fulfilled') {
          setBookings(
            Array.isArray(results[0].value)
              ? (results[0].value as Booking[])
              : [],
          );
        } else {
          setBookingError(
            'Your bookings could not be loaded. Please try refreshing the page.',
          );
        }

        if (results[1].status === 'fulfilled') {
          setTrips(
            Array.isArray(results[1].value)
              ? results[1].value
              : [],
          );
        } else {
          setTripError(
            'Your trips could not be loaded. Please try refreshing the page.',
          );
        }
      } catch (error) {
        if (!active) return;

        setPageError(
          error instanceof Error
            ? error.message
            : 'Something went wrong while loading your dashboard.',
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [navigate]);

  const logout = () => {
    localStorage.removeItem('ethio_token');
    navigate('/login', { replace: true });
  };

  const now = new Date();

  const upcomingBookings = bookings.filter((booking) => {
    const date = new Date(booking.date);

    return (
      !Number.isNaN(date.getTime()) &&
      date >= now &&
      (booking.status === 'PENDING' || booking.status === 'CONFIRMED')
    );
  });

  const pendingBookings = bookings.filter(
    (booking) => booking.status === 'PENDING',
  );

  const confirmedBookings = bookings.filter(
    (booking) => booking.status === 'CONFIRMED',
  );

  const recentBookings = [...bookings]
    .sort((a, b) => {
      const dateA = new Date(a.createdAt || a.date).getTime();
      const dateB = new Date(b.createdAt || b.date).getTime();

      return dateB - dateA;
    })
    .slice(0, 5);

  if (loading) {
    return (
      <main className="section">
        <div className="container">
          <div className="card" style={{ padding: 36, textAlign: 'center' }}>
            <RefreshCw
              size={28}
              className="spin"
              style={{ margin: '0 auto 14px' }}
            />
            <h2>Preparing your travel dashboard</h2>
            <p className="muted">
              Loading your trips and booking information...
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="section">
      <div className="container">
        <div
          className="dashboard-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            flexWrap: 'wrap',
            marginBottom: 28,
          }}
        >
          <div>
            <span className="pill">
              <Compass size={14} />
              TRAVELER WORKSPACE
            </span>

            <h1 style={{ marginTop: 14 }}>
              Welcome back, {getDisplayName(user)}!
            </h1>

            <p className="muted">
              Manage your travel plans, booking requests, and destinations in
              one place.
            </p>
          </div>

          <button className="btn secondary" onClick={logout}>
            <LogOut size={16} />
            Log out
          </button>
        </div>

        {pageError && (
          <div
            className="notice"
            role="alert"
            style={{ marginBottom: 24 }}
          >
            <AlertCircle size={20} />
            <div>
              <strong>Unable to load your dashboard</strong>
              <p>{pageError}</p>
              <button
                className="btn secondary"
                onClick={() => window.location.reload()}
                style={{ marginTop: 10 }}
              >
                <RefreshCw size={15} />
                Try again
              </button>
            </div>
          </div>
        )}

        <section
          className="stats"
          aria-label="Travel summary"
          style={{ marginBottom: 32 }}
        >
          <div className="stat">
            <CalendarDays size={22} color="var(--green)" />
            <strong>{trips.length}</strong>
            <small>My trips</small>
          </div>

          <div className="stat">
            <Clock3 size={22} color="var(--green)" />
            <strong>{upcomingBookings.length}</strong>
            <small>Upcoming bookings</small>
          </div>

          <div className="stat">
            <AlertCircle size={22} color="var(--green)" />
            <strong>{pendingBookings.length}</strong>
            <small>Awaiting response</small>
          </div>

          <div className="stat">
            <CheckCircle2 size={22} color="var(--green)" />
            <strong>{confirmedBookings.length}</strong>
            <small>Confirmed bookings</small>
          </div>
        </section>

        <section className="section compact">
          <div className="section-head">
            <div>
              <h2>My trips</h2>
              <p className="muted">
                Your saved travel plans and planned destinations.
              </p>
            </div>

            <Link className="btn primary" to="/trips">
              Manage trips <ArrowRight size={15} />
            </Link>
          </div>

          {tripError && (
            <div className="notice" role="alert">
              <AlertCircle size={18} />
              <p>{tripError}</p>
            </div>
          )}

          {!tripError && trips.length === 0 && (
            <div className="empty">
              <Compass
                size={34}
                color="var(--green)"
                style={{ marginBottom: 12 }}
              />

              <h3>No trips planned yet</h3>

              <p className="muted">
                Create a trip, choose destinations, and arrange your itinerary
                by day. Your saved trips will appear here.
              </p>

              <Link className="btn primary" to="/trips">
                Create your first trip <ArrowRight size={16} />
              </Link>
            </div>
          )}

          {!tripError && trips.length > 0 && (
            <>
              <div className="grid">
                {trips.slice(0, 3).map((trip) => {
                  const stops = Array.isArray(trip.stops)
                    ? trip.stops
                    : [];

                  const destinationNames = stops
                    .map((stop) => stop.destination?.name)
                    .filter(
                      (name): name is string => Boolean(name),
                    );

                  const plannedDays = new Set(
                    stops.map((stop) => stop.day),
                  ).size;

                  return (
                    <article className="card" key={trip.id}>
                      <div className="card-body">
                        <span className="pill">
                          <Route size={14} />
                          SAVED TRIP
                        </span>

                        <h3 style={{ marginTop: 14 }}>{trip.name}</h3>

                        <p className="muted">
                          {stops.length} planned{' '}
                          {stops.length === 1
                            ? 'destination'
                            : 'destinations'}{' '}
                          · {plannedDays} planned{' '}
                          {plannedDays === 1 ? 'day' : 'days'}
                        </p>

                        {(trip.startDate || trip.endDate) && (
                          <p
                            className="muted"
                            style={{ marginTop: 8 }}
                          >
                            <CalendarCheck
                              size={14}
                              style={{
                                display: 'inline',
                                verticalAlign: 'middle',
                                marginRight: 5,
                              }}
                            />
                            {formatDate(trip.startDate)}
                            {trip.endDate
                              ? ` – ${formatDate(trip.endDate)}`
                              : ''}
                          </p>
                        )}

                        <div
                          style={{
                            padding: 14,
                            borderRadius: 12,
                            background: 'rgba(43,105,77,.07)',
                            margin: '16px 0',
                          }}
                        >
                          <span className="muted">Planned budget</span>

                          <strong
                            style={{
                              display: 'block',
                              marginTop: 5,
                              color: 'var(--green)',
                              fontSize: 20,
                            }}
                          >
                            {formatETB(trip.budget)}
                          </strong>
                        </div>

                        {destinationNames.length > 0 ? (
                          <div style={{ marginBottom: 16 }}>
                            <strong style={{ fontSize: 13 }}>
                              Destinations
                            </strong>

                            <p
                              className="muted"
                              style={{ marginTop: 6 }}
                            >
                              {destinationNames.slice(0, 3).join(' · ')}
                              {destinationNames.length > 3 ? ' · …' : ''}
                            </p>
                          </div>
                        ) : (
                          <p className="muted">
                            Add destinations to start building this
                            itinerary.
                          </p>
                        )}

                        <Link
                          to="/trips"
                          className="btn"
                          style={{ width: '100%' }}
                        >
                          Open trip planner <ArrowRight size={15} />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>

              {trips.length > 3 && (
                <div
                  style={{
                    marginTop: 18,
                    textAlign: 'center',
                  }}
                >
                  <Link className="btn secondary" to="/trips">
                    View all {trips.length} trips
                  </Link>
                </div>
              )}
            </>
          )}
        </section>

        <section className="section compact">
          <div className="section-head">
            <div>
              <h2>Your travel workspace</h2>
              <p className="muted">
                Continue planning your next Ethiopian adventure.
              </p>
            </div>
          </div>

          <div className="grid">
            <Link
              to="/explore"
              className="card"
              style={{ textDecoration: 'none' }}
            >
              <div className="card-body">
                <Compass size={28} color="var(--green)" />
                <h3 style={{ marginTop: 14 }}>Explore destinations</h3>
                <p className="muted">
                  Discover places to visit across Ethiopia.
                </p>
                <span className="btn" style={{ marginTop: 14 }}>
                  Explore <ArrowRight size={15} />
                </span>
              </div>
            </Link>

            <Link
              to="/map"
              className="card"
              style={{ textDecoration: 'none' }}
            >
              <div className="card-body">
                <MapPinned size={28} color="var(--green)" />
                <h3 style={{ marginTop: 14 }}>Explore the map</h3>
                <p className="muted">
                  Find destinations and plan where to go.
                </p>
                <span className="btn" style={{ marginTop: 14 }}>
                  Open map <ArrowRight size={15} />
                </span>
              </div>
            </Link>

            <Link
              to="/services"
              className="card"
              style={{ textDecoration: 'none' }}
            >
              <div className="card-body">
                <Plane size={28} color="var(--green)" />
                <h3 style={{ marginTop: 14 }}>Find travel services</h3>
                <p className="muted">
                  Browse available guides, hotels, restaurants, and activities.
                </p>
                <span className="btn" style={{ marginTop: 14 }}>
                  Browse services <ArrowRight size={15} />
                </span>
              </div>
            </Link>

            <Link
              to="/trips"
              className="card"
              style={{ textDecoration: 'none' }}
            >
              <div className="card-body">
                <CalendarDays size={28} color="var(--green)" />
                <h3 style={{ marginTop: 14 }}>Plan an itinerary</h3>
                <p className="muted">
                  Organize destinations into a day-by-day travel plan.
                </p>
                <span className="btn" style={{ marginTop: 14 }}>
                  Plan a trip <ArrowRight size={15} />
                </span>
              </div>
            </Link>

            <Link
              to="/notifications"
              className="card"
              style={{ textDecoration: 'none' }}
            >
              <div className="card-body">
                <CalendarCheck size={28} color="var(--green)" />
                <h3 style={{ marginTop: 14 }}>Notifications</h3>
                <p className="muted">
                  Check updates about your travel activity and bookings.
                </p>
                <span className="btn" style={{ marginTop: 14 }}>
                  View notifications <ArrowRight size={15} />
                </span>
              </div>
            </Link>

            <Link
              to="/explore"
              className="card"
              style={{ textDecoration: 'none' }}
            >
              <div className="card-body">
                <Heart size={28} color="var(--green)" />
                <h3 style={{ marginTop: 14 }}>Discover favorites</h3>
                <p className="muted">
                  Find destinations you may want to save for a future trip.
                </p>
                <span className="btn" style={{ marginTop: 14 }}>
                  Find destinations <ArrowRight size={15} />
                </span>
              </div>
            </Link>
          </div>
        </section>

        <section className="section compact">
          <div className="section-head">
            <div>
              <h2>My bookings</h2>
              <p className="muted">
                Review your service requests and their current status.
              </p>
            </div>

            <Link className="btn secondary" to="/services">
              Find services <ArrowRight size={15} />
            </Link>
          </div>

          {bookingError && (
            <div className="notice" role="alert">
              <AlertCircle size={18} />
              <p>{bookingError}</p>
            </div>
          )}

          {!bookingError && bookings.length === 0 && (
            <div className="empty">
              <Bookmark
                size={34}
                color="var(--green)"
                style={{ marginBottom: 12 }}
              />

              <h3>No bookings yet</h3>

              <p className="muted">
                When you request a hotel, guide, restaurant, or activity,
                your bookings will appear here.
              </p>

              <Link className="btn primary" to="/services">
                Find a service <ArrowRight size={16} />
              </Link>
            </div>
          )}

          {!bookingError && bookings.length > 0 && (
            <div
              className="card"
              style={{
                overflowX: 'auto',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  minWidth: 600,
                }}
              >
                <thead>
                  <tr>
                    <th style={tableHeaderStyle}>Service</th>
                    <th style={tableHeaderStyle}>Date</th>
                    <th style={tableHeaderStyle}>Guests</th>
                    <th style={tableHeaderStyle}>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentBookings.map((booking) => (
                    <tr key={booking.id}>
                      <td style={tableCellStyle}>
                        <strong>
                          {booking.provider?.name || 'Travel service'}
                        </strong>
                        {booking.provider?.type && (
                          <div
                            className="muted"
                            style={{
                              fontSize: 12,
                              marginTop: 4,
                            }}
                          >
                            {booking.provider.type}
                          </div>
                        )}
                      </td>

                      <td style={tableCellStyle}>
                        {formatDateTime(booking.date)}
                      </td>

                      <td style={tableCellStyle}>
                        {booking.guests}
                      </td>

                      <td style={tableCellStyle}>
                        <span
                          className={`status ${getStatusClass(booking.status)}`}
                          style={{
                            display: 'inline-block',
                            textTransform: 'capitalize',
                          }}
                        >
                          {booking.status.toLowerCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {bookings.length > recentBookings.length && (
                <div
                  style={{
                    padding: 16,
                    borderTop: '1px solid var(--border, #e5e7eb)',
                    textAlign: 'center',
                  }}
                >
                  <span className="muted">
                    Showing the {recentBookings.length} most recent bookings.
                  </span>
                </div>
              )}
            </div>
          )}
        </section>

        <section
          className="notice"
          style={{
            marginTop: 28,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 14,
          }}
        >
          <CheckCircle2 size={22} color="var(--green)" />

          <div>
            <h3 style={{ marginBottom: 6 }}>Travel with confidence</h3>
            <p className="muted">
              Check your booking status before making final arrangements.
              A pending booking means the service provider has not yet
              confirmed your request.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

const tableHeaderStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '16px 18px',
  fontSize: 13,
  fontWeight: 600,
  borderBottom: '1px solid var(--border, #e5e7eb)',
  whiteSpace: 'nowrap',
};

const tableCellStyle: React.CSSProperties = {
  padding: '16px 18px',
  borderBottom: '1px solid var(--border, #e5e7eb)',
  fontSize: 14,
  verticalAlign: 'middle',
};