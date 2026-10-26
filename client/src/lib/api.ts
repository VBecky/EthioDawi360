const BASE = 'http://localhost:4000/api';

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = localStorage.getItem('ethio_token');

  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // Handle successful responses that contain no body.
  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') || '';

  let data: any;

  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { message: text } : {};
  }

  if (!response.ok) {
    throw new Error(
      data?.message || `Request failed with status ${response.status}`,
    );
  }

  return data as T;
}

export const getDestinations = (
  q = '',
  category = '',
) =>
  api<any[]>(
    `/destinations?${new URLSearchParams({
      ...(q ? { q } : {}),
      ...(category ? { category } : {}),
    }).toString()}`,
  );

export const getDestination = (slug: string) =>
  api<any>(`/destinations/${encodeURIComponent(slug)}`);

export const getProviders = (type = '') =>
  api<any[]>(
    `/providers${type ? `?type=${encodeURIComponent(type)}` : ''}`,
  );

export const getBookings = () =>
  api<any[]>('/bookings/mine');

export const getProviderDashboard = () =>
  api<any>('/providers/mine/dashboard');