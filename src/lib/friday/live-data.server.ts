import {
  liveDataRequestSchema,
  normalizeGeocodingResult,
  normalizeWeatherResponse,
  parseGoogleNewsRss,
  type LiveDataRequest,
  type LiveDataResponse,
} from "./live-data";

const CACHE_TTL_MS = 120_000;
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_RSS_CHARS = 250_000;
const responseCache = new Map<string, { expiresAt: number; value: LiveDataResponse }>();

async function withTimeout<T>(request: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await request(controller.signal);
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchJson(url: URL): Promise<unknown> {
  return withTimeout(async (signal) => {
    const response = await fetch(url, {
      signal,
      headers: { accept: "application/json" },
    });
    if (!response.ok) throw new Error("Provider request failed");
    return response.json() as Promise<unknown>;
  });
}

async function fetchText(url: URL): Promise<string> {
  return withTimeout(async (signal) => {
    const response = await fetch(url, {
      signal,
      headers: { accept: "application/rss+xml, application/xml, text/xml" },
    });
    if (!response.ok) throw new Error("Feed request failed");
    const text = await response.text();
    if (text.length > MAX_RSS_CHARS) throw new Error("Feed response was too large");
    return text;
  });
}

function readCache(key: string): LiveDataResponse | null {
  const cached = responseCache.get(key);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    responseCache.delete(key);
    return null;
  }
  return cached.value;
}

function writeCache(key: string, value: LiveDataResponse): void {
  if (responseCache.size >= 32) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
}

function newsFeedUrl(request: Extract<LiveDataRequest, { kind: "news" }>): URL {
  const isIndia = request.category === "nation";
  const language = isIndia ? "en-IN" : "en-US";
  const country = isIndia ? "IN" : "US";
  const url = new URL("https://news.google.com/rss");
  url.searchParams.set("hl", language);
  url.searchParams.set("gl", country);
  url.searchParams.set("ceid", `${country}:${isIndia ? "en" : "en"}`);

  const categoryTopic: Partial<Record<NonNullable<typeof request.category>, string>> = {
    world: "world news",
    business: "business news",
    technology: "technology",
    entertainment: "entertainment news",
    sports: "sports news",
    science: "science news",
    health: "health news",
  };
  const topic = request.category === "nation" ? "India" : categoryTopic[request.category ?? "general"];
  const query = [topic, request.query].filter((part): part is string => Boolean(part?.trim())).join(" ");
  if (query) url.searchParams.set("q", query.slice(0, 240));
  return url;
}

async function getWeather(
  request: Extract<LiveDataRequest, { kind: "weather" }>,
): Promise<LiveDataResponse> {
  let latitude: number;
  let longitude: number;
  let place: string;

  if (request.location.mode === "city") {
    const geocodingUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
    geocodingUrl.searchParams.set("name", request.location.city);
    geocodingUrl.searchParams.set("count", "1");
    geocodingUrl.searchParams.set("language", "en");
    geocodingUrl.searchParams.set("format", "json");
    const match = normalizeGeocodingResult(await fetchJson(geocodingUrl));
    if (!match) {
      return { ok: false, kind: "error", message: "I couldn't locate that city. Try adding its country, such as ‘Paris, France’." };
    }
    ({ latitude, longitude, name: place } = match);
  } else {
    latitude = request.location.latitude;
    longitude = request.location.longitude;
    place = "Your location";
  }

  const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
  forecastUrl.searchParams.set("latitude", String(latitude));
  forecastUrl.searchParams.set("longitude", String(longitude));
  forecastUrl.searchParams.set("timezone", "auto");
  forecastUrl.searchParams.set("forecast_days", String(request.days));
  forecastUrl.searchParams.set("current", "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code");
  forecastUrl.searchParams.set("hourly", "temperature_2m,precipitation_probability,weather_code");
  forecastUrl.searchParams.set("daily", "temperature_2m_min,temperature_2m_max,precipitation_probability_max,weather_code,sunrise,sunset");

  const weather = normalizeWeatherResponse(await fetchJson(forecastUrl), place, request.days);
  return weather
    ? { ok: true, kind: "weather", weather }
    : { ok: false, kind: "error", message: "Open-Meteo returned incomplete weather data. Please try again shortly." };
}

export async function getLiveData(input: LiveDataRequest): Promise<LiveDataResponse> {
  const request = liveDataRequestSchema.parse(input);
  const key = JSON.stringify(request);
  const cached = readCache(key);
  if (cached) return cached;

  try {
    let response: LiveDataResponse;
    if (request.kind === "weather") {
      response = await getWeather(request);
    } else if (request.kind === "news") {
      const articles = parseGoogleNewsRss(await fetchText(newsFeedUrl(request)));
      response = { ok: true, kind: "news", articles, fetchedAt: new Date().toISOString() };
    } else {
      response = { ok: false, kind: "error", message: "Live web search is not connected." };
    }
    if (response.ok) writeCache(key, response);
    return response;
  } catch {
    return {
      ok: false,
      kind: "error",
      message: request.kind === "weather"
        ? "I couldn't reach Open-Meteo just now. Please try again shortly."
        : "I couldn't load current headlines right now. Please try again shortly.",
    };
  }
}