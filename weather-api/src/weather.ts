const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const TIMEOUT_MS = 5000;

export interface Weather {
  city: string;
  country: string | null;
  temperatureC: number;
  observedAt: string;
}

interface GeocodingResponse {
  results?: {
    name: string;
    country?: string;
    latitude: number;
    longitude: number;
  }[];
}

interface ForecastResponse {
  current?: { time?: unknown; temperature_2m?: unknown };
}

/** Open-Meteo is unreachable, returned an error, or sent unexpected data. */
export class UpstreamError extends Error {}

async function getJson<T extends object>(
  baseUrl: string,
  params: Record<string, string>,
): Promise<T> {
  let body: unknown;
  try {
    const response = await fetch(`${baseUrl}?${new URLSearchParams(params)}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    body = await response.json();
  } catch (error) {
    throw new UpstreamError(`Request to ${baseUrl} failed`, { cause: error });
  }
  if (typeof body !== "object" || body === null) {
    throw new UpstreamError(`Unexpected response from ${baseUrl}`);
  }
  return body as T;
}

/** Returns the current weather, or null if the city does not exist. */
export async function getWeather(city: string): Promise<Weather | null> {
  // Open-Meteo finds Cyrillic names only when the search language matches.
  const language = /\p{Script=Cyrillic}/u.test(city) ? "uk" : "en";
  const { results } = await getJson<GeocodingResponse>(GEOCODING_URL, {
    name: city,
    count: "1",
    language,
    format: "json",
  });
  const place = results?.[0];
  if (!place) {
    return null;
  }

  const { current } = await getJson<ForecastResponse>(FORECAST_URL, {
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: "temperature_2m",
    timezone: "GMT",
  });
  if (
    typeof current?.temperature_2m !== "number" ||
    typeof current.time !== "string"
  ) {
    throw new UpstreamError(`Unexpected response from ${FORECAST_URL}`);
  }

  return {
    city: place.name,
    country: place.country ?? null,
    temperatureC: current.temperature_2m,
    // Open-Meteo sends GMT time without an offset.
    observedAt: `${current.time}Z`,
  };
}
