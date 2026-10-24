import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Compass,
  MapPinned,
  Plus,
  Route,
  Search,
  Sparkles,
  Trash2,
  Wallet,
  X,
  LoaderCircle,
  Plane,
} from 'lucide-react';
import { api, getDestinations } from '../lib/api';

type Destination = {
  id: string;
  name: string;
  region: string;
  category: string;
  imageUrl?: string;
};

type TripStop = {
  id: string;
  day: number;
  position: number;
  destination: Destination;
};

type Trip = {
  id: string;
  name: string;
  budget: number;
  stops: TripStop[];
};

const formatETB = (amount: number) =>
  `${(amount || 0).toLocaleString()} ETB`;

export default function Trips() {
  const [loggedIn, setLoggedIn] = useState(
    () => Boolean(localStorage.getItem('ethio_token'))
  );

  const [trips, setTrips] = useState<Trip[]>([]);
  const [places, setPlaces] = useState<Destination[]>([]);
  const [activeTripId, setActiveTripId] = useState('');

  const [tripName, setTripName] = useState('Ethiopia Adventure');
  const [budget, setBudget] = useState(15000);
  const [selectedPlace, setSelectedPlace] = useState('');
  const [selectedDay, setSelectedDay] = useState(1);
  const [destinationSearch, setDestinationSearch] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const activeTrip = trips.find((trip) => trip.id === activeTripId)
    ?? trips[0];

  const stops = Array.isArray(activeTrip?.stops)
    ? activeTrip.stops
    : [];

  const maxDay = Math.max(1, ...stops.map((stop) => stop.day || 1));

  const dayStops = useMemo(
    () =>
      stops
        .filter((stop) => stop.day === selectedDay)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
    [stops, selectedDay]
  );

  const filteredPlaces = useMemo(() => {
    const query = destinationSearch.trim().toLowerCase();

    return places.filter((place) => {
      if (!query) return true;

      return [
        place.name,
        place.region,
        place.category,
      ].some((value) => value?.toLowerCase().includes(query));
    });
  }, [places, destinationSearch]);

  const load = useCallback(async (preferredTripId?: string) => {
    if (!localStorage.getItem('ethio_token')) {
      setLoggedIn(false);
      setTrips([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [tripData, destinationData] = await Promise.all([
        api<Trip[]>('/trips'),
        getDestinations(),
      ]);

      const nextTrips = Array.isArray(tripData) ? tripData : [];
      const nextPlaces = Array.isArray(destinationData)
        ? destinationData
        : [];

      setTrips(nextTrips);
      setPlaces(nextPlaces);
      setLoggedIn(true);

      setActiveTripId((previousId) => {
        const wantedId = preferredTripId || previousId;

        if (wantedId && nextTrips.some((trip) => trip.id === wantedId)) {
          return wantedId;
        }

        return nextTrips[0]?.id ?? '';
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Unable to load your travel plans.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loggedIn) {
      void load();
    } else {
      setLoading(false);
    }
  }, [loggedIn, load]);

  // Update the view when the token changes in another browser tab.
  useEffect(() => {
    const checkAuthentication = () => {
      const authenticated = Boolean(
        localStorage.getItem('ethio_token')
      );

      setLoggedIn(authenticated);

      if (authenticated) {
        void load();
      } else {
        setTrips([]);
        setActiveTripId('');
        setLoading(false);
      }
    };

    window.addEventListener('storage', checkAuthentication);

    return () => {
      window.removeEventListener('storage', checkAuthentication);
    };
  }, [load]);

  const createTrip = async () => {
    setError('');
    setSuccess('');

    if (!tripName.trim()) {
      setError('Please enter a name for your trip.');
      return;
    }

    if (!Number.isFinite(budget) || budget < 0) {
      setError('Please enter a valid budget.');
      return;
    }

    setSaving(true);

    try {
      const result = await api<any>('/trips', {
        method: 'POST',
        body: JSON.stringify({
          name: tripName.trim(),
          budget,
        }),
      });

      // Support either a trip object or an object containing "trip".
      const createdTripId = result?.id ?? result?.trip?.id;

      await load(createdTripId);

      setSuccess('Your trip has been created.');
      setShowCreateForm(false);
      setTripName('Ethiopia Adventure');
      setBudget(15000);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Unable to create your trip.'
      );
    } finally {
      setSaving(false);
    }
  };

  const addDestination = async () => {
    if (!activeTrip || !selectedPlace) {
      setError('Choose a destination first.');
      return;
    }

    if (!Number.isInteger(selectedDay) || selectedDay < 1) {
      setError('Choose a valid trip day.');
      return;
    }

    setError('');
    setSuccess('');
    setAdding(true);

    try {
      const position = stops.filter(
        (stop) => stop.day === selectedDay
      ).length;

      await api(`/trips/${activeTrip.id}/stops`, {
        method: 'POST',
        body: JSON.stringify({
          destinationId: selectedPlace,
          day: selectedDay,
          position,
        }),
      });

      setSelectedPlace('');
      setSuccess('Destination added to your itinerary.');

      await load(activeTrip.id);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Unable to add this destination.'
      );
    } finally {
      setAdding(false);
    }
  };

  const removeStop = async (stopId: string) => {
    if (!activeTrip) return;

    setError('');
    setSuccess('');
    setRemovingId(stopId);

    try {
      await api(`/trips/${activeTrip.id}/stops/${stopId}`, {
        method: 'DELETE',
      });

      setSuccess('Destination removed from your itinerary.');
      await load(activeTrip.id);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Unable to remove this destination.'
      );
    } finally {
      setRemovingId('');
    }
  };

  const dismissMessages = () => {
    setError('');
    setSuccess('');
  };

  // PUBLIC VIEW
  if (!loggedIn) {
    return (
      <main className="section">
        <div className="container">
          <section
            style={{
              minHeight: 420,
              display: 'flex',
              alignItems: 'center',
              overflow: 'hidden',
              borderRadius: 24,
              marginBottom: 38,
              color: 'white',
              background:
                'linear-gradient(90deg, rgba(12,39,30,.94), rgba(12,39,30,.48)), url(https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=1800&q=85) center/cover',
            }}
          >
            <div
              style={{
                padding: 'clamp(26px, 6vw, 66px)',
                maxWidth: 760,
              }}
            >
              <span
                className="pill"
                style={{
                  color: 'white',
                  borderColor: 'rgba(255,255,255,.35)',
                  background: 'rgba(255,255,255,.12)',
                }}
              >
                <Sparkles size={14} />
                YOUR NEXT ADVENTURE
              </span>

              <h1
                style={{
                  color: 'white',
                  fontSize: 'clamp(2.3rem, 5vw, 4.4rem)',
                  lineHeight: 1.08,
                  margin: '22px 0',
                }}
              >
                Discover Ethiopia.
                <br />
                Plan your journey.
              </h1>

              <p
                style={{
                  maxWidth: 570,
                  fontSize: 17,
                  lineHeight: 1.8,
                  color: 'rgba(255,255,255,.88)',
                  marginBottom: 28,
                }}
              >
                Turn the places you dream of visiting into an organized
                travel plan. Explore destinations, arrange each day,
                and keep your budget in view.
              </p>

              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <Link
                  to="/login"
                  className="btn primary"
                  style={{
                    background: 'var(--gold, #d6a84f)',
                    color: '#173a2b',
                    border: 'none',
                  }}
                >
                  Start planning <ArrowRight size={17} />
                </Link>

                <Link
                  to="/explore"
                  className="btn"
                  style={{
                    color: 'white',
                    borderColor: 'rgba(255,255,255,.5)',
                    background: 'rgba(255,255,255,.1)',
                  }}
                >
                  Explore destinations <Compass size={17} />
                </Link>
              </div>

              <p
                style={{
                  marginTop: 20,
                  fontSize: 13,
                  color: 'rgba(255,255,255,.76)',
                }}
              >
                Sign in to save and manage your own trips.
              </p>
            </div>
          </section>

          <div className="section-head">
            <div>
              <span className="pill">
                <Route size={14} /> SIMPLE TRIP PLANNING
              </span>
              <h2 style={{ marginTop: 14 }}>
                Your journey, your way.
              </h2>
              <p className="muted">
                Plan your trip in three simple steps.
              </p>
            </div>
          </div>

          <div className="grid">
            {[
              {
                number: '01',
                title: 'Discover places',
                description:
                  'Find historic landmarks, natural wonders and cultural destinations.',
                icon: <Compass size={24} />,
                link: '/explore',
                button: 'Explore Ethiopia',
              },
              {
                number: '02',
                title: 'Build your itinerary',
                description:
                  'Organize the destinations you want to visit, day by day.',
                icon: <CalendarDays size={24} />,
                link: '/login',
                button: 'Plan your days',
              },
              {
                number: '03',
                title: 'Keep your budget in view',
                description:
                  'Set a travel budget in Ethiopian birr and keep your plan organized.',
                icon: <Wallet size={24} />,
                link: '/login',
                button: 'Get started',
              },
            ].map((item) => (
              <article className="card" key={item.number}>
                <div className="card-body">
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      display: 'grid',
                      placeItems: 'center',
                      background: 'rgba(43,105,77,.12)',
                      color: 'var(--green)',
                      marginBottom: 18,
                    }}
                  >
                    {item.icon}
                  </div>

                  <span className="muted">{item.number}</span>
                  <h3>{item.title}</h3>
                  <p className="muted">{item.description}</p>

                  <Link to={item.link} className="btn">
                    {item.button} <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <section
            className="notice"
            style={{
              marginTop: 28,
              padding: 26,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 18,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h3 style={{ marginTop: 0 }}>
                Your next adventure is waiting.
              </h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                Sign in to create your first personalized itinerary.
              </p>
            </div>

            <Link to="/login" className="btn primary">
              Sign in <ArrowRight size={16} />
            </Link>
          </section>
        </div>
      </main>
    );
  }

  // AUTHENTICATED VIEW
  if (loading) {
    return (
      <main className="section">
        <div className="container">
          <div
            className="empty"
            style={{
              padding: 60,
              display: 'grid',
              justifyItems: 'center',
              gap: 12,
            }}
          >
            <LoaderCircle size={30} />
            <h3>Loading your travel plans...</h3>
            <p className="muted">
              Getting your trips and destinations ready.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="section">
      <div className="container">
        {/* Page heading and primary action */}
        <div
          className="section-head"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 18,
          }}
        >
          <div>
            <span className="pill">
              <Compass size={14} /> YOUR TRAVEL DASHBOARD
            </span>
            <h2 style={{ marginTop: 14 }}>
              Where will you go next?
            </h2>
            <p className="muted">
              Your journeys, destinations and daily plans in one place.
            </p>
          </div>

          <button
            className="btn primary"
            onClick={() => {
              dismissMessages();
              setShowCreateForm((value) => !value);
            }}
          >
            {showCreateForm ? <X size={17} /> : <Plus size={17} />}
            {showCreateForm ? 'Cancel' : 'Create a trip'}
          </button>
        </div>

        {/* Feedback messages */}
        {(error || success) && (
          <div
            className="notice"
            role={error ? 'alert' : 'status'}
            style={{
              marginBottom: 20,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {error ? <X size={18} /> : <CheckCircle2 size={18} />}
              {error || success}
            </span>

            <button
              className="icon-btn"
              aria-label="Dismiss message"
              onClick={dismissMessages}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Create trip panel */}
        {showCreateForm && (
          <section
            className="card"
            style={{ padding: 26, marginBottom: 24 }}
          >
            <span className="pill">
              <Plus size={14} /> NEW JOURNEY
            </span>

            <h3 style={{ marginTop: 16 }}>Create a new trip</h3>
            <p className="muted">
              Give your trip a name and set an initial budget.
            </p>

            <div
              className="form"
              style={{
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                alignItems: 'end',
                marginTop: 20,
              }}
            >
              <label>
                Trip name
                <input
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                  placeholder="e.g. Northern Ethiopia Adventure"
                  maxLength={100}
                />
              </label>

              <label>
                Budget (ETB)
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                />
              </label>

              <button
                className="btn primary"
                onClick={() => void createTrip()}
                disabled={saving}
              >
                {saving ? (
                  <LoaderCircle size={16} />
                ) : (
                  <Plus size={16} />
                )}
                {saving ? 'Creating...' : 'Create trip'}
              </button>
            </div>
          </section>
        )}

        {/* Empty state */}
        {trips.length === 0 ? (
          <section
            className="card"
            style={{
              padding: 'clamp(28px, 6vw, 56px)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                margin: '0 auto 20px',
                borderRadius: 20,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(43,105,77,.11)',
                color: 'var(--green)',
              }}
            >
              <Plane size={32} />
            </div>

            <h2>Your first adventure starts here.</h2>
            <p
              className="muted"
              style={{
                maxWidth: 500,
                margin: '0 auto 24px',
                lineHeight: 1.8,
              }}
            >
              You haven't created a trip yet. Start by naming your
              journey and setting a budget. You can add destinations next.
            </p>

            <button
              className="btn primary"
              onClick={() => setShowCreateForm(true)}
            >
              <Plus size={17} /> Create my first trip
            </button>

            <div style={{ marginTop: 18 }}>
              <Link to="/explore" className="btn">
                Browse destinations <ArrowRight size={15} />
              </Link>
            </div>
          </section>
        ) : (
          <>
            {/* Trip switcher */}
            <section
              className="card"
              style={{ padding: 20, marginBottom: 24 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  marginBottom: 16,
                }}
              >
                <div>
                  <h3 style={{ margin: 0 }}>Your trips</h3>
                  <p className="muted" style={{ margin: '5px 0 0' }}>
                    Select a journey to manage its itinerary.
                  </p>
                </div>

                <span className="pill">
                  {trips.length} {trips.length === 1 ? 'trip' : 'trips'}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                  gap: 12,
                }}
              >
                {trips.map((trip) => {
                  const selected = trip.id === activeTrip?.id;
                  const tripStops = Array.isArray(trip.stops)
                    ? trip.stops.length
                    : 0;

                  return (
                    <button
                      key={trip.id}
                      type="button"
                      onClick={() => {
                        setActiveTripId(trip.id);
                        setSelectedDay(1);
                        dismissMessages();
                      }}
                      aria-pressed={selected}
                      style={{
                        textAlign: 'left',
                        padding: 18,
                        borderRadius: 14,
                        cursor: 'pointer',
                        border: selected
                          ? '2px solid var(--green, #2b694d)'
                          : '1px solid var(--border, #e3e7df)',
                        background: selected
                          ? 'rgba(43,105,77,.08)'
                          : 'var(--card, white)',
                        color: 'inherit',
                        transition: 'border-color .2s, background .2s',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <Route size={20} color="var(--green)" />
                        {selected && (
                          <CheckCircle2
                            size={18}
                            color="var(--green)"
                          />
                        )}
                      </div>

                      <h4 style={{ margin: '14px 0 6px' }}>
                        {trip.name}
                      </h4>

                      <p
                        className="muted"
                        style={{ fontSize: 13, margin: 0 }}
                      >
                        {tripStops} planned{' '}
                        {tripStops === 1 ? 'stop' : 'stops'}
                      </p>

                      <strong
                        style={{
                          display: 'block',
                          marginTop: 12,
                          color: 'var(--green)',
                        }}
                      >
                        {formatETB(trip.budget)}
                      </strong>
                    </button>
                  );
                })}
              </div>
            </section>

            {activeTrip && (
              <>
                {/* Selected trip summary */}
                <section
                  className="card"
                  style={{
                    padding: 'clamp(22px, 4vw, 32px)',
                    marginBottom: 24,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 20,
                    }}
                  >
                    <div>
                      <span className="pill">
                        <Check size={14} /> SELECTED TRIP
                      </span>

                      <h2 style={{ margin: '14px 0 8px' }}>
                        {activeTrip.name}
                      </h2>

                      <p className="muted" style={{ margin: 0 }}>
                        Your itinerary is ready to plan.
                      </p>
                    </div>

                    <div
                      style={{
                        minWidth: 175,
                        padding: 18,
                        borderRadius: 16,
                        background: 'rgba(43,105,77,.09)',
                      }}
                    >
                      <div
                        className="muted"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 7,
                          fontSize: 13,
                        }}
                      >
                        <Wallet size={16} /> Trip budget
                      </div>

                      <strong
                        style={{
                          display: 'block',
                          marginTop: 8,
                          color: 'var(--green)',
                          fontSize: 22,
                        }}
                      >
                        {formatETB(activeTrip.budget)}
                      </strong>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(130px, 1fr))',
                      gap: 12,
                      marginTop: 26,
                    }}
                  >
                    {[
                      {
                        label: 'Destinations',
                        value: stops.length,
                        icon: <MapPinned size={19} />,
                      },
                      {
                        label: 'Planned days',
                        value: new Set(stops.map((stop) => stop.day)).size,
                        icon: <CalendarDays size={19} />,
                      },
                      {
                        label: 'Trip budget',
                        value: formatETB(activeTrip.budget),
                        icon: <Wallet size={19} />,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        style={{
                          padding: 16,
                          borderRadius: 14,
                          border: '1px solid var(--border, #e3e7df)',
                        }}
                      >
                        <div
                          className="muted"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 12,
                          }}
                        >
                          {stat.icon}
                          {stat.label}
                        </div>

                        <strong
                          style={{
                            display: 'block',
                            marginTop: 10,
                            fontSize: 18,
                          }}
                        >
                          {stat.value}
                        </strong>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Interactive itinerary planner */}
                <section
                  className="card"
                  style={{ padding: 'clamp(20px, 4vw, 30px)' }}
                >
                  <div style={{ marginBottom: 24 }}>
                    <span className="pill">
                      <CalendarDays size={14} /> DAY-BY-DAY PLANNER
                    </span>

                    <h2 style={{ margin: '14px 0 8px' }}>
                      Build your itinerary
                    </h2>

                    <p className="muted" style={{ margin: 0 }}>
                      Select a day, then add the places you want to visit.
                    </p>
                  </div>

                  {/* Day selector */}
                  <div
                    style={{
                      display: 'flex',
                      gap: 9,
                      overflowX: 'auto',
                      paddingBottom: 10,
                      marginBottom: 22,
                    }}
                  >
                    {Array.from(
                      { length: Math.max(maxDay, selectedDay) },
                      (_, index) => index + 1
                    ).map((day) => {
                      const count = stops.filter(
                        (stop) => stop.day === day
                      ).length;

                      const selected = selectedDay === day;

                      return (
                        <button
                          type="button"
                          key={day}
                          onClick={() => setSelectedDay(day)}
                          aria-pressed={selected}
                          style={{
                            flex: '0 0 auto',
                            minWidth: 90,
                            padding: '13px 16px',
                            borderRadius: 12,
                            cursor: 'pointer',
                            color: selected ? 'white' : 'inherit',
                            background: selected
                              ? 'var(--green, #2b694d)'
                              : 'var(--card, white)',
                            border: selected
                              ? '1px solid var(--green, #2b694d)'
                              : '1px solid var(--border, #e3e7df)',
                          }}
                        >
                          <strong style={{ display: 'block' }}>
                            Day {day}
                          </strong>
                          <span
                            style={{
                              display: 'block',
                              marginTop: 4,
                              fontSize: 12,
                              opacity: 0.8,
                            }}
                          >
                            {count} {count === 1 ? 'stop' : 'stops'}
                          </span>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setSelectedDay(maxDay + 1);
                      }}
                      style={{ flex: '0 0 auto' }}
                    >
                      <Plus size={15} /> Add day
                    </button>
                  </div>

                  {/* Destination search and selection */}
                  <div
                    style={{
                      padding: 20,
                      borderRadius: 16,
                      background: 'rgba(43,105,77,.055)',
                      marginBottom: 26,
                    }}
                  >
                    <h3 style={{ marginTop: 0 }}>
                      Add a destination to Day {selectedDay}
                    </h3>

                    <label
                      style={{
                        display: 'block',
                        marginBottom: 12,
                      }}
                    >
                      Search destinations
                      <div style={{ position: 'relative', marginTop: 7 }}>
                        <Search
                          size={17}
                          style={{
                            position: 'absolute',
                            left: 13,
                            top: '50%',
                            transform: 'translateY(-50%)',
                            opacity: 0.6,
                          }}
                        />

                        <input
                          value={destinationSearch}
                          onChange={(e) =>
                            setDestinationSearch(e.target.value)
                          }
                          placeholder="Search by place, region or category..."
                          style={{ paddingLeft: 40, width: '100%' }}
                        />
                      </div>
                    </label>

                    <div
                      className="form"
                      style={{
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                        alignItems: 'end',
                      }}
                    >
                      <label>
                        Choose destination
                        <select
                          value={selectedPlace}
                          onChange={(e) =>
                            setSelectedPlace(e.target.value)
                          }
                        >
                          <option value="">
                            {filteredPlaces.length
                              ? 'Select a destination...'
                              : 'No matching destinations'}
                          </option>

                          {filteredPlaces.map((place) => (
                            <option key={place.id} value={place.id}>
                              {place.name} — {place.region}
                            </option>
                          ))}
                        </select>
                      </label>

                      <button
                        type="button"
                        className="btn primary"
                        onClick={() => void addDestination()}
                        disabled={!selectedPlace || adding}
                      >
                        {adding ? (
                          <LoaderCircle size={16} />
                        ) : (
                          <Plus size={17} />
                        )}
                        {adding ? 'Adding...' : 'Add to itinerary'}
                      </button>
                    </div>

                    {places.length === 0 && (
                      <p className="muted" style={{ marginBottom: 0 }}>
                        No destinations were returned by the API. Check
                        that your destinations endpoint has data.
                      </p>
                    )}
                  </div>

                  {/* Selected day's itinerary */}
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <h3 style={{ margin: 0 }}>
                        Day {selectedDay} itinerary
                      </h3>

                      <span className="pill">
                        {dayStops.length}{' '}
                        {dayStops.length === 1 ? 'destination' : 'destinations'}
                      </span>
                    </div>

                    {dayStops.length === 0 ? (
                      <div
                        style={{
                          textAlign: 'center',
                          padding: '34px 16px',
                          marginTop: 18,
                          borderRadius: 16,
                          border: '1px dashed var(--border, #dce2d8)',
                        }}
                      >
                        <CalendarDays
                          size={34}
                          color="var(--green)"
                        />

                        <h3 style={{ marginBottom: 8 }}>
                          This day is still open
                        </h3>

                        <p className="muted">
                          Search for a destination above and add it to
                          your Day {selectedDay} plan.
                        </p>

                        <Link to="/explore" className="btn">
                          Explore places <ArrowRight size={15} />
                        </Link>
                      </div>
                    ) : (
                      <div style={{ marginTop: 14 }}>
                        {dayStops.map((stop, index) => (
                          <div
                            key={stop.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 14,
                              padding: '16px 0',
                              borderBottom:
                                '1px solid var(--border, #e3e7df)',
                            }}
                          >
                            <div
                              style={{
                                flexShrink: 0,
                                width: 42,
                                height: 42,
                                display: 'grid',
                                placeItems: 'center',
                                borderRadius: 13,
                                background: 'rgba(43,105,77,.11)',
                                color: 'var(--green)',
                                fontWeight: 700,
                              }}
                            >
                              {index + 1}
                            </div>

                            <div style={{ flex: 1, minWidth: 0 }}>
                              <strong>
                                {stop.destination?.name ?? 'Destination'}
                              </strong>

                              <p
                                className="muted"
                                style={{ margin: '5px 0 0', fontSize: 13 }}
                              >
                                {stop.destination?.region ?? ''}
                                {stop.destination?.category
                                  ? ` · ${stop.destination.category}`
                                  : ''}
                              </p>
                            </div>

                            <button
                              type="button"
                              className="icon-btn"
                              title="Remove destination"
                              aria-label={`Remove ${
                                stop.destination?.name ?? 'destination'
                              }`}
                              disabled={removingId === stop.id}
                              onClick={() => void removeStop(stop.id)}
                            >
                              {removingId === stop.id ? (
                                <LoaderCircle size={17} />
                              ) : (
                                <Trash2 size={17} />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                {/* Navigation shortcuts */}
                <section
                  className="notice"
                  style={{
                    padding: 24,
                    marginTop: 24,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 18,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', gap: 14 }}>
                    <MapPinned size={26} />

                    <div>
                      <h3 style={{ margin: '0 0 6px' }}>
                        Ready to discover more?
                      </h3>
                      <p className="muted" style={{ margin: 0 }}>
                        Explore more places or use the map to plan where
                        your journey takes you.
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <Link to="/explore" className="btn">
                      <Compass size={16} /> Explore
                    </Link>

                    <Link to="/map" className="btn primary">
                      Open map <ArrowRight size={16} />
                    </Link>
                  </div>
                </section>
              </>
            )}
          </>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginTop: 28,
          }}
        >
          <Link to="/services" className="btn">
            Discover travel services <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </main>
  );
}
