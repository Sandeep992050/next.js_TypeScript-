'use client';

import { useState, useEffect, useRef } from 'react';

// ─── WMO weather codes ────────────────────────────────────────────────────────
const WMO = {
  0:  { label: 'Clear sky',           emoji: '☀️',  anim: 'wx-sunny'  },
  1:  { label: 'Mainly clear',        emoji: '🌤️', anim: 'wx-sunny'  },
  2:  { label: 'Partly cloudy',       emoji: '⛅',  anim: 'wx-cloudy' },
  3:  { label: 'Overcast',            emoji: '☁️',  anim: 'wx-cloudy' },
  45: { label: 'Foggy',               emoji: '🌫️', anim: 'wx-cloudy' },
  48: { label: 'Rime fog',            emoji: '🌫️', anim: 'wx-cloudy' },
  51: { label: 'Light drizzle',       emoji: '🌦️', anim: 'wx-rainy'  },
  53: { label: 'Drizzle',             emoji: '🌦️', anim: 'wx-rainy'  },
  55: { label: 'Heavy drizzle',       emoji: '🌧️', anim: 'wx-rainy'  },
  61: { label: 'Light rain',          emoji: '🌧️', anim: 'wx-rainy'  },
  63: { label: 'Rain',                emoji: '🌧️', anim: 'wx-rainy'  },
  65: { label: 'Heavy rain',          emoji: '🌧️', anim: 'wx-rainy'  },
  71: { label: 'Light snow',          emoji: '🌨️', anim: 'wx-snowy'  },
  73: { label: 'Snow',                emoji: '❄️',  anim: 'wx-snowy'  },
  75: { label: 'Heavy snow',          emoji: '❄️',  anim: 'wx-snowy'  },
  77: { label: 'Snow grains',         emoji: '🌨️', anim: 'wx-snowy'  },
  80: { label: 'Light showers',       emoji: '🌦️', anim: 'wx-rainy'  },
  81: { label: 'Showers',             emoji: '🌧️', anim: 'wx-rainy'  },
  82: { label: 'Heavy showers',       emoji: '⛈️',  anim: 'wx-stormy' },
  85: { label: 'Snow showers',        emoji: '🌨️', anim: 'wx-snowy'  },
  86: { label: 'Heavy snow showers',  emoji: '❄️',  anim: 'wx-snowy'  },
  95: { label: 'Thunderstorm',        emoji: '⛈️',  anim: 'wx-stormy' },
  96: { label: 'Thunderstorm + hail', emoji: '⛈️',  anim: 'wx-stormy' },
  99: { label: 'Severe thunderstorm', emoji: '⛈️',  anim: 'wx-stormy' },
};

const WIND_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function getWmo(code) { return WMO[code] ?? { label: 'Unknown', emoji: '🌡️', anim: '' }; }
function windDir(deg) { return WIND_DIRS[Math.round((deg ?? 0) / 45) % 8]; }

// Dynamic gradient: richer, more condition-specific palettes
function getBg(code, isDay) {
  if (!isDay) return 'from-slate-950 via-indigo-950 to-slate-900';
  if (code <= 1)  return 'from-amber-300 via-orange-200 to-sky-400';
  if (code <= 2)  return 'from-sky-200 via-blue-400 to-blue-600';
  if (code === 3) return 'from-slate-400 via-slate-500 to-gray-700';
  if (code <= 48) return 'from-gray-300 via-slate-400 to-gray-600';
  if (code <= 67 || (code >= 80 && code <= 82)) return 'from-slate-600 via-blue-800 to-slate-900';
  if (code <= 86) return 'from-sky-100 via-blue-100 to-slate-300';
  return 'from-gray-900 via-slate-800 to-slate-950';
}

// ─── Time helpers ─────────────────────────────────────────────────────────────
function to12h(iso) {
  if (!iso) return '—';
  const [h, m] = iso.split('T')[1].split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function hourLabel(iso, isNow) {
  if (isNow) return 'Now';
  const h = parseInt(iso.split('T')[1], 10);
  return `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
}

function dayLabel(dateStr, first) {
  if (first) return 'Today';
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
}

function shortDate(dateStr) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─── Unit helpers ─────────────────────────────────────────────────────────────
function cvtTemp(c, unit) {
  if (c == null) return '—';
  return unit === 'F' ? Math.round(c * 9 / 5 + 32) : Math.round(c);
}
function unitSym(unit) { return `°${unit}`; }

// ─── Comfort descriptors ──────────────────────────────────────────────────────
function humDesc(h) {
  if (h < 30) return 'Dry';
  if (h < 50) return 'Comfortable';
  if (h < 70) return 'Humid';
  return 'Very Humid';
}
function windDesc(s) {
  if (s < 5)  return 'Calm';
  if (s < 15) return 'Light';
  if (s < 30) return 'Moderate';
  if (s < 50) return 'Strong';
  return 'Storm';
}
function aqiMeta(aqi) {
  if (aqi == null) return null;
  if (aqi <= 20)  return { label: 'Good',      cls: 'text-green-300'  };
  if (aqi <= 40)  return { label: 'Fair',      cls: 'text-yellow-300' };
  if (aqi <= 60)  return { label: 'Moderate',  cls: 'text-orange-300' };
  if (aqi <= 80)  return { label: 'Poor',      cls: 'text-red-300'    };
  if (aqi <= 100) return { label: 'Very Poor', cls: 'text-purple-300' };
  return           { label: 'Hazardous',       cls: 'text-rose-300'   };
}

// ─── Data transformers ────────────────────────────────────────────────────────
function buildDaily(daily) {
  return daily.time.map((date, i) => ({
    date,
    code:       daily.weather_code[i],
    max:        daily.temperature_2m_max[i],
    min:        daily.temperature_2m_min[i],
    precipProb: daily.precipitation_probability_max?.[i]  ?? null,
    windMax:    daily.wind_speed_10m_max?.[i]             ?? null,
    uv:         daily.uv_index_max?.[i]                   ?? null,
    sunrise:    daily.sunrise?.[i]                        ?? null,
    sunset:     daily.sunset?.[i]                         ?? null,
  }));
}

function buildHourly(hourly, currentTimeIso) {
  const cur = currentTimeIso.slice(0, 13) + ':00';
  let first = true;
  return hourly.time
    .map((t, i) => ({
      time:       t,
      temp:       hourly.temperature_2m[i],
      precipProb: hourly.precipitation_probability?.[i] ?? 0,
      code:       hourly.weather_code[i],
    }))
    .filter(h => h.time >= cur)
    .slice(0, 12)
    .map(h => { const isNow = first; first = false; return { ...h, isNow }; });
}

// ─── SVG temperature sparkline ────────────────────────────────────────────────
function TempSparkline({ hours }) {
  if (hours.length < 2) return null;
  const temps = hours.map(h => h.temp);
  const lo = Math.min(...temps) - 2;
  const hi = Math.max(...temps) + 2;
  const W = 400, H = 52, pad = 8;
  const px = (i) => pad + (i / (temps.length - 1)) * (W - pad * 2);
  const py = (t)  => H - pad - ((t - lo) / (hi - lo)) * (H - pad * 2);
  const d  = temps.map((t, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)},${py(t).toFixed(1)}`).join(' ');
  const fill = `${d} L${px(temps.length - 1).toFixed(1)},${H} L${px(0).toFixed(1)},${H} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-14 mt-1 mb-2" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="rgba(255,255,255,0.28)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)"    />
        </linearGradient>
      </defs>
      <path d={fill} fill="url(#sg)" />
      <path d={d} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {hours.map((h, i) => (
        <circle
          key={h.time}
          cx={px(i)} cy={py(h.temp)}
          r={h.isNow ? 5.5 : 3}
          fill={h.isNow ? 'white' : 'rgba(255,255,255,0.55)'}
          stroke={h.isNow ? 'rgba(255,255,255,0.35)' : 'none'}
          strokeWidth={h.isNow ? 4 : 0}
        />
      ))}
    </svg>
  );
}

// ─── Stat tile ────────────────────────────────────────────────────────────────
function Tile({ icon, label, value, sub }) {
  return (
    <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 text-white">
      <p className="text-xs text-white/50 flex items-center gap-1.5 mb-2">
        <span className="w-5 h-5 flex items-center justify-center rounded-full bg-white/15 text-[12px] flex-shrink-0" aria-hidden="true">
          {icon}
        </span>
        {label}
      </p>
      <p className="text-[15px] font-semibold leading-tight">{value}</p>
      {sub != null && <div className="text-xs text-white/45 mt-1 leading-tight">{sub}</div>}
    </div>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className="w-full max-w-lg space-y-3 mt-1">
      <div className="skeleton rounded-3xl h-56" />
      <div className="grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map(i => <div key={i} className="skeleton rounded-2xl h-[76px]" />)}
      </div>
      <div className="skeleton rounded-3xl h-40" />
      <div className="skeleton rounded-3xl h-56" />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function WeatherSearch() {
  const [query,      setQuery]      = useState('');
  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [recent,     setRecent]     = useState([]);
  const [unit,       setUnit]       = useState('C');
  const [sugg,       setSugg]       = useState([]);
  const [showSugg,   setShowSugg]   = useState(false);
  const [activeSugg, setActiveSugg] = useState(-1);

  const debounceRef = useRef(null);

  useEffect(() => {
    try { setRecent(JSON.parse(localStorage.getItem('wx_recent') ?? '[]')); } catch {}
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (query.trim().length < 2) { setSugg([]); setShowSugg(false); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const res  = await fetch(`/api/suggestions?q=${encodeURIComponent(query.trim())}`);
        const list = await res.json();
        setSugg(list);
        setShowSugg(list.length > 0);
        setActiveSugg(-1);
      } catch {}
    }, 300);
  }, [query]);

  function saveRecent(name) {
    const updated = [name, ...recent.filter(c => c.toLowerCase() !== name.toLowerCase())].slice(0, 5);
    setRecent(updated);
    localStorage.setItem('wx_recent', JSON.stringify(updated));
  }

  async function fetchWeather(url) {
    setLoading(true);
    setError('');
    setData(null);
    try {
      const res  = await fetch(url);
      const json = await res.json();
      if (!res.ok) { setError(json.error || 'Failed to fetch weather'); return; }
      setData(json);
      saveRecent(json.city);
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    const city = query.trim();
    if (!city) return;
    setShowSugg(false);
    fetchWeather(`/api/weather?city=${encodeURIComponent(city)}`);
  }

  function handleGeolocate() {
    if (!navigator.geolocation) { setError('Geolocation not supported by your browser'); return; }
    setLoading(true); setError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => fetchWeather(`/api/weather?lat=${coords.latitude}&lon=${coords.longitude}`),
      ()           => { setError('Location access denied. Enable permissions and try again.'); setLoading(false); }
    );
  }

  function selectSugg(s) {
    setQuery(s.name);
    setShowSugg(false);
    setSugg([]);
    setActiveSugg(-1);
    fetchWeather(`/api/weather?city=${encodeURIComponent(s.name)}`);
  }

  function handleKeyDown(e) {
    if (!showSugg || !sugg.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault(); setActiveSugg(i => Math.min(i + 1, sugg.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault(); setActiveSugg(i => Math.max(i - 1, -1));
    } else if (e.key === 'Enter' && activeSugg >= 0) {
      e.preventDefault(); selectSugg(sugg[activeSugg]);
    } else if (e.key === 'Escape') {
      setShowSugg(false); setActiveSugg(-1);
    }
  }

  // ─── Derived data ───────────────────────────────────────────────────────────
  const current  = data?.weather?.current;
  const daily    = data ? buildDaily(data.weather.daily) : [];
  const hourly   = data?.weather?.hourly && current
    ? buildHourly(data.weather.hourly, current.time) : [];
  const today    = daily[0] ?? null;
  const isDay    = current?.is_day ?? 1;
  const code     = current?.weather_code ?? 0;
  const wmo      = getWmo(code);
  const bg       = current ? getBg(code, isDay) : 'from-sky-400 via-blue-500 to-indigo-600';
  const muted    = 'text-white/55';
  const aqi      = data?.aqi ?? null;
  const aqiInfo  = aqiMeta(aqi);

  // Temperature range across all forecast days (for range bar in 5-day)
  const overallMin = daily.length ? Math.min(...daily.map(d => d.min)) : 0;
  const overallMax = daily.length ? Math.max(...daily.map(d => d.max)) : 1;
  const tempRange  = overallMax - overallMin || 1;

  return (
    <div className={`min-h-screen bg-gradient-to-br ${bg} transition-all duration-1000 flex flex-col items-center px-4 py-10`}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="w-full max-w-lg flex items-center justify-between mb-6">
        <div>
          <h1 className="text-white text-3xl font-bold tracking-tight drop-shadow-lg">🌍 Weather</h1>
          <p className={`text-xs mt-0.5 ${muted}`}>Real-time · Open-Meteo · No API key</p>
        </div>
        {/* °C / °F pill toggle */}
        <div className="flex rounded-full bg-white/15 border border-white/20 p-1 text-sm font-semibold gap-0.5">
          {['C', 'F'].map(u => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={`px-3 py-1 rounded-full transition-all ${
                unit === u ? 'bg-white text-blue-600 shadow-sm' : 'text-white/65 hover:text-white'
              }`}
            >
              °{u}
            </button>
          ))}
        </div>
      </div>

      {/* ── Search ─────────────────────────────────────────────────────────── */}
      <div className="w-full max-w-lg mb-3 relative">
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => sugg.length > 0 && setShowSugg(true)}
            onBlur={() => setTimeout(() => setShowSugg(false), 150)}
            onKeyDown={handleKeyDown}
            placeholder="Search city… (e.g. Mumbai, Paris, New York)"
            autoComplete="off"
            className="flex-1 rounded-full bg-white/90 backdrop-blur px-5 py-3 text-gray-800 placeholder-gray-400 shadow-lg text-sm outline-none focus:ring-2 focus:ring-white/60 transition"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="rounded-full bg-white px-5 py-3 text-blue-600 font-semibold text-sm shadow-lg hover:bg-sky-50 active:scale-95 transition-all disabled:opacity-50"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleGeolocate}
            disabled={loading}
            title="Use my location"
            aria-label="Use my location"
            className="w-12 rounded-full bg-white/20 border border-white/35 text-lg shadow hover:bg-white/30 active:scale-95 transition-all disabled:opacity-50 flex-shrink-0"
          >
            📍
          </button>
        </form>

        {/* Autocomplete dropdown — right-0 so it spans full container width */}
        {showSugg && sugg.length > 0 && (
          <ul className="absolute top-full left-0 right-0 mt-2 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl overflow-hidden z-50 border border-white/40">
            {sugg.map((s, i) => (
              <li
                key={`${s.name}-${i}`}
                onMouseDown={e => e.preventDefault()}
                onClick={() => selectSugg(s)}
                className={`flex items-center justify-between px-4 py-3 cursor-pointer transition ${
                  i === activeSugg ? 'bg-blue-50' : 'hover:bg-gray-50'
                } ${i > 0 ? 'border-t border-gray-100' : ''}`}
              >
                <div className="min-w-0">
                  <span className="text-gray-800 font-medium text-sm">{s.name}</span>
                  {s.region && <span className="text-gray-400 text-xs ml-2 truncate">{s.region}</span>}
                </div>
                <span className="text-gray-400 text-xs ml-3 flex-shrink-0">{s.country}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── Recent searches ─────────────────────────────────────────────────── */}
      {recent.length > 0 && !loading && (
        <div className="w-full max-w-lg flex gap-2 flex-wrap mb-5">
          {recent.map(city => (
            <button
              key={city}
              onClick={() => { setQuery(city); fetchWeather(`/api/weather?city=${encodeURIComponent(city)}`); }}
              className="rounded-full bg-white/15 border border-white/20 px-3 py-1 text-white text-xs hover:bg-white/25 transition"
            >
              🕐 {city}
            </button>
          ))}
        </div>
      )}

      {/* ── Error ──────────────────────────────────────────────────────────── */}
      {error && (
        <div className="w-full max-w-lg bg-red-500/75 backdrop-blur text-white rounded-2xl px-5 py-3 mb-5 text-sm text-center shadow-lg">
          ⚠️ {error}
        </div>
      )}

      {/* ── Loading skeleton ────────────────────────────────────────────────── */}
      {loading && <Skeleton />}

      {/* ── Weather content ──────────────────────────────────────────────────── */}
      {current && !loading && (
        <div className="w-full max-w-lg space-y-3">

          {/* Main card */}
          <div className="bg-white/15 backdrop-blur-xl border border-white/20 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden">
            {/* Large semi-transparent emoji decoration */}
            <span
              className="absolute -right-3 top-1/2 -translate-y-1/2 text-[9rem] opacity-[0.12] pointer-events-none select-none leading-none"
              aria-hidden="true"
            >
              {wmo.emoji}
            </span>

            <div className="relative z-10">
              {/* City + condition badge */}
              <div className="flex items-start gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold truncate leading-tight">
                    {data.city}
                    <span className={`font-normal text-sm ml-2 ${muted}`}>{data.country}</span>
                  </h2>
                </div>
                <span className="flex-shrink-0 bg-white/20 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-medium flex items-center gap-1.5">
                  <span className={wmo.anim} aria-hidden="true">{wmo.emoji}</span>
                  {wmo.label}
                </span>
              </div>

              {/* Big temperature + feels like */}
              <div className="flex items-end gap-2 mt-4">
                <p className="text-8xl font-thin leading-none tracking-tighter tabular-nums">
                  {cvtTemp(current.temperature_2m, unit)}
                </p>
                <div className="pb-4">
                  <p className="text-3xl font-light leading-none">{unitSym(unit)}</p>
                  <p className={`text-sm mt-2 ${muted} whitespace-nowrap`}>
                    Feels {cvtTemp(current.apparent_temperature, unit)}{unitSym(unit)}
                  </p>
                </div>
              </div>

              {/* H / L / UV */}
              {today && (
                <p className={`text-xs mt-1.5 ${muted}`}>
                  H: {cvtTemp(today.max, unit)}{unitSym(unit)}
                  &nbsp;·&nbsp;
                  L: {cvtTemp(today.min, unit)}{unitSym(unit)}
                  {today.uv != null && <>&nbsp;·&nbsp;UV {Math.round(today.uv)}</>}
                </p>
              )}

              {/* Sunrise / Sunset */}
              {today?.sunrise && (
                <div className="flex items-center gap-5 mt-5 pt-4 border-t border-white/15 text-sm flex-wrap gap-y-2">
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true">🌅</span>
                    <div>
                      <p className={`text-[10px] uppercase tracking-wide ${muted}`}>Sunrise</p>
                      <p className="font-medium text-sm">{to12h(today.sunrise)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true">🌇</span>
                    <div>
                      <p className={`text-[10px] uppercase tracking-wide ${muted}`}>Sunset</p>
                      <p className="font-medium text-sm">{to12h(today.sunset)}</p>
                    </div>
                  </div>
                  {current.precipitation > 0 && (
                    <div className="flex items-center gap-2 ml-auto">
                      <span aria-hidden="true">🌧️</span>
                      <div>
                        <p className={`text-[10px] uppercase tracking-wide ${muted}`}>Now</p>
                        <p className="font-medium text-sm">{current.precipitation.toFixed(1)} mm</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Stat tiles */}
          <div className="grid grid-cols-2 gap-2">
            <Tile
              icon="💧" label="Humidity"
              value={`${current.relative_humidity_2m}%`}
              sub={humDesc(current.relative_humidity_2m)}
            />
            <Tile
              icon="💨" label="Wind"
              value={`${Math.round(current.wind_speed_10m)} km/h ${windDir(current.wind_direction_10m)}`}
              sub={<>
                {windDesc(current.wind_speed_10m)}
                <span className="text-white/30"> · Gusts {Math.round(current.wind_gusts_10m)} km/h</span>
              </>}
            />
            <Tile
              icon="🌡️" label="Pressure"
              value={`${Math.round(current.pressure_msl)} hPa`}
              sub="Atmospheric"
            />
            <Tile
              icon="🌬️" label="Air Quality"
              value={aqi != null ? `AQI ${aqi}` : 'No data'}
              sub={aqiInfo
                ? <span className={aqiInfo.cls}>{aqiInfo.label}</span>
                : undefined}
            />
          </div>

          {/* Hourly forecast */}
          {hourly.length > 0 && (
            <div className="bg-white/15 backdrop-blur-xl border border-white/20 rounded-3xl px-4 pt-4 pb-3 text-white shadow-xl">
              <p className={`text-[10px] uppercase tracking-widest font-semibold mb-0.5 ${muted}`}>
                Hourly Forecast
              </p>
              <TempSparkline hours={hourly} />
              <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                {hourly.map(h => {
                  const hw = getWmo(h.code);
                  return (
                    <div
                      key={h.time}
                      className={`flex-shrink-0 flex flex-col items-center gap-1 rounded-2xl px-3 py-2.5 min-w-[58px] transition ${
                        h.isNow ? 'bg-white/25 ring-1 ring-white/30' : 'bg-white/10'
                      }`}
                    >
                      <p className="text-xs font-semibold text-white/75">{hourLabel(h.time, h.isNow)}</p>
                      <span className="text-xl" aria-hidden="true">{hw.emoji}</span>
                      <p className="text-sm font-bold">{cvtTemp(h.temp, unit)}{unitSym(unit)}</p>
                      {h.precipProb > 0 && (
                        <p className="text-[10px] text-blue-200">💧{h.precipProb}%</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5-day forecast */}
          <div className="bg-white/15 backdrop-blur-xl border border-white/20 rounded-3xl p-4 text-white shadow-xl">
            <p className={`text-[10px] uppercase tracking-widest font-semibold mb-1 ${muted}`}>
              5-Day Forecast
            </p>
            <div className="divide-y divide-white/10">
              {daily.map((day, i) => {
                const { emoji } = getWmo(day.code);
                return (
                  <div key={day.date} className="flex items-center gap-3 py-2.5">
                    <div className="w-14 flex-shrink-0">
                      <p className="text-sm font-semibold">{dayLabel(day.date, i === 0)}</p>
                      <p className={`text-[10px] ${muted}`}>{shortDate(day.date)}</p>
                    </div>
                    <span className="text-2xl w-8 text-center flex-shrink-0" aria-hidden="true">{emoji}</span>
                    <p className="text-xs text-blue-200 w-10 flex-shrink-0">
                      {day.precipProb != null && day.precipProb > 0 ? `💧 ${day.precipProb}%` : ''}
                    </p>
                    {/* Temperature range bar */}
                    <div className="flex-1 h-1.5 rounded-full bg-white/15 relative overflow-hidden">
                      <div
                        className="absolute h-full rounded-full bg-gradient-to-r from-sky-300 to-amber-300"
                        style={{
                          left:  `${((day.min - overallMin) / tempRange) * 100}%`,
                          width: `${((day.max - day.min) / tempRange) * 100}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-2.5 text-sm font-semibold flex-shrink-0 ml-2">
                      <span>{cvtTemp(day.max, unit)}{unitSym(unit)}</span>
                      <span className={muted}>{cvtTemp(day.min, unit)}{unitSym(unit)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

      {/* ── Idle state ─────────────────────────────────────────────────────── */}
      {!current && !loading && !error && (
        <div className="text-center mt-16 select-none">
          <p className="text-8xl mb-5 wx-cloudy inline-block">🌤️</p>
          <p className="text-white/85 text-xl font-semibold mt-2">Discover the Weather</p>
          <p className={`text-sm mt-2 ${muted}`}>Search any city or tap 📍 to use your location</p>
        </div>
      )}

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <p className={`text-[11px] mt-auto pt-10 ${muted}`}>
        Powered by Open-Meteo & Nominatim · Free · No API key required
      </p>
    </div>
  );
}
