
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Users, FileText, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';

function localDateTimeMin() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export default function Book() {
  const { id } = useParams();
  const nav = useNavigate();

  const [date, setDate] = useState('');
  const [guests, setGuests] = useState(2);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async () => {
    setError('');

    if (!localStorage.getItem('ethio_token')) {
      nav('/login');
      return;
    }

    if (!id) {
      setError('The service provider could not be identified. Please return to the services page and try again.');
      return;
    }

    if (!date) {
      setError('Please select your preferred date and time.');
      return;
    }

    const selectedDate = new Date(date);

    if (Number.isNaN(selectedDate.getTime()) || selectedDate.getTime() <= Date.now()) {
      setError('Please choose a valid date and time in the future.');
      return;
    }

    if (!Number.isInteger(guests) || guests < 1 || guests > 30) {
      setError('Choose between 1 and 30 guests.');
      return;
    }

    setLoading(true);

    try {
      await api('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          providerId: id,
          date: selectedDate.toISOString(),
          guests,
          note: note.trim() || undefined,
        }),
      });

      setDone(true);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'We could not submit your booking. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 760 }}>
        <span className="pill">
          <CalendarDays size={14} /> BOOKING REQUEST
        </span>

        <h2>Plan your experience</h2>
        <p className="muted">
          Choose your preferred date, tell the provider what you need, and
          submit your request for review.
        </p>

        {error && (
          <div className="notice" role="alert" style={{ marginBottom: 18 }}>
            {error}
          </div>
        )}

        {done ? (
          <div className="card" style={{ padding: 28 }}>
            <div className="notice">
              <h3>Booking request submitted</h3>
              <p>
                Your request has been saved. You can check its current status
                from your dashboard.
              </p>
            </div>

            <div className="toolbar" style={{ marginTop: 20 }}>
              <button
                className="btn primary"
                onClick={() => nav('/dashboard')}
              >
                View my bookings <ArrowRight size={16} />
              </button>

              <button
                className="btn"
                onClick={() => nav('/services')}
              >
                Explore services
              </button>
            </div>
          </div>
        ) : (
          <section className="card" style={{ padding: 28 }}>
            <div className="form">
              <label>
                Preferred date and time
                <input
                  type="datetime-local"
                  value={date}
                  min={localDateTimeMin()}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>

              <label>
                <Users size={15} /> Number of guests
                <input
                  type="number"
                  min="1"
                  max="30"
                  step="1"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  required
                />
              </label>

              <label>
                <FileText size={15} /> Note for the provider
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tell the provider about your plans, requirements, or questions..."
                />
                <span className="muted">
                  {note.length}/1000 characters
                </span>
              </label>

              <button
                className="btn primary"
                onClick={submit}
                disabled={loading}
              >
                {loading ? 'Submitting request…' : 'Send booking request'}
                {!loading && <ArrowRight size={16} />}
              </button>

              <p className="muted">
                Your request starts as pending. The provider must review it
                before it can be confirmed.
              </p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
