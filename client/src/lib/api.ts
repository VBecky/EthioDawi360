
const BASE = 'http://localhost:4000/api';

export const API_ORIGIN = BASE.replace(/\/api\/?$/, '');

export function resolveImageUrl(imageUrl?: string | null): string {
  if (!imageUrl) return '';

  // Keep complete URLs unchanged.
  if (/^(https?:\/\/|data:|blob:)/i.test(imageUrl)) {
    return imageUrl;
  }

  // Convert backend-relative paths to full URLs.
  return `${API_ORIGIN}/${imageUrl.replace(/^\/+/, '')}`;
}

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

export const getDestinations = (q = '', category = '') =>
  api<any[]>(
    `/destinations?${new URLSearchParams({
      ...(q ? { q } : {}),
      ...(category ? { category } : {}),
    }).toString()}`,
  );

export const getDestination = (slug: string) =>
  api<any>(`/destinations/${encodeURIComponent(slug)}`);


export type ProviderSearchParams = {
  type?: string;
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  adults?: number;
  children?: number;
  rooms?: number;
};

export const getProviders = (
  type = '',
  destination = '',
  search: Omit<ProviderSearchParams, 'type' | 'destination'> = {},
) => {
  const params = new URLSearchParams();

  if (type) params.set('type', type);
  if (destination) params.set('destination', destination);

  if (search.checkIn) params.set('checkIn', search.checkIn);
  if (search.checkOut) params.set('checkOut', search.checkOut);

  if (search.adults !== undefined) {
    params.set('adults', String(search.adults));
  }

  if (search.children !== undefined) {
    params.set('children', String(search.children));
  }

  if (search.rooms !== undefined) {
    params.set('rooms', String(search.rooms));
  }

  return api<any[]>(`/providers?${params.toString()}`);
};


export const getBookings = () =>
  api<any[]>('/bookings/mine');

export const getProviderDashboard = () =>
  api<any>('/providers/mine/dashboard');


export const submitDestinationReview = (data: {
  destinationId: string;
  rating: number;
  body: string;
}) =>
  api<any>('/reviews', {
    method: 'POST',
    body: JSON.stringify(data),
  });
