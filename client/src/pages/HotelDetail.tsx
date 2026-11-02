
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Star,
  Users,
  BedDouble,
  Wifi,
  Car,
  Coffee,
  ShieldCheck,
  CalendarDays,
  LoaderCircle,
  CheckCircle2,
} from 'lucide-react';

const API = 'http://localhost:4000/api';
const TOKEN_KEY = 'ethio_token';

type RoomType = {
  id: string;
  name: string;
  description?: string | null;
  pricePerNight: number;
  maxAdults: number;
  maxChildren: number;
  totalRooms: number;
  amenities: string[];
  isActive: boolean;
  availableRooms?: number | null;
};

type Hotel = {
  id: string;
  name: string;
  type: string;
  description?: string | null;
  region?: string | null;
  imageUrl?: string | null;
  rating?: number | null;
  priceFrom?: number | null;
  destination?: {
    name: string;
    region?: string | null;
  } | null;
  roomTypes: RoomType[];
};

type Review = {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  user: {
    name: string;
  };
};

type ReviewResponse = {
  reviews: Review[];
  rating: number;
  reviewCount: number;
};

const imageUrl = (value?: string | null) => {
  if (!value) return '';
  if (value.startsWith('http')) return value;
  return `http://localhost:4000${value.startsWith('/') ? '' : '/'}${value}`;
};

const money = (value: number) =>
  new Intl.NumberFormat('en-ET', {
    maximumFractionDigits: 0,
  }).format(value);

const today = () => {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export default function HotelDetail() {
  const { id } = useParams();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [reviews, setReviews] = useState<ReviewResponse>({
    reviews: [],
    rating: 0,
    reviewCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState(1);
  const [selectedRoom, setSelectedRoom] = useState('');

  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  const [availabilitySearched, setAvailabilitySearched] = useState(false);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    const loadHotel = async () => {
      setLoading(true);
      setError('');

      try {
        const [hotelResponse, reviewResponse] = await Promise.all([
          fetch(`${API}/providers/${id}`),
          fetch(`${API}/reviews/providers/${id}`),
        ]);

        if (!hotelResponse.ok) {
          throw new Error('Could not find this hotel.');
        }

        const hotelData = await hotelResponse.json();

        if (hotelData.type !== 'HOTEL') {
          throw new Error('This provider is not a hotel.');
        }

        const reviewData = reviewResponse.ok
          ? await reviewResponse.json()
          : { reviews: [], rating: 0, reviewCount: 0 };

        if (!cancelled) {
          setHotel(hotelData);
          setReviews(reviewData);
          setSelectedRoom(hotelData.roomTypes?.[0]?.id ?? '');
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load this hotel.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadHotel();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 0;

    const start = new Date(`${checkIn}T00:00:00`);
    const end = new Date(`${checkOut}T00:00:00`);

    return Math.max(
      0,
      Math.round((end.getTime() - start.getTime()) / 86400000)
    );
  }, [checkIn, checkOut]);

  const selectedRoomType = hotel?.roomTypes.find(
    (room) => room.id === selectedRoom
  );

  const estimatedTotal =
    (selectedRoomType?.pricePerNight ?? 0) * nights * rooms;

  const searchAvailability = async () => {
    if (!checkIn || !checkOut || nights < 1) {
      setBookingMessage('Choose valid check-in and check-out dates.');
      return;
    }

    if (new Date(`${checkIn}T00:00:00`) < new Date(`${today()}T00:00:00`)) {
      setBookingMessage('Check-in cannot be in the past.');
      return;
    }

    try {
      const params = new URLSearchParams({
        type: 'HOTEL',
        checkIn,
        checkOut,
        adults: String(adults),
        children: String(children),
        rooms: String(rooms),
      });

      const response = await fetch(`${API}/providers?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Could not check room availability.');
      }

      const results: Hotel[] = await response.json();
      const currentHotel = results.find((item) => item.id === hotel?.id);

      if (!currentHotel) {
        setAvailabilitySearched(true);
        setBookingMessage('This hotel has no matching rooms for your dates and guests.');
        return;
      }

      setHotel(currentHotel);

      const firstAvailable = currentHotel.roomTypes?.find(
        (room) =>
          room.availableRooms == null || room.availableRooms >= rooms
      );

      setSelectedRoom(firstAvailable?.id ?? '');
      setAvailabilitySearched(true);
      setBookingMessage(
        firstAvailable
          ? 'Availability checked. Select a room to continue.'
          : 'No suitable rooms are available for these dates.'
      );
    } catch (err) {
      setBookingMessage(
        err instanceof Error ? err.message : 'Availability check failed.'
      );
    }
  };

  const submitBooking = async () => {
    setBookingMessage('');

    if (!localStorage.getItem(TOKEN_KEY)) {
      setBookingMessage('Please log in before making a reservation.');
      return;
    }

    if (!checkIn || !checkOut || nights < 1 || !selectedRoomType) {
      setBookingMessage('Select your dates and an available room first.');
      return;
    }

    if (
      selectedRoomType.availableRooms !== null &&
      selectedRoomType.availableRooms !== undefined &&
      selectedRoomType.availableRooms < rooms
    ) {
      setBookingMessage('Not enough rooms are available.');
      return;
    }

    setBookingLoading(true);

    try {
      const response = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}`,
        },
        body: JSON.stringify({
          providerId: hotel!.id,
          roomTypeId: selectedRoom,
          checkIn,
          checkOut,
          adults,
          children,
          rooms,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Reservation could not be submitted.');
      }

      setBookingMessage(
        'Reservation request submitted successfully. You can follow its status in your dashboard.'
      );
    } catch (err) {
      setBookingMessage(
        err instanceof Error ? err.message : 'Reservation failed.'
      );
    } finally {
      setBookingLoading(false);
    }
  };

  const submitReview = async () => {
    setReviewMessage('');

    if (!localStorage.getItem(TOKEN_KEY)) {
      setReviewMessage('Please log in to submit a review.');
      return;
    }

    if (reviewBody.trim().length < 5) {
      setReviewMessage('Your review must contain at least 5 characters.');
      return;
    }

    setReviewLoading(true);

    try {
      const response = await fetch(`${API}/reviews/providers/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}`,
        },
        body: JSON.stringify({
          rating: reviewRating,
          body: reviewBody.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Could not submit your review.');
      }

      setReviewMessage('Your review was saved.');
      setReviewBody('');

      const refreshed = await fetch(`${API}/reviews/providers/${id}`);
      if (refreshed.ok) {
        setReviews(await refreshed.json());
      }
    } catch (err) {
      setReviewMessage(
        err instanceof Error ? err.message : 'Review submission failed.'
      );
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.center}>
        <LoaderCircle className="spin" size={30} />
        <p>Loading hotel...</p>
      </div>
    );
  }

  if (error || !hotel) {
    return (
      <div style={styles.center}>
        <h2>Hotel unavailable</h2>
        <p>{error || 'We could not load this hotel.'}</p>
        <Link to="/services" style={styles.backLink}>
          <ArrowLeft size={17} /> Back to hotels
        </Link>
      </div>
    );
  }

  const heroImage = imageUrl(hotel.imageUrl);

  return (
    <main style={styles.page}>
      <div style={styles.container}>
        <Link to="/services" style={styles.backLink}>
          <ArrowLeft size={17} /> Back to hotels
        </Link>

        <section style={styles.hero}>
          {heroImage ? (
            <img
              src={heroImage}
              alt={hotel.name}
              style={styles.heroImage}
            />
          ) : (
            <div style={styles.imagePlaceholder}>Hotel image unavailable</div>
          )}

          <div style={styles.heroOverlay}>
            <span style={styles.hotelTag}>HOTEL</span>
            <h1>{hotel.name}</h1>
            <p>
              <MapPin size={17} />
              {hotel.destination?.name || hotel.region || 'Ethiopia'}
            </p>
            <div style={styles.rating}>
              <Star size={18} fill="#f5b942" color="#f5b942" />
              <strong>{reviews.rating.toFixed(1)}</strong>
              <span>({reviews.reviewCount} reviews)</span>
            </div>
          </div>
        </section>

        <div style={styles.columns}>
          <div>
            <section style={styles.section}>
              <h2>About this hotel</h2>
              <p style={styles.description}>
                {hotel.description || 'More information about this hotel will be available soon.'}
              </p>
            </section>

            <section style={styles.section}>
              <h2>Facilities and services</h2>
              <div style={styles.facilities}>
                <div style={styles.facility}>
                  <Wifi size={20} /> Wi-Fi
                </div>
                <div style={styles.facility}>
                  <Car size={20} /> Parking
                </div>
                <div style={styles.facility}>
                  <Coffee size={20} /> Restaurant
                </div>
                <div style={styles.facility}>
                  <ShieldCheck size={20} /> Guest support
                </div>
              </div>
              <p style={styles.hint}>
                These are general facility placeholders. We'll connect this
                section to actual hotel-managed facilities next.
              </p>
            </section>

            <section style={styles.section}>
              <h2>Choose your room</h2>

              {hotel.roomTypes.length === 0 ? (
                <p>No rooms have been added to this hotel yet.</p>
              ) : (
                <div style={styles.roomList}>
                  {hotel.roomTypes.map((room) => {
                    const isSelected = selectedRoom === room.id;

                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setSelectedRoom(room.id)}
                        style={{
                          ...styles.roomCard,
                          ...(isSelected ? styles.selectedRoom : {}),
                        }}
                      >
                        <div style={styles.roomTop}>
                          <div>
                            <h3>{room.name}</h3>
                            <p>{room.description || 'Comfortable accommodation for your stay.'}</p>
                          </div>
                          {isSelected && (
                            <CheckCircle2 color="#23835c" size={23} />
                          )}
                        </div>

                        <div style={styles.roomFacts}>
                          <span><Users size={15} /> Up to {room.maxAdults} adults</span>
                          <span><BedDouble size={15} /> {room.maxChildren} children</span>
                        </div>

                        {room.amenities?.length > 0 && (
                          <div style={styles.amenities}>
                            {room.amenities.map((amenity) => (
                              <span key={amenity}>{amenity}</span>
                            ))}
                          </div>
                        )}

                        <div style={styles.roomPrice}>
                          <strong>ETB {money(room.pricePerNight)}</strong>
                          <span>per room / night</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <section style={styles.section}>
              <h2>Location</h2>
              <p style={styles.description}>
                <MapPin size={17} style={{ verticalAlign: 'middle' }} />{' '}
                {hotel.destination?.name || hotel.region || 'Ethiopia'}
              </p>
              <p style={styles.hint}>
                A map and directions will be added when the hotel's exact
                location coordinates are available.
              </p>
            </section>

            <section style={styles.section}>
              <h2>Guest reviews</h2>

              <div style={styles.reviewSummary}>
                <strong>{reviews.rating.toFixed(1)}</strong>
                <div>
                  <div style={styles.stars}>
                    {[1, 2, 3, 4, 5].map((number) => (
                      <Star
                        key={number}
                        size={17}
                        fill={number <= Math.round(reviews.rating) ? '#f5b942' : 'none'}
                        color="#f5b942"
                      />
                    ))}
                  </div>
                  <span>{reviews.reviewCount} reviews</span>
                </div>
              </div>

              {reviews.reviews.length === 0 ? (
                <p>No reviews yet. Be the first guest to review this hotel.</p>
              ) : (
                <div style={styles.reviewList}>
                  {reviews.reviews.map((review) => (
                    <article key={review.id} style={styles.reviewCard}>
                      <div style={styles.reviewHeader}>
                        <strong>{review.user.name}</strong>
                        <span>
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div style={styles.stars}>
                        {[1, 2, 3, 4, 5].map((number) => (
                          <Star
                            key={number}
                            size={15}
                            fill={number <= review.rating ? '#f5b942' : 'none'}
                            color="#f5b942"
                          />
                        ))}
                      </div>
                      <p>{review.body}</p>
                    </article>
                  ))}
                </div>
              )}

              <div style={styles.reviewForm}>
                <h3>Write a review</h3>
                <p style={styles.hint}>
                  Only guests with completed bookings can submit a hotel review.
                </p>

                <label style={styles.label}>Your rating</label>
                <div style={styles.ratingPicker}>
                  {[1, 2, 3, 4, 5].map((number) => (
                    <button
                      type="button"
                      key={number}
                      onClick={() => setReviewRating(number)}
                      aria-label={`Rate ${number} stars`}
                      style={styles.starButton}
                    >
                      <Star
                        size={25}
                        fill={number <= reviewRating ? '#f5b942' : 'none'}
                        color="#f5b942"
                      />
                    </button>
                  ))}
                </div>

                <textarea
                  value={reviewBody}
                  onChange={(event) => setReviewBody(event.target.value)}
                  placeholder="Share your experience..."
                  rows={4}
                  style={styles.textarea}
                />

                <button
                  type="button"
                  onClick={submitReview}
                  disabled={reviewLoading}
                  style={styles.primaryButton}
                >
                  {reviewLoading ? 'Submitting...' : 'Submit review'}
                </button>

                {reviewMessage && <p style={styles.message}>{reviewMessage}</p>}
              </div>
            </section>
          </div>

          <aside style={styles.bookingCard}>
            <h2>Reserve your stay</h2>
            <p style={styles.hint}>Choose your dates and guests.</p>

            <label style={styles.label}>Check-in</label>
            <div style={styles.inputWrap}>
              <CalendarDays size={17} />
              <input
                type="date"
                min={today()}
                value={checkIn}
                onChange={(event) => {
                  setCheckIn(event.target.value);
                  setAvailabilitySearched(false);
                }}
                style={styles.input}
              />
            </div>

            <label style={styles.label}>Check-out</label>
            <div style={styles.inputWrap}>
              <CalendarDays size={17} />
              <input
                type="date"
                min={checkIn || today()}
                value={checkOut}
                onChange={(event) => {
                  setCheckOut(event.target.value);
                  setAvailabilitySearched(false);
                }}
                style={styles.input}
              />
            </div>

            <label style={styles.label}>Adults</label>
            <input
              type="number"
              min={1}
              max={30}
              value={adults}
              onChange={(event) => setAdults(Math.max(1, Number(event.target.value)))}
              style={styles.numberInput}
            />

            <label style={styles.label}>Children</label>
            <input
              type="number"
              min={0}
              max={30}
              value={children}
              onChange={(event) => setChildren(Math.max(0, Number(event.target.value)))}
              style={styles.numberInput}
            />

            <label style={styles.label}>Rooms</label>
            <input
              type="number"
              min={1}
              max={10}
              value={rooms}
              onChange={(event) => setRooms(Math.min(10, Math.max(1, Number(event.target.value))))}
              style={styles.numberInput}
            />

            <button
              type="button"
              onClick={searchAvailability}
              style={styles.secondaryButton}
            >
              Check availability
            </button>

            {availabilitySearched && selectedRoomType && (
              <div style={styles.priceBreakdown}>
                <div>
                  <span>Stay</span>
                  <strong>{nights} nights</strong>
                </div>
                <div>
                  <span>Price per night</span>
                  <strong>ETB {money(selectedRoomType.pricePerNight)}</strong>
                </div>
                <div>
                  <span>Rooms</span>
                  <strong>{rooms}</strong>
                </div>
                <div style={styles.total}>
                  <span>Estimated total</span>
                  <strong>ETB {money(estimatedTotal)}</strong>
                </div>
                <p style={styles.hint}>
                  Final charges and payment will be confirmed by the hotel.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={submitBooking}
              disabled={bookingLoading || hotel.roomTypes.length === 0}
              style={styles.primaryButton}
            >
              {bookingLoading ? 'Submitting...' : 'Request reservation'}
            </button>

            {bookingMessage && (
              <p style={styles.message}>{bookingMessage}</p>
            )}

            <p style={styles.secureNote}>
              <ShieldCheck size={16} />
              Reservation request. Payment is not collected yet.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    background: '#f8f8f4',
    minHeight: '100vh',
    padding: '32px 20px 70px',
    color: '#24352d',
  },
  container: {
    maxWidth: 1180,
    margin: '0 auto',
  },
  center: {
    minHeight: '60vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  backLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    color: '#287451',
    textDecoration: 'none',
    marginBottom: 20,
    fontWeight: 600,
  },
  hero: {
    height: 390,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    background: '#dce5dc',
    marginBottom: 30,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  imagePlaceholder: {
    height: '100%',
    display: 'grid',
    placeItems: 'center',
    color: '#637269',
  },
  heroOverlay: {
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(90deg, rgba(0,0,0,.72), rgba(0,0,0,.05))',
    color: 'white',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    padding: 36,
  },
  hotelTag: {
    background: '#e8b95d',
    color: '#25372d',
    padding: '6px 12px',
    borderRadius: 30,
    fontSize: 12,
    fontWeight: 800,
  },
  rating: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  columns: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) 340px',
    gap: 28,
    alignItems: 'start',
  },
  section: {
    background: 'white',
    border: '1px solid #e8ebe6',
    borderRadius: 16,
    padding: 24,
    marginBottom: 22,
  },
  description: {
    color: '#657269',
    lineHeight: 1.8,
  },
  facilities: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 16,
  },
  facility: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    color: '#3e5949',
  },
  hint: {
    color: '#7a877e',
    fontSize: 13,
    lineHeight: 1.6,
  },
  roomList: {
    display: 'grid',
    gap: 14,
  },
  roomCard: {
    width: '100%',
    textAlign: 'left',
    background: '#fff',
    border: '1px solid #e2e9e2',
    borderRadius: 13,
    padding: 18,
    cursor: 'pointer',
    color: '#24352d',
  },
  selectedRoom: {
    border: '2px solid #2d8059',
    background: '#f4faf5',
  },
  roomTop: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 12,
  },
  roomFacts: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 18,
    color: '#657269',
    fontSize: 13,
    marginTop: 12,
  },
  amenities: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  roomPrice: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 16,
  },
  reviewSummary: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  stars: {
    display: 'flex',
    gap: 3,
  },
  reviewList: {
    display: 'grid',
    gap: 12,
  },
  reviewCard: {
    borderTop: '1px solid #edf0eb',
    paddingTop: 16,
  },
  reviewHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 8,
  },
  reviewForm: {
    borderTop: '1px solid #edf0eb',
    marginTop: 24,
    paddingTop: 20,
  },
  ratingPicker: {
    display: 'flex',
    gap: 5,
    marginBottom: 12,
  },
  starButton: {
    border: 0,
    background: 'transparent',
    padding: 3,
    cursor: 'pointer',
  },
  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    border: '1px solid #dce3dc',
    borderRadius: 9,
    padding: 12,
    font: 'inherit',
    resize: 'vertical',
  },
  bookingCard: {
    position: 'sticky',
    top: 95,
    background: 'white',
    border: '1px solid #e5eae4',
    borderRadius: 16,
    padding: 22,
  },
  label: {
    display: 'block',
    fontSize: 13,
    fontWeight: 700,
    margin: '15px 0 7px',
  },
  inputWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    border: '1px solid #dce3dc',
    borderRadius: 9,
    padding: '0 10px',
  },
  input: {
    width: '100%',
    border: 0,
    outline: 0,
    padding: '12px 0',
    background: 'transparent',
    font: 'inherit',
  },
  numberInput: {
    width: '100%',
    boxSizing: 'border-box',
    padding: 11,
    border: '1px solid #dce3dc',
    borderRadius: 9,
    font: 'inherit',
  },
  primaryButton: {
    width: '100%',
    background: '#287451',
    color: 'white',
    border: 0,
    borderRadius: 9,
    padding: 13,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 14,
  },
  secondaryButton: {
    width: '100%',
    background: '#edf5ef',
    color: '#287451',
    border: '1px solid #c9dfce',
    borderRadius: 9,
    padding: 12,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 18,
  },
  priceBreakdown: {
    background: '#f6f8f4',
    borderRadius: 10,
    padding: 13,
    marginTop: 15,
  },
  total: {
    borderTop: '1px solid #dce3dc',
    paddingTop: 12,
    marginTop: 12,
    fontWeight: 800,
  },
  message: {
    color: '#287451',
    fontSize: 13,
    lineHeight: 1.5,
  },
  secureNote: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    color: '#748078',
    fontSize: 12,
    marginTop: 16,
  },
};

