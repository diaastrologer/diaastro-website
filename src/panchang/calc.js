// Daily Panchang: Sun and Moon positions from astronomy-engine, Lahiri ayanamsa, times at the chosen city.
import { Body, Observer, SunPosition, EclipticGeoMoon, SearchRiseSet } from 'astronomy-engine';

export const CITIES = {
  Pune: [18.5204, 73.8567, 'Asia/Kolkata'], Mumbai: [19.076, 72.8777, 'Asia/Kolkata'],
  'New Delhi': [28.6139, 77.209, 'Asia/Kolkata'], Bengaluru: [12.9716, 77.5946, 'Asia/Kolkata'],
  Hyderabad: [17.385, 78.4867, 'Asia/Kolkata'], Chennai: [13.0827, 80.2707, 'Asia/Kolkata'],
  Kolkata: [22.5726, 88.3639, 'Asia/Kolkata'], Ahmedabad: [23.0225, 72.5714, 'Asia/Kolkata'],
  Jaipur: [26.9124, 75.7873, 'Asia/Kolkata'], Lucknow: [26.8467, 80.9462, 'Asia/Kolkata'],
  Dubai: [25.2048, 55.2708, 'Asia/Dubai'], Singapore: [1.3521, 103.8198, 'Asia/Singapore'],
  London: [51.5074, -0.1278, 'Europe/London'], 'New York': [40.7128, -74.006, 'America/New_York'],
  Toronto: [43.6532, -79.3832, 'America/Toronto'], Sydney: [-33.8688, 151.2093, 'Australia/Sydney'],
};

const TITHI = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
const NAKSHATRA = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
const YOGA = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyana', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
const KARANA = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti'];
const VARA = ['Ravivar (Sunday)', 'Somvar (Monday)', 'Mangalvar (Tuesday)', 'Budhvar (Wednesday)', 'Guruvar (Thursday)', 'Shukravar (Friday)', 'Shanivar (Saturday)'];
// Which eighth of the day (1 to 8), Sunday first.
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];
const CHOGHADIYA = ['Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'];
const FIRST_CHOGHADIYA = [0, 3, 6, 2, 5, 1, 4];
export const GOOD = ['Amrit', 'Shubh', 'Labh', 'Char'];

const mod = (x) => ((x % 360) + 360) % 360;
const ayanamsa = (d) => 23.85317 + 1.3969713 * ((d.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * 86400000));
const sun = (d) => SunPosition(d).elon;
const moon = (d) => EclipticGeoMoon(d).lon;
const angles = {
  tithi: [(d) => mod(moon(d) - sun(d)), 12],
  nakshatra: [(d) => mod(moon(d) - ayanamsa(d)), 360 / 27],
  yoga: [(d) => mod(moon(d) + sun(d) - 2 * ayanamsa(d)), 360 / 27],
  karana: [(d) => mod(moon(d) - sun(d)), 6],
};
const indexAt = (kind, d) => Math.floor(angles[kind][0](d) / angles[kind][1]);

function endsAt(kind, from) {
  const now = indexAt(kind, from);
  let low = from.getTime();
  let high = low;
  while (indexAt(kind, new Date(high)) === now) { low = high; high += 3600000; }
  while (high - low > 30000) {
    const mid = (low + high) / 2;
    if (indexAt(kind, new Date(mid)) === now) low = mid; else high = mid;
  }
  return new Date(high);
}

const tithiName = (i) => {
  if (i === 14) return 'Purnima';
  if (i === 29) return 'Amavasya';
  return TITHI[i % 15];
};
const karanaName = (i) => {
  if (i === 0) return 'Kimstughna';
  if (i >= 57) return ['Shakuni', 'Chatushpada', 'Naga'][i - 57];
  return KARANA[(i - 1) % 7];
};

// The instant of local midnight for a yyyy-mm-dd date in a time zone.
function localMidnight(date, zone) {
  const [y, m, d] = date.split('-').map(Number);
  const wanted = Date.UTC(y, m - 1, d);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(new Date(wanted)).map((p) => [p.type, Number(p.value)]));
  const offset = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - wanted;
  return new Date(wanted - offset);
}

export const today = (zone) => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date());

export function panchang(date, city) {
  const [lat, lon, zone] = CITIES[city];
  const observer = new Observer(lat, lon, 0);
  const midnight = localMidnight(date, zone);
  const sunrise = SearchRiseSet(Body.Sun, observer, 1, midnight, 1).date;
  const sunset = SearchRiseSet(Body.Sun, observer, -1, sunrise, 1).date;
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const at = (ms) => new Date(ms);
  const length = sunset - sunrise;
  const eighth = (n) => [at(sunrise.getTime() + ((n - 1) * length) / 8), at(sunrise.getTime() + (n * length) / 8)];
  const noon = sunrise.getTime() + length / 2;
  const tithi = indexAt('tithi', sunrise);
  const element = (kind, name) => ({ name, ends: endsAt(kind, sunrise) });
  return {
    zone, sunrise, sunset,
    vara: VARA[weekday],
    paksha: tithi < 15 ? 'Shukla Paksha' : 'Krishna Paksha',
    tithi: element('tithi', tithiName(tithi)),
    nakshatra: element('nakshatra', NAKSHATRA[indexAt('nakshatra', sunrise)]),
    yoga: element('yoga', YOGA[indexAt('yoga', sunrise)]),
    karana: element('karana', karanaName(indexAt('karana', sunrise))),
    rahu: eighth(RAHU[weekday]),
    yamaganda: eighth(YAMA[weekday]),
    gulika: eighth(GULIKA[weekday]),
    // Abhijit is not used on Wednesdays.
    abhijit: weekday === 3 ? null : [at(noon - length / 30), at(noon + length / 30)],
    brahma: [at(sunrise.getTime() - 96 * 60000), at(sunrise.getTime() - 48 * 60000)],
    choghadiya: Array.from({ length: 8 }, (_, i) => ({
      name: CHOGHADIYA[(FIRST_CHOGHADIYA[weekday] + i) % 7], time: eighth(i + 1),
    })),
  };
}
