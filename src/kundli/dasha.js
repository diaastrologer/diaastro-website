// Vimshottari and Yogini dasha, from the sidereal Moon longitude at birth.
// Times are the birthplace's civil time, held as UTC milliseconds so the viewer's time zone cannot shift them.
export const YEAR_DAYS = 365.25;
const YEAR = YEAR_DAYS * 86400000;
const NAK_SPAN = 360 / 27;

export const LEVELS = ['Mahadasha', 'Antardasha', 'Pratyantardasha', 'Sookshma', 'Prana'];
export const SYSTEMS = {
  vimshottari: {
    label: 'Vimshottari', levels: 5,
    cycle: [['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7], ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17]],
    first: (nakshatra) => nakshatra % 9,
  },
  yogini: {
    label: 'Yogini', levels: 2,
    cycle: [['Mangala (Moon)', 1], ['Pingala (Sun)', 2], ['Dhanya (Jupiter)', 3], ['Bhramari (Mars)', 4], ['Bhadrika (Mercury)', 5], ['Ulka (Saturn)', 6], ['Siddha (Venus)', 7], ['Sankata (Rahu)', 8]],
    first: (nakshatra) => (nakshatra + 3) % 8, // (nakshatra number + 3) / 8, counting Ashwini as 1
  },
};

export const birthMillis = (k) => Date.parse(`${k.birth.date}T${k.birth.time}Z`);
export const moonLongitude = (k) => k.planets.find((p) => p.name === 'Moon').longitude;

const total = (system) => SYSTEMS[system].cycle.reduce((sum, [, years]) => sum + years, 0);

function period(system, index, start, length) {
  const [lord] = SYSTEMS[system].cycle[index];
  return { lord, index, start, end: start + length };
}

// Mahadashas from the one running at birth until 120 years after birth.
export function mahadashas(system, moon, birth) {
  const { cycle, first } = SYSTEMS[system];
  const position = (moon < 0 ? (moon % 360) + 360 : moon % 360) / NAK_SPAN;
  const nakshatra = Math.floor(position);
  let index = first(nakshatra);
  let start = birth - (position - nakshatra) * cycle[index][1] * YEAR;
  const list = [];
  while (start < birth + 120 * YEAR) {
    const next = period(system, index, start, cycle[index][1] * YEAR);
    list.push(next);
    start = next.end;
    index = (index + 1) % cycle.length;
  }
  return list;
}

// The Mahadashas worth listing: a lifetime for Vimshottari; two Yogini rounds, and at least one ahead of today.
export function shownMahadashas(system, moon, birth, now) {
  const until = system === 'yogini' ? Math.max(birth + 72 * YEAR, now + 36 * YEAR) : birth + 100 * YEAR;
  return mahadashas(system, moon, birth).filter((p) => p.end > birth && p.start < until);
}

// Sub-periods share the parent in proportion to each lord's years, starting with the parent's lord.
export function subPeriods(system, parent) {
  const { cycle } = SYSTEMS[system];
  const length = parent.end - parent.start;
  let start = parent.start;
  return cycle.map((_, n) => {
    const index = (parent.index + n) % cycle.length;
    const next = period(system, index, start, (length * cycle[index][1]) / total(system));
    start = next.end;
    return next;
  });
}

// The periods running at a given moment, one per level.
export function runningAt(system, moon, birth, when) {
  let list = mahadashas(system, moon, birth);
  const chain = [];
  for (let level = 0; level < SYSTEMS[system].levels; level += 1) {
    const found = list.find((p) => when >= p.start && when < p.end);
    if (!found) break;
    chain.push(found);
    list = subPeriods(system, found);
  }
  return chain;
}

export const pad = (n) => String(n).padStart(2, '0');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function formatWhen(ms, withTime) {
  const d = new Date(ms);
  const date = `${pad(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return withTime ? `${date}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : date;
}

// Time left in the first mahadasha at birth, as years, months and days.
export function balanceAtBirth(system, moon, birth) {
  const first = mahadashas(system, moon, birth)[0];
  const years = (first.end - birth) / YEAR;
  const y = Math.floor(years);
  const months = (years - y) * 12;
  const m = Math.floor(months);
  return { lord: first.lord, text: `${y} years ${m} months ${Math.floor((months - m) * (YEAR_DAYS / 12))} days` };
}

// "Now" on the same civil clock as the birth, using the birthplace's UTC offset.
export const nowAt = (k) => Date.now() + k.meta.offsetMinutes * 60000;
