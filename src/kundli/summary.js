export const position = (p) => `${p.degrees}° ${String(p.minutes).padStart(2, '0')}′ ${String(p.seconds).padStart(2, '0')}″`;
export const status = (p) => [p.retrograde && 'Retrograde', p.combust && 'Combust', p.dignity].filter(Boolean).join(', ') || '—';
export const rows = (k) => [k.ascendant, ...k.planets].map((p) => [
  p.name === 'Asc' ? 'Lagna' : p.name, p.sign, position(p), p.nakshatra.name, String(p.nakshatra.pada), String(p.house), status(p)]);
export const HEADINGS = ['Planet', 'Sign', 'Degree', 'Nakshatra', 'Pada', 'House', 'Status'];

export const details = (k) => [
  ['Lagna', k.ascendant.sign], ['Moon sign (Rashi)', k.moonSign], ['Sun sign (sidereal)', k.sunSign],
  ['Janma Nakshatra', k.nakshatra.name], ['Pada', String(k.nakshatra.pada)],
  ['Tithi', `${k.panchang.paksha} ${k.panchang.tithi}`], ['Yoga', k.panchang.yoga], ['Karana', k.panchang.karana],
  ['Weekday', k.panchang.vara], ['Vara (from sunrise)', k.panchang.hinduVara]];

export const birthLines = (k) => {
  const offset = k.meta.offsetMinutes;
  const abs = Math.abs(Math.round(offset));
  return [['Name', k.birth.name], ['Gender', { male: 'Male', female: 'Female', other: 'Not specified' }[k.birth.gender]],
    ['Date of birth', k.birth.date], ['Time of birth', k.birth.time], ['Place', k.birth.place],
    ['UTC offset', `${offset < 0 ? '-' : '+'}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`],
    ['Coordinates', `${k.birth.latitude.toFixed(4)}, ${k.birth.longitude.toFixed(4)}`],
    ['Ayanamsa', `${k.meta.ayanamsa} ${k.meta.ayanamsaDegrees.toFixed(4)}°`]];
};

export const copyText = (k) => [`Kundli of ${k.birth.name} (${k.birth.date} ${k.birth.time}, ${k.birth.place})`,
  ...rows(k).map((r) => `${r[0]}: ${r[1]} ${r[2]}, ${r[3]} pada ${r[4]}, house ${r[5]}`)].join('\n');
