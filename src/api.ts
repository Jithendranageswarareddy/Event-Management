import type { EventItem } from './types'

const API_CODE = import.meta.env.VITE_EVENTS_API_CODE?.trim() ?? ''
const API_BASE = API_CODE
  ? `https://gg-backend-assignment.azurewebsites.net/api/Events?code=${encodeURIComponent(API_CODE)}`
  : ''
const UPCOMING_PAGE_SIZE = 6
export const BANNER_IMAGE_URL = 'https://drive.google.com/uc?export=view&id=1pml4-sRk2P02hGO-SQoLfD1ie-2pWU2g'

const RECOMMENDED_URL = `${API_BASE}&type=reco`
const UPCOMING_URL = (page: number) => `${API_BASE}&page=${page}&type=upcoming`

function createFallbackImage(title: string, accent: string) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#10141d" />
          <stop offset="100%" stop-color="${accent}" />
        </linearGradient>
      </defs>
      <rect width="800" height="500" rx="28" fill="url(#g)" />
      <circle cx="640" cy="110" r="120" fill="white" fill-opacity="0.12" />
      <circle cx="160" cy="360" r="110" fill="white" fill-opacity="0.08" />
      <text x="50" y="420" fill="white" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="700">${title}</text>
    </svg>
  `

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const FALLBACK_RECOMMENDED: EventItem[] = [
  {
    eventName: 'Night Pulse',
    cityName: 'Mumbai',
    date: '2024-03-23T18:30:00.000Z',
    weather: 'Clear 28C',
    distanceKm: '12.4',
    img_url: createFallbackImage('Night Pulse', '#1e5eff'),
  },
  {
    eventName: 'Color Walk',
    cityName: 'Mumbai',
    date: '2024-03-24T18:30:00.000Z',
    weather: 'Warm 31C',
    distanceKm: '18.1',
    img_url: createFallbackImage('Color Walk', '#9c3dff'),
  },
  {
    eventName: 'Sunset Stage',
    cityName: 'Mumbai',
    date: '2024-03-25T18:30:00.000Z',
    weather: 'Golden 29C',
    distanceKm: '9.8',
    img_url: createFallbackImage('Sunset Stage', '#f28c28'),
  },
  {
    eventName: 'Spotlight Live',
    cityName: 'Mumbai',
    date: '2024-03-26T18:30:00.000Z',
    weather: 'Humid 30C',
    distanceKm: '22.5',
    img_url: createFallbackImage('Spotlight Live', '#cf2d2d'),
  },
  {
    eventName: 'Beat Arena',
    cityName: 'Mumbai',
    date: '2024-03-27T18:30:00.000Z',
    weather: 'Breezy 27C',
    distanceKm: '16.2',
    img_url: createFallbackImage('Beat Arena', '#15b8a6'),
  },
  {
    eventName: 'Skyline Jam',
    cityName: 'Mumbai',
    date: '2024-03-28T18:30:00.000Z',
    weather: 'Mild 28C',
    distanceKm: '7.3',
    img_url: createFallbackImage('Skyline Jam', '#6d8cff'),
  },
  {
    eventName: 'Rhythm Room',
    cityName: 'Mumbai',
    date: '2024-03-29T18:30:00.000Z',
    weather: 'Clear 29C',
    distanceKm: '14.7',
    img_url: createFallbackImage('Rhythm Room', '#ff6f61'),
  },
  {
    eventName: 'Open Night',
    cityName: 'Mumbai',
    date: '2024-03-30T18:30:00.000Z',
    weather: 'Calm 26C',
    distanceKm: '11.9',
    img_url: createFallbackImage('Open Night', '#4f46e5'),
  },
]

const FALLBACK_UPCOMING: EventItem[] = Array.from({ length: 18 }, (_, index) => {
  const day = index + 1
  const palette = ['#f28c28', '#2563eb', '#6b7280', '#e11d48', '#14b8a6', '#f97316'][index % 6]

  return {
    eventName: `Upcoming Event ${day}`,
    cityName: day % 2 === 0 ? 'West Douglas' : 'Mumbai',
    date: `2024-03-${String(10 + day).padStart(2, '0')}T00:00:00.000Z`,
    weather: `${20 + (index % 7)}C`,
    distanceKm: `${(6 + index * 1.7).toFixed(1)}`,
    img_url: createFallbackImage(`Event ${day}`, palette),
  }
})

async function parseEventsResponse(
  response: Response,
  fallback: EventItem[],
): Promise<EventItem[]> {
  if (!response.ok) {
    return fallback
  }

  const payload: unknown = await response.json()

  if (Array.isArray(payload)) {
    return payload as EventItem[]
  }

  if (payload && typeof payload === 'object') {
    const candidates = payload as {
      events?: EventItem[]
      data?: EventItem[]
      result?: EventItem[]
    }

    if (Array.isArray(candidates.events)) {
      return candidates.events
    }

    if (Array.isArray(candidates.data)) {
      return candidates.data
    }

    if (Array.isArray(candidates.result)) {
      return candidates.result
    }
  }

  return fallback
}

export async function fetchRecommendedEvents(): Promise<EventItem[]> {
  if (!API_BASE) {
    return FALLBACK_RECOMMENDED
  }

  try {
    return await parseEventsResponse(await fetch(RECOMMENDED_URL), FALLBACK_RECOMMENDED)
  } catch {
    return FALLBACK_RECOMMENDED
  }
}

export async function fetchUpcomingEvents(page: number): Promise<EventItem[]> {
  const pageStart = (page - 1) * UPCOMING_PAGE_SIZE
  const fallbackPage = FALLBACK_UPCOMING.slice(pageStart, pageStart + UPCOMING_PAGE_SIZE)

  if (!API_BASE) {
    return fallbackPage
  }

  try {
    return await parseEventsResponse(await fetch(UPCOMING_URL(page)), fallbackPage)
  } catch {
    return fallbackPage
  }
}

export function normalizeImageUrl(url: string): string {
  if (!url) {
    return ''
  }

  try {
    const parsedUrl = new URL(url)

    if (parsedUrl.hostname.includes('drive.google.com')) {
      const driveIdMatch = parsedUrl.pathname.match(/\/file\/d\/([^/]+)/)
      const searchId = parsedUrl.searchParams.get('id')
      const imageId = driveIdMatch?.[1] ?? searchId

      if (imageId) {
        return `https://drive.google.com/uc?export=view&id=${imageId}`
      }
    }

    return url
  } catch {
    return url
  }
}

export function formatEventDate(value: string): string {
  const date = new Date(value)

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}