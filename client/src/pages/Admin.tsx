
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  MapPinned,
  Users,
  ShieldCheck,
  CalendarCheck,
  Flag,
  LogOut,
  Settings,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  RefreshCw,
  Image as ImageIcon,
} from "lucide-react";
import { api } from "../lib/api";

type Destination = {
  id: string;
  name: string;
  slug: string;
  region: string;
  category: string;
  description: string;
  imageUrl: string;
  priceFrom: number;
  lat: number;
  lng: number;
  rating?: number;
  reviewCount?: number;
  bestTimeToVisit?: string | null;
  recommendedDuration?: string | null;
  entranceFee?: string | null;
  openingHours?: string | null;
  difficultyLevel?: string | null;
};

type DestinationForm = {
  name: string;
  slug: string;
  region: string;
  category: string;
  description: string;
  imageUrl: string;
  priceFrom: string;
  lat: string;
  lng: string;
  bestTimeToVisit: string;
  recommendedDuration: string;
  entranceFee: string;
  openingHours: string;
  difficultyLevel: string;
};

type Provider = {
  id: string;
  name: string;
  type: "GUIDE" | "HOTEL" | "RESTAURANT" | "ACTIVITY" | "TRANSPORT";
  region: string;
  description: string;
  imageUrl: string;
  priceFrom: number;
  verified: boolean;
  verificationNote?: string | null;
  owner?: {
    id: string;
    name: string;
    email: string;
  } | null;
};

type ProviderForm = {
  name: string;
  email: string;
  password: string;
  type: Provider["type"];
  region: string;
  description: string;
  imageUrl: string;
  priceFrom: string;
};

const emptyForm: DestinationForm = {
  name: "",
  slug: "",
  region: "",
  category: "",
  description: "",
  imageUrl: "",
  priceFrom: "0",
  lat: "",
  lng: "",
  bestTimeToVisit: "",
  recommendedDuration: "",
  entranceFee: "",
  openingHours: "",
  difficultyLevel: "",
};

const emptyProviderForm: ProviderForm = {
  name: "",
  email: "",
  password: "",
  type: "GUIDE",
  region: "",
  description: "",
  imageUrl: "",
  priceFrom: "0",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function Admin() {
  const navigate = useNavigate();

  const [stats, setStats] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);

  const [search, setSearch] = useState("");
  const [providerSearch, setProviderSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingProvider, setSavingProvider] = useState(false);

  const [editing, setEditing] = useState<Destination | null>(null);
  const [form, setForm] = useState<DestinationForm>({ ...emptyForm });
  const [providerForm, setProviderForm] = useState<ProviderForm>({
    ...emptyProviderForm,
  });

  const [showForm, setShowForm] = useState(false);
  const [showProviderForm, setShowProviderForm] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const user = await api<any>("/auth/me");

      if (user.role !== "ADMIN") {
        navigate("/dashboard");
        return;
      }

      const [
        nextStats,
        nextBookings,
        nextDestinations,
        nextProviders,
      ] = await Promise.all([
        api<any>("/admin/stats"),
        api<any[]>("/admin/bookings"),
        api<Destination[]>("/admin/destinations"),
        api<Provider[]>("/admin/providers"),
      ]);

      setStats(nextStats);
      setBookings(nextBookings);
      setDestinations(nextDestinations);
      setProviders(nextProviders);
    } catch (err) {
      const text =
        err instanceof Error ? err.message : "Unable to load admin data.";

      if (
        text.toLowerCase().includes("unauthorized") ||
        text.toLowerCase().includes("token") ||
        text.toLowerCase().includes("authentication")
      ) {
        localStorage.removeItem("ethio_token");
        navigate("/login");
        return;
      }

      setError(text);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function startAdd() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function startEdit(destination: Destination) {
    setEditing(destination);

    setForm({
      name: destination.name,
      slug: destination.slug,
      region: destination.region,
      category: destination.category,
      description: destination.description,
      imageUrl: destination.imageUrl,
      priceFrom: String(destination.priceFrom ?? 0),
      lat: String(destination.lat),
      lng: String(destination.lng),
      bestTimeToVisit: destination.bestTimeToVisit ?? "",
      recommendedDuration: destination.recommendedDuration ?? "",
      entranceFee: destination.entranceFee ?? "",
      openingHours: destination.openingHours ?? "",
      difficultyLevel: destination.difficultyLevel ?? "",
    });

    setError("");
    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm({ ...emptyForm });
  }

  function updateField(field: keyof DestinationForm, value: string) {
    setForm((previous) => {
      const next = { ...previous, [field]: value };

      if (field === "name" && !editing) {
        next.slug = slugify(value);
      }

      return next;
    });
  }

  async function saveDestination(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const priceFrom = Number(form.priceFrom);
    const lat = Number(form.lat);
    const lng = Number(form.lng);

    if (
      !Number.isFinite(priceFrom) ||
      priceFrom < 0 ||
      !Number.isInteger(priceFrom) ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      setError(
        "Enter a valid non-negative whole-number price and valid latitude/longitude.",
      );
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: slugify(form.slug),
      region: form.region.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
      priceFrom,
      lat,
      lng,
      bestTimeToVisit: form.bestTimeToVisit.trim(),
      recommendedDuration: form.recommendedDuration.trim(),
      entranceFee: form.entranceFee.trim(),
      openingHours: form.openingHours.trim(),
      difficultyLevel: form.difficultyLevel.trim(),
    };

    const wasEditing = Boolean(editing);

    try {
      if (editing) {
        await api<Destination>(
          `/admin/destinations/${encodeURIComponent(editing.id)}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          },
        );
      } else {
        await api<Destination>("/admin/destinations", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeForm();
      await loadData();

      setMessage(
        wasEditing
          ? "Destination updated successfully."
          : "Destination added successfully.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save the destination.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteDestination(destination: Destination) {
    const confirmed = window.confirm(
      `Delete "${destination.name}"?\n\nAssociated reviews and favorites will be deleted, and the destination will be removed from trip itineraries. This cannot be undone.`,
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await api<void>(
        `/admin/destinations/${encodeURIComponent(destination.id)}`,
        { method: "DELETE" },
      );

      setDestinations((previous) =>
        previous.filter((item) => item.id !== destination.id),
      );

      setMessage(`"${destination.name}" was deleted.`);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete the destination.",
      );
    }
  }

  function updateProviderField<K extends keyof ProviderForm>(
    field: K,
    value: ProviderForm[K],
  ) {
    setProviderForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openProviderForm() {
    setProviderForm({ ...emptyProviderForm });
    setError("");
    setMessage("");
    setShowProviderForm(true);
  }

  function closeProviderForm() {
    if (savingProvider) return;

    setShowProviderForm(false);
    setProviderForm({ ...emptyProviderForm });
  }

  async function createProviderAccount(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setSavingProvider(true);
    setError("");
    setMessage("");

    const priceFrom = Number(providerForm.priceFrom);

    if (
      !Number.isFinite(priceFrom) ||
      !Number.isInteger(priceFrom) ||
      priceFrom < 0
    ) {
      setError("Starting price must be a non-negative whole number.");
      setSavingProvider(false);
      return;
    }

    try {
      await api("/admin/providers", {
        method: "POST",
        body: JSON.stringify({
          name: providerForm.name.trim(),
          email: providerForm.email.trim().toLowerCase(),
          password: providerForm.password,
          type: providerForm.type,
          region: providerForm.region.trim(),
          description: providerForm.description.trim(),
          imageUrl: providerForm.imageUrl.trim(),
          priceFrom,
        }),
      });

      setShowProviderForm(false);
      setProviderForm({ ...emptyProviderForm });

      await loadData();

      setMessage(
        "Provider account created successfully. The provider can now sign in. Their profile remains unverified until approved.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create the provider account.",
      );
    } finally {
      setSavingProvider(false);
    }
  }

  function logout() {
    localStorage.removeItem("ethio_token");
    navigate("/");
  }

  const filteredDestinations = destinations.filter((destination) => {
    const query = search.toLowerCase().trim();

    return [
      destination.name,
      destination.region,
      destination.category,
      destination.slug,
    ].some((value) => value?.toLowerCase().includes(query));
  });

  const filteredProviders = providers.filter((provider) => {
    const query = providerSearch.toLowerCase().trim();

    return [
      provider.name,
      provider.owner?.email ?? "",
      provider.region,
      provider.type,
    ].some((value) => value.toLowerCase().includes(query));
  });

  return (
    <div className="dashboard">
      <aside className="side">
        <Link
          to="/"
          className="logo"
          style={{ color: "#fff", marginBottom: 25 }}
        >
          <span className="logo-mark">✦</span>
          EthioDawi360
        </Link>

        <div className="side-title">Platform</div>

        <Link className="active" to="/admin">
          <BarChart3 size={17} /> Overview
        </Link>

        <a href="#destinations">
          <MapPinned size={17} /> Destinations
        </a>

        <a href="#providers">
          <Users size={17} /> Providers
        </a>

        <a href="#bookings">
          <CalendarCheck size={17} /> Bookings
        </a>

        <a href="#bookings">
          <Flag size={17} /> Moderation
        </a>

        <div className="side-title">System</div>

        <button
          type="button"
          onClick={() =>
            setMessage("Admin settings are not implemented yet.")
          }
        >
          <Settings size={17} /> Settings
        </button>

        <button type="button" onClick={logout}>
          <LogOut size={17} /> Sign out
        </button>
      </aside>

      <main className="main">
        <div className="toolbar">
          <div>
            <span className="pill">ADMIN CONSOLE</span>
            <h1 className="page-title">Platform overview</h1>
            <p className="muted">
              Manage destinations, provider accounts, and tourism platform
              activity.
            </p>
          </div>

          <button
            className="btn secondary"
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="card"
            style={{ marginBottom: 16, color: "#b42318" }}
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="card"
            style={{ marginBottom: 16 }}
          >
            {message}
            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Dismiss message"
              style={{ float: "right" }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="stats">
          {[
            ["Users", stats?.users, Users],
            ["Destinations", stats?.destinations, MapPinned],
            ["Providers", stats?.providers, ShieldCheck],
            ["Bookings", stats?.bookings, CalendarCheck],
          ].map(([name, value, Icon]) => {
            const StatIcon = Icon as typeof Users;

            return (
              <div className="stat" key={String(name)}>
                <StatIcon size={19} color="var(--green)" />
                <strong>
                  {loading ? "…" : String(value ?? "—")}
                </strong>
                <small>{String(name)}</small>
              </div>
            );
          })}
        </div>

        {/* Destination management */}
        <section
          id="destinations"
          className="section compact"
          style={{ scrollMarginTop: 24 }}
        >
          <div className="section-head">
            <div>
              <h2>Destination management</h2>
              <p className="muted">
                Add, search, update and remove destination records.
              </p>
            </div>

            <button className="btn" type="button" onClick={startAdd}>
              <Plus size={16} /> Add destination
            </button>
          </div>

          <div className="card">
            <div
              style={{
                display: "flex",
                gap: 12,
                marginBottom: 18,
              }}
            >
              <Search
                size={19}
                style={{ flexShrink: 0, marginTop: 10 }}
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, region, category..."
                aria-label="Search destinations"
                style={{ width: "100%", minWidth: 0 }}
              />
            </div>

            {loading ? (
              <div className="empty">Loading destinations…</div>
            ) : filteredDestinations.length === 0 ? (
              <div className="empty">
                {search
                  ? "No destinations match your search."
                  : "No destinations found. Add your first destination."}
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    minWidth: 720,
                  }}
                >
                  <thead>
                    <tr style={{ textAlign: "left" }}>
                      <th style={{ padding: 12 }}>Destination</th>
                      <th style={{ padding: 12 }}>Region</th>
                      <th style={{ padding: 12 }}>Category</th>
                      <th style={{ padding: 12 }}>Starting price</th>
                      <th style={{ padding: 12 }}>Reviews</th>
                      <th style={{ padding: 12 }}>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredDestinations.map((destination) => (
                      <tr key={destination.id}>
                        <td style={{ padding: 12 }}>
                          <div
                            style={{
                              display: "flex",
                              gap: 10,
                              alignItems: "center",
                            }}
                          >
                            {destination.imageUrl ? (
                              <img
                                src={destination.imageUrl}
                                alt=""
                                loading="lazy"
                                style={{
                                  width: 52,
                                  height: 42,
                                  objectFit: "cover",
                                  borderRadius: 8,
                                }}
                              />
                            ) : (
                              <ImageIcon size={24} />
                            )}

                            <div>
                              <strong>{destination.name}</strong>
                              <div className="muted">
                                {destination.slug}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: 12 }}>
                          {destination.region}
                        </td>

                        <td style={{ padding: 12 }}>
                          {destination.category}
                        </td>

                        <td style={{ padding: 12 }}>
                          {Number(
                            destination.priceFrom,
                          ).toLocaleString()}{" "}
                          ETB
                        </td>

                        <td style={{ padding: 12 }}>
                          {destination.reviewCount ?? 0}
                        </td>

                        <td style={{ padding: 12 }}>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button
                              className="btn secondary"
                              type="button"
                              aria-label={`Edit ${destination.name}`}
                              title="Edit destination"
                              onClick={() => startEdit(destination)}
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              className="btn secondary"
                              type="button"
                              aria-label={`Delete ${destination.name}`}
                              title="Delete destination"
                              onClick={() =>
                                void deleteDestination(destination)
                              }
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Provider management */}
        <section
          id="providers"
          className="section compact"
          style={{ scrollMarginTop: 24 }}
        >
          <div className="section-head">
            <div>
              <h2>Provider management</h2>
              <p className="muted">
                Create provider login accounts and monitor verification.
              </p>
            </div>

            <button
              className="btn"
              type="button"
              onClick={openProviderForm}
            >
              <Plus size={16} /> Create provider
            </button>
          </div>

          <div className="card">
            <div
              style={{
                display: "flex",
                gap: 12,
                marginBottom: 18,
              }}
            >
              <Search
                size={19}
                style={{ flexShrink: 0, marginTop: 10 }}
              />

              <input
                value={providerSearch}
                onChange={(event) =>
                  setProviderSearch(event.target.value)
                }
                placeholder="Search provider, email, region, or type..."
                aria-label="Search providers"
                style={{ width: "100%", minWidth: 0 }}
              />
            </div>

            {loading ? (
              <div className="empty">Loading providers…</div>
            ) : filteredProviders.length === 0 ? (
              <div className="empty">
                {providerSearch
                  ? "No providers match your search."
                  : "No providers found. Create your first provider account."}
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    minWidth: 700,
                  }}
                >
                  <thead>
                    <tr style={{ textAlign: "left" }}>
                      <th style={{ padding: 12 }}>Provider</th>
                      <th style={{ padding: 12 }}>Account email</th>
                      <th style={{ padding: 12 }}>Service type</th>
                      <th style={{ padding: 12 }}>Region</th>
                      <th style={{ padding: 12 }}>Verification</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProviders.map((provider) => (
                      <tr key={provider.id}>
                        <td style={{ padding: 12 }}>
                          <div
                            style={{
                              display: "flex",
                              gap: 10,
                              alignItems: "center",
                            }}
                          >
                            {provider.imageUrl ? (
                              <img
                                src={provider.imageUrl}
                                alt=""
                                loading="lazy"
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                                style={{
                                  width: 44,
                                  height: 40,
                                  objectFit: "cover",
                                  borderRadius: 8,
                                }}
                              />
                            ) : (
                              <ImageIcon size={24} />
                            )}

                            <div>
                              <strong>{provider.name}</strong>
                              <div className="muted">
                                {Number(
                                  provider.priceFrom,
                                ).toLocaleString()}{" "}
                                ETB
                              </div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: 12 }}>
                          {provider.owner?.email ?? "No linked account"}
                        </td>

                        <td style={{ padding: 12 }}>{provider.type}</td>

                        <td style={{ padding: 12 }}>{provider.region}</td>

                        <td style={{ padding: 12 }}>
                          <span
                            className={`status ${
                              provider.verified
                                ? "confirmed"
                                : "pending"
                            }`}
                          >
                            {provider.verified
                              ? "Verified"
                              : "Pending"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Recent bookings */}
        <section
          id="bookings"
          className="section compact"
          style={{ scrollMarginTop: 24 }}
        >
          <div className="section-head">
            <div>
              <h2>Recent bookings</h2>
              <p className="muted">
                Monitor marketplace activity and service demand.
              </p>
            </div>
          </div>

          <div className="card">
            {bookings.length === 0 ? (
              <div className="empty">No bookings yet.</div>
            ) : (
              bookings.slice(0, 8).map((booking) => (
                <div className="list-row" key={booking.id}>
                  <div>
                    <strong>
                      {booking.user?.name ?? "Unknown user"}
                    </strong>

                    <div className="muted">
                      {booking.provider?.name ?? "Unknown provider"} ·{" "}
                      {booking.date
                        ? new Date(
                            booking.date,
                          ).toLocaleDateString()
                        : "Date unavailable"}
                    </div>
                  </div>

                  <span
                    className={`status ${String(
                      booking.status ?? "",
                    ).toLowerCase()}`}
                  >
                    {booking.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* Destination create/edit modal */}
      {showForm && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              closeForm();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
            overflowY: "auto",
            padding: 20,
          }}
        >
          <form
            className="card"
            onSubmit={saveDestination}
            style={{
              width: "100%",
              maxWidth: 760,
              margin: "24px auto",
              padding: 24,
              background: "var(--surface, #fff)",
            }}
          >
            <div className="section-head">
              <div>
                <h2>
                  {editing ? "Edit destination" : "Add destination"}
                </h2>
                <p className="muted">
                  Enter destination details for visitors.
                </p>
              </div>

              <button
                className="btn secondary"
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={17} />
              </button>
            </div>

            {error && (
              <p role="alert" style={{ color: "#b42318" }}>
                {error}
              </p>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 16,
              }}
            >
              <label>
                Destination name *
                <input
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                />
              </label>

              <label>
                URL slug *
                <input
                  required
                  minLength={2}
                  value={form.slug}
                  onChange={(event) =>
                    updateField("slug", event.target.value)
                  }
                  placeholder="e.g. lake-tana"
                />
              </label>

              <label>
                Region *
                <input
                  required
                  value={form.region}
                  onChange={(event) =>
                    updateField("region", event.target.value)
                  }
                  placeholder="e.g. Amhara"
                />
              </label>

              <label>
                Category *
                <input
                  required
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                  placeholder="e.g. Historical"
                />
              </label>

              <label>
                Estimated starting price (ETB) *
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={form.priceFrom}
                  onChange={(event) =>
                    updateField("priceFrom", event.target.value)
                  }
                />
              </label>

              <label>
                Latitude *
                <input
                  type="number"
                  min="-90"
                  max="90"
                  step="any"
                  required
                  value={form.lat}
                  onChange={(event) =>
                    updateField("lat", event.target.value)
                  }
                  placeholder="e.g. 11.5947"
                />
              </label>

              <label>
                Longitude *
                <input
                  type="number"
                  min="-180"
                  max="180"
                  step="any"
                  required
                  value={form.lng}
                  onChange={(event) =>
                    updateField("lng", event.target.value)
                  }
                  placeholder="e.g. 37.3908"
                />
              </label>

              <label>
                Best time to visit
                <input
                  value={form.bestTimeToVisit}
                  onChange={(event) =>
                    updateField("bestTimeToVisit", event.target.value)
                  }
                  placeholder="e.g. October–March"
                />
              </label>

              <label>
                Recommended duration
                <input
                  value={form.recommendedDuration}
                  onChange={(event) =>
                    updateField("recommendedDuration", event.target.value)
                  }
                  placeholder="e.g. 2–3 hours"
                />
              </label>

              <label>
                Entrance fee
                <input
                  value={form.entranceFee}
                  onChange={(event) =>
                    updateField("entranceFee", event.target.value)
                  }
                  placeholder="e.g. 100 ETB or Free"
                />
              </label>

              <label>
                Opening hours
                <input
                  value={form.openingHours}
                  onChange={(event) =>
                    updateField("openingHours", event.target.value)
                  }
                  placeholder="e.g. 6:00 AM–6:00 PM"
                />
              </label>

              <label>
                Difficulty level
                <select
                  value={form.difficultyLevel}
                  onChange={(event) =>
                    updateField("difficultyLevel", event.target.value)
                  }
                >
                  <option value="">Not provided yet</option>
                  <option value="Easy">Easy</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Difficult">Difficult</option>
                  <option value="Very difficult">Very difficult</option>
                </select>
              </label>

              <label style={{ gridColumn: "1 / -1" }}>
                Image URL *
                <input
                  type="url"
                  required
                  value={form.imageUrl}
                  onChange={(event) =>
                    updateField("imageUrl", event.target.value)
                  }
                  placeholder="https://example.com/destination.jpg"
                />
              </label>

              {form.imageUrl && (
                <div style={{ gridColumn: "1 / -1" }}>
                  <p className="muted">Image preview</p>
                  <img
                    src={form.imageUrl}
                    alt="Destination preview"
                    style={{
                      width: "100%",
                      maxHeight: 220,
                      objectFit: "cover",
                      borderRadius: 10,
                    }}
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              <label style={{ gridColumn: "1 / -1" }}>
                Description *
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Describe the destination, attractions and visitor experience..."
                  style={{ width: "100%", resize: "vertical" }}
                />
              </label>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 22,
              }}
            >
              <button
                className="btn secondary"
                type="button"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button className="btn" type="submit" disabled={saving}>
                <Save size={16} />
                {saving
                  ? "Saving..."
                  : editing
                    ? "Save changes"
                    : "Create destination"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Provider account creation modal */}
      {showProviderForm && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !savingProvider
            ) {
              closeProviderForm();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1001,
            background: "rgba(0,0,0,.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
            overflowY: "auto",
            padding: 20,
          }}
        >
          <form
            className="card"
            onSubmit={createProviderAccount}
            style={{
              width: "100%",
              maxWidth: 760,
              margin: "24px auto",
              padding: 24,
              background: "var(--surface, #fff)",
            }}
          >
            <div className="section-head">
              <div>
                <h2>Create provider account</h2>
                <p className="muted">
                  Create login credentials and a linked service profile.
                </p>
              </div>

              <button
                className="btn secondary"
                type="button"
                disabled={savingProvider}
                onClick={closeProviderForm}
                aria-label="Close provider form"
              >
                <X size={17} />
              </button>
            </div>

            {error && (
              <p role="alert" style={{ color: "#b42318" }}>
                {error}
              </p>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 16,
              }}
            >
              <label>
                Provider full name *
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={providerForm.name}
                  onChange={(event) =>
                    updateProviderField("name", event.target.value)
                  }
                />
              </label>

              <label>
                Login email *
                <input
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="off"
                  value={providerForm.email}
                  onChange={(event) =>
                    updateProviderField("email", event.target.value)
                  }
                />
              </label>

              <label>
                Initial password *
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  value={providerForm.password}
                  onChange={(event) =>
                    updateProviderField("password", event.target.value)
                  }
                />
                <small className="muted">
                  At least 8 characters. Share it securely with the provider.
                </small>
              </label>

              <label>
                Service type *
                <select
                  required
                  value={providerForm.type}
                  onChange={(event) =>
                    updateProviderField(
                      "type",
                      event.target.value as Provider["type"],
                    )
                  }
                >
                  <option value="GUIDE">Tour guide</option>
                  <option value="HOTEL">Hotel</option>
                  <option value="RESTAURANT">Restaurant</option>
                  <option value="ACTIVITY">Activity</option>
                  <option value="TRANSPORT">Transport</option>
                </select>
              </label>

              <label>
                Region *
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={providerForm.region}
                  onChange={(event) =>
                    updateProviderField("region", event.target.value)
                  }
                  placeholder="e.g. Amhara"
                />
              </label>

              <label>
                Starting price (ETB) *
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={providerForm.priceFrom}
                  onChange={(event) =>
                    updateProviderField("priceFrom", event.target.value)
                  }
                />
              </label>

              <label style={{ gridColumn: "1 / -1" }}>
                Service image URL *
                <input
                  type="url"
                  required
                  value={providerForm.imageUrl}
                  onChange={(event) =>
                    updateProviderField("imageUrl", event.target.value)
                  }
                  placeholder="https://example.com/service.jpg"
                />
              </label>

              {providerForm.imageUrl && (
                <div style={{ gridColumn: "1 / -1" }}>
                  <p className="muted">Image preview</p>
                  <img
                    src={providerForm.imageUrl}
                    alt="Provider service preview"
                    style={{
                      width: "100%",
                      maxHeight: 220,
                      objectFit: "cover",
                      borderRadius: 10,
                    }}
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              <label style={{ gridColumn: "1 / -1" }}>
                Service description *
                <textarea
                  required
                  minLength={10}
                  maxLength={5000}
                  rows={4}
                  value={providerForm.description}
                  onChange={(event) =>
                    updateProviderField(
                      "description",
                      event.target.value,
                    )
                  }
                  placeholder="Describe the services this provider offers..."
                  style={{ width: "100%", resize: "vertical" }}
                />
              </label>
            </div>

            <p className="muted" style={{ marginTop: 16 }}>
              New provider profiles are created as unverified. You can verify
              them separately through provider verification management.
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 22,
              }}
            >
              <button
                className="btn secondary"
                type="button"
                onClick={closeProviderForm}
                disabled={savingProvider}
              >
                Cancel
              </button>

              <button
                className="btn"
                type="submit"
                disabled={savingProvider}
              >
                <Save size={16} />
                {savingProvider
                  ? "Creating account..."
                  : "Create provider account"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
