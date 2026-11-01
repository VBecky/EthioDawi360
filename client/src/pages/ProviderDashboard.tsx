
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getProviderDashboard } from '../lib/api';
import {
  CalendarCheck,
  CheckCircle2,
  Clock3,
  LogOut,
  Settings,
  Star,
  Users,
  ArrowRight,
  BedDouble,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
} from 'lucide-react';

type RoomForm = {
  name: string;
  description: string;
  pricePerNight: string;
  maxAdults: string;
  maxChildren: string;
  totalRooms: string;
  amenities: string;
  isActive: boolean;
};

const emptyRoom: RoomForm = {
  name: '',
  description: '',
  pricePerNight: '',
  maxAdults: '2',
  maxChildren: '0',
  totalRooms: '1',
  amenities: '',
  isActive: true,
};

export default function ProviderDashboard() {
  const [u, setU] = useState<any>();
  const [d, setD] = useState<any>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [roomError, setRoomError] = useState('');
  const [roomSuccess, setRoomSuccess] = useState('');
  const [savingRoom, setSavingRoom] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [roomForm, setRoomForm] = useState<RoomForm>(emptyRoom);

  const nav = useNavigate();

  const loadDashboard = async () => {
    const data = await getProviderDashboard();
    setD(data);
    return data;
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const user = await api<any>('/auth/me');

        if (user.role !== 'PROVIDER') {
          nav('/dashboard');
          return;
        }

        const data = await getProviderDashboard();

        if (active) {
          setU(user);
          setD(data);
        }
      } catch {
        nav('/login');
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [nav]);

  const logout = () => {
    localStorage.removeItem('ethio_token');
    nav('/');
  };

  const isHotel = d?.provider?.type === 'HOTEL';
  const rooms = d?.provider?.roomTypes || [];

  const updateRoomField = (
    field: keyof RoomForm,
    value: string | boolean,
  ) => {
    setRoomForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const openNewRoomForm = () => {
    setEditingRoomId(null);
    setRoomForm(emptyRoom);
    setRoomError('');
    setRoomSuccess('');
    setShowRoomForm(true);
  };

  const openEditRoomForm = (room: any) => {
    setEditingRoomId(room.id);
    setRoomForm({
      name: room.name || '',
      description: room.description || '',
      pricePerNight: String(room.pricePerNight ?? ''),
      maxAdults: String(room.maxAdults ?? 2),
      maxChildren: String(room.maxChildren ?? 0),
      totalRooms: String(room.totalRooms ?? 1),
      amenities: (room.amenities || []).join(', '),
      isActive: room.isActive,
    });
    setRoomError('');
    setRoomSuccess('');
    setShowRoomForm(true);
  };

  const saveRoom = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRoomError('');
    setRoomSuccess('');

    const pricePerNight = Number(roomForm.pricePerNight);
    const maxAdults = Number(roomForm.maxAdults);
    const maxChildren = Number(roomForm.maxChildren);
    const totalRooms = Number(roomForm.totalRooms);

    if (
      !roomForm.name.trim() ||
      !Number.isInteger(pricePerNight) ||
      pricePerNight < 1 ||
      !Number.isInteger(maxAdults) ||
      maxAdults < 1 ||
      !Number.isInteger(maxChildren) ||
      maxChildren < 0 ||
      !Number.isInteger(totalRooms) ||
      totalRooms < 1
    ) {
      setRoomError('Please enter valid room details and numbers.');
      return;
    }

    const payload = {
      name: roomForm.name.trim(),
      description: roomForm.description.trim(),
      pricePerNight,
      maxAdults,
      maxChildren,
      totalRooms,
      amenities: roomForm.amenities
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      isActive: roomForm.isActive,
    };

    setSavingRoom(true);

    try {
      if (editingRoomId) {
        await api(`/providers/mine/rooms/${editingRoomId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setRoomSuccess('Room type updated successfully.');
      } else {
        await api('/providers/mine/rooms', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setRoomSuccess('Room type added successfully.');
      }

      await loadDashboard();
      setShowRoomForm(false);
      setEditingRoomId(null);
      setRoomForm(emptyRoom);
    } catch (e) {
      setRoomError(
        e instanceof Error ? e.message : 'Could not save the room type.',
      );
    } finally {
      setSavingRoom(false);
    }
  };

  const deactivateRoom = async (room: any) => {
    const confirmed = window.confirm(
      `Deactivate "${room.name}"? It will no longer be available to new customers.`,
    );

    if (!confirmed) return;

    setRoomError('');
    setRoomSuccess('');

    try {
      await api(`/providers/mine/rooms/${room.id}`, {
        method: 'DELETE',
      });

      await loadDashboard();
      setRoomSuccess(`${room.name} has been deactivated.`);
    } catch (e) {
      setRoomError(
        e instanceof Error ? e.message : 'Could not deactivate this room.',
      );
    }
  };

  const updateBookingStatus = async (
    bookingId: string,
    status: 'CONFIRMED' | 'REJECTED',
  ) => {
    setError('');

    try {
      await api(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });

      await loadDashboard();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not update the booking.',
      );
    }
  };

  if (loading) {
    return (
      <main className="section">
        <div className="container">
          <p className="muted">Loading provider dashboard...</p>
        </div>
      </main>
    );
  }

  if (!d?.provider) {
    return (
      <main className="section">
        <div className="container">
          <div className="notice">
            <h3>No provider profile found</h3>
            <p className="muted">
              Your account does not currently have a linked provider profile.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="dashboard">
      <aside className="side">
        <Link
          to="/"
          className="logo"
          style={{ color: '#fff', marginBottom: 25 }}
        >
          <span className="logo-mark">✦</span>
          EthioDawi360
        </Link>

        <div className="side-title">Business</div>
        <Link className="active" to="/provider">
          Overview
        </Link>
        <Link to="/services">
          <Users size={17} />
          My service
        </Link>
        <Link to="/provider">
          <CalendarCheck size={17} />
          Requests
        </Link>

        <div className="side-title">Account</div>
        <button type="button">
          <Settings size={17} />
          Settings
        </button>
        <button type="button" onClick={logout}>
          <LogOut size={17} />
          Sign out
        </button>
      </aside>

      <main className="main">
        <div className="toolbar">
          <div>
            <span className="pill">PROVIDER PORTAL</span>
            <h1 className="page-title">
              Welcome{u?.name ? `, ${u.name.split(' ')[0]}` : ''}.
            </h1>
            <p className="muted">
              Manage your service, requests and customer experience.
            </p>
          </div>

          <Link className="btn primary" to="/services">
            View marketplace <ArrowRight size={16} />
          </Link>
        </div>

        {error && (
          <div className="notice" role="alert" style={{ marginBottom: 18 }}>
            {error}
          </div>
        )}

        <div className="stats">
          <div className="stat">
            <strong>{d?.provider?.name ? '1' : '0'}</strong>
            <small>Active service</small>
          </div>

          <div className="stat">
            <strong>{d?.pending ?? 0}</strong>
            <small>Pending requests</small>
          </div>

          <div className="stat">
            <strong>{d?.confirmed ?? 0}</strong>
            <small>Confirmed</small>
          </div>

          <div className="stat">
            <strong>{d?.provider?.rating ?? '—'}</strong>
            <small>
              Rating <Star size={12} fill="currentColor" />
            </small>
          </div>
        </div>

        {isHotel && (
          <section className="section compact">
            <div className="section-head">
              <div>
                <span className="pill">
                  <BedDouble size={14} /> HOTEL MANAGEMENT
                </span>
                <h2>Room management</h2>
                <p className="muted">
                  Manage room types, prices, guest capacity and room inventory.
                </p>
              </div>

              <button
                type="button"
                className="btn primary"
                onClick={openNewRoomForm}
              >
                <Plus size={17} />
                Add room type
              </button>
            </div>

            {roomError && (
              <div className="notice" role="alert" style={{ marginBottom: 16 }}>
                {roomError}
              </div>
            )}

            {roomSuccess && (
              <div className="notice" style={{ marginBottom: 16 }}>
                {roomSuccess}
              </div>
            )}

            {showRoomForm && (
              <div className="card" style={{ padding: 24, marginBottom: 22 }}>
                <div className="toolbar">
                  <div>
                    <h3>{editingRoomId ? 'Edit room type' : 'Add a room type'}</h3>
                    <p className="muted">
                      Enter the details customers will see when booking.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn outline"
                    onClick={() => {
                      setShowRoomForm(false);
                      setEditingRoomId(null);
                      setRoomError('');
                    }}
                  >
                    <X size={16} /> Close
                  </button>
                </div>

                <form className="form" onSubmit={saveRoom}>
                  <label>
                    Room name
                    <input
                      value={roomForm.name}
                      onChange={(e) => updateRoomField('name', e.target.value)}
                      placeholder="e.g. Standard Double Room"
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </label>

                  <label>
                    Description
                    <textarea
                      rows={3}
                      value={roomForm.description}
                      onChange={(e) =>
                        updateRoomField('description', e.target.value)
                      }
                      placeholder="Describe the room and what guests can expect."
                      maxLength={1000}
                    />
                  </label>

                  <div className="grid" style={{ gap: 14 }}>
                    <label>
                      Price per night (ETB)
                      <input
                        type="number"
                        min="1"
                        max="10000000"
                        step="1"
                        value={roomForm.pricePerNight}
                        onChange={(e) =>
                          updateRoomField('pricePerNight', e.target.value)
                        }
                        placeholder="2000"
                        required
                      />
                    </label>

                    <label>
                      Total rooms of this type
                      <input
                        type="number"
                        min="1"
                        max="10000"
                        step="1"
                        value={roomForm.totalRooms}
                        onChange={(e) =>
                          updateRoomField('totalRooms', e.target.value)
                        }
                        required
                      />
                    </label>

                    <label>
                      Maximum adults
                      <input
                        type="number"
                        min="1"
                        max="30"
                        step="1"
                        value={roomForm.maxAdults}
                        onChange={(e) =>
                          updateRoomField('maxAdults', e.target.value)
                        }
                        required
                      />
                    </label>

                    <label>
                      Maximum children
                      <input
                        type="number"
                        min="0"
                        max="30"
                        step="1"
                        value={roomForm.maxChildren}
                        onChange={(e) =>
                          updateRoomField('maxChildren', e.target.value)
                        }
                        required
                      />
                    </label>
                  </div>

                  <label>
                    Amenities
                    <input
                      value={roomForm.amenities}
                      onChange={(e) =>
                        updateRoomField('amenities', e.target.value)
                      }
                      placeholder="Wi-Fi, Private bathroom, TV, Breakfast"
                    />
                    <small className="muted">
                      Separate amenities with commas.
                    </small>
                  </label>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={roomForm.isActive}
                      onChange={(e) =>
                        updateRoomField('isActive', e.target.checked)
                      }
                    />
                    Available for new bookings
                  </label>

                  <div className="toolbar">
                    <button
                      type="submit"
                      className="btn primary"
                      disabled={savingRoom}
                    >
                      <Save size={16} />
                      {savingRoom
                        ? 'Saving...'
                        : editingRoomId
                          ? 'Save changes'
                          : 'Create room type'}
                    </button>

                    <button
                      type="button"
                      className="btn outline"
                      onClick={() => {
                        setShowRoomForm(false);
                        setEditingRoomId(null);
                        setRoomForm(emptyRoom);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {!rooms.length ? (
              <div className="empty">
                <BedDouble color="var(--green)" size={30} />
                <h3>No room types added yet</h3>
                <p className="muted">
                  Add your first room type so travelers can see your
                  accommodation options.
                </p>
                <button
                  type="button"
                  className="btn primary"
                  onClick={openNewRoomForm}
                >
                  <Plus size={16} /> Add your first room
                </button>
              </div>
            ) : (
              <div className="card">
                <div className="card-body">
                  {rooms.map((room: any) => (
                    <div
                      className="list-row"
                      key={room.id}
                      style={{ alignItems: 'flex-start' }}
                    >
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 9,
                            flexWrap: 'wrap',
                          }}
                        >
                          <strong>{room.name}</strong>
                          <span
                            className={`status ${
                              room.isActive ? 'confirmed' : 'cancelled'
                            }`}
                          >
                            {room.isActive ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                        </div>

                        {room.description && (
                          <p className="muted">{room.description}</p>
                        )}

                        <div className="muted">
                          <strong>
                            ETB {Number(room.pricePerNight).toLocaleString()}
                          </strong>{' '}
                          / night
                        </div>

                        <div className="muted">
                          {room.totalRooms} rooms · {room.maxAdults} adults ·{' '}
                          {room.maxChildren} children
                        </div>

                        {!!room.amenities?.length && (
                          <div className="muted">
                            {room.amenities.join(' · ')}
                          </div>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <button
                          type="button"
                          className="btn outline"
                          onClick={() => openEditRoomForm(room)}
                        >
                          <Pencil size={15} /> Edit
                        </button>

                        {room.isActive && (
                          <button
                            type="button"
                            className="btn outline"
                            onClick={() => deactivateRoom(room)}
                          >
                            <Trash2 size={15} /> Deactivate
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section className="section compact">
          <div className="section-head">
            <div>
              <h2>Request inbox</h2>
              <p className="muted">
                Respond quickly so travelers know what to expect.
              </p>
            </div>
          </div>

          {!d?.bookings?.length ? (
            <div className="empty">
              <Clock3 color="var(--green)" />
              <h3>No booking requests yet</h3>
              <p className="muted">
                New traveler requests will appear here.
              </p>
            </div>
          ) : (
            <div className="card">
              <div className="card-body">
                {d.bookings.map((x: any) => (
                  <div className="list-row" key={x.id}>
                    <div>
                      <strong>{x.user.name}</strong>
                      <div className="muted">
                        {x.checkIn && x.checkOut
                          ? `${new Date(x.checkIn).toLocaleDateString()} – ${new Date(x.checkOut).toLocaleDateString()}`
                          : new Date(x.date).toLocaleString()}{' '}
                        · {x.guests} guests
                        {x.rooms > 1 ? ` · ${x.rooms} rooms` : ''}
                      </div>
                      {x.roomType && (
                        <div className="muted">{x.roomType.name}</div>
                      )}
                      {x.note && <div className="muted">“{x.note}”</div>}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className={`status ${x.status.toLowerCase()}`}>
                        {x.status}
                      </span>

                      {x.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            className="btn primary"
                            onClick={() =>
                              updateBookingStatus(x.id, 'CONFIRMED')
                            }
                          >
                            <CheckCircle2 size={15} /> Accept
                          </button>

                          <button
                            type="button"
                            className="btn outline"
                            onClick={() =>
                              updateBookingStatus(x.id, 'REJECTED')
                            }
                          >
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
