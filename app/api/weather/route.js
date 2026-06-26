import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const GEO_URL     = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
const AQI_URL     = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const NOMINATIM   = 'https://nominatim.openstreetmap.org/reverse';

const CURRENT_VARS = [
  'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
  'is_day', 'weather_code', 'cloud_cover', 'pressure_msl',
  'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'precipitation',
].join(',');

const HOURLY_VARS = [
  'temperature_2m', 'precipitation_probability', 'weather_code',
].join(',');

const DAILY_VARS = [
  'weather_code', 'temperature_2m_max', 'temperature_2m_min',
  'precipitation_probability_max', 'precipitation_sum',
  'wind_speed_10m_max', 'uv_index_max', 'sunrise', 'sunset',
].join(',');

async function geocodeCity(city) {
  const res = await fetch(
    `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
    { cache: 'no-store' }
  );
  if (!res.ok) throw new Error('Geocoding service unavailable');
  const data = await res.json();
  if (!data.results?.length) throw new Error(`City "${city}" not found`);
  const { name, country, latitude, longitude, timezone } = data.results[0];
  return { name, country, latitude, longitude, timezone };
}

async function reverseGeocode(lat, lon) {
  const res = await fetch(
    `${NOMINATIM}?lat=${lat}&lon=${lon}&format=json`,
    { cache: 'no-store', headers: { 'User-Agent': 'WeatherApp/1.0' } }
  );
  if (!res.ok) return { name: 'Your Location', country: '' };
  const { address } = await res.json();
  const name = address.city || address.town || address.village || address.municipality || 'Your Location';
  return { name, country: address.country ?? '' };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get('city')?.trim();
  const lat  = searchParams.get('lat');
  const lon  = searchParams.get('lon');

  let coords;
  try {
    if (lat && lon) {
      const location = await reverseGeocode(lat, lon);
      coords = { ...location, latitude: parseFloat(lat), longitude: parseFloat(lon), timezone: 'auto' };
    } else if (city) {
      coords = await geocodeCity(city);
    } else {
      return NextResponse.json({ error: 'Provide a city name or coordinates' }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 404 });
  }

  const { name, country, latitude, longitude, timezone } = coords;

  const weatherParams = new URLSearchParams({
    latitude,
    longitude,
    current:       CURRENT_VARS,
    hourly:        HOURLY_VARS,
    daily:         DAILY_VARS,
    timezone:      timezone ?? 'auto',
    forecast_days: '5',
  });

  const [weatherRes, aqiRes] = await Promise.all([
    fetch(`${WEATHER_URL}?${weatherParams}`, { cache: 'no-store' }),
    fetch(
      `${AQI_URL}?latitude=${latitude}&longitude=${longitude}&current=european_aqi&timezone=${timezone ?? 'auto'}`,
      { cache: 'no-store' }
    ).catch(() => null),
  ]);

  if (!weatherRes.ok) {
    return NextResponse.json({ error: 'Weather service unavailable' }, { status: 502 });
  }

  const weather  = await weatherRes.json();
  const aqiData  = aqiRes?.ok ? await aqiRes.json().catch(() => null) : null;
  const aqi      = aqiData?.current?.european_aqi ?? null;

  return NextResponse.json({ city: name, country, weather, aqi });
}
