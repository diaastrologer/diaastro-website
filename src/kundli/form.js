export const EMPTY = {
  name: '', gender: '', day: '', month: '', year: '', date: '', hour: '', minute: '', ampm: '', time: '', placeText: '', place: null,
  latitude: '', longitude: '', offsetHours: '', chartStyle: 'north', ayanamsa: 'lahiri', fold: '',
};

const num = (v) => (v === '' || v === null ? null : Number(v));

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// '' until all three are chosen and the day exists in that month.
export function composeDate({ day, month, year }) {
  if (!day || !month || !year) return '';
  if (new Date(Number(year), Number(month) - 1, Number(day)).getDate() !== Number(day)) return '';
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function dateParts(f) {
  if (f.day || f.month || f.year || !f.date) return { day: f.day, month: f.month, year: f.year };
  const [year, month, day] = f.date.split('-').map((v) => String(Number(v)));
  return { day, month, year };
}

// 24-hour 'HH:MM', or '' until hour, minute and AM/PM are all chosen. 12 AM is midnight.
export function composeTime({ hour, minute, ampm }) {
  if (!hour || minute === '' || !ampm) return '';
  const h = (Number(hour) % 12) + (ampm === 'PM' ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function timeParts(f) {
  if (f.hour || f.minute || f.ampm || !f.time) return { hour: f.hour, minute: f.minute, ampm: f.ampm };
  const [h, m] = f.time.split(':').map(Number);
  return { hour: String(h % 12 || 12), minute: String(m), ampm: h < 12 ? 'AM' : 'PM' };
}

export function validate(f) {
  const errors = {};
  if (!f.name.trim()) errors.name = 'Please enter your name.';
  if (!f.gender) errors.gender = 'Please select a gender.';
  const { day, month, year } = dateParts(f);
  if (!f.date) errors.date = day && month && year ? 'That date does not exist. Please check the day.' : 'Please choose the day, month and year of birth.';
  else if (f.date < '1900-01-01' || f.date > today()) errors.date = 'Date must be between 1900 and today.';
  if (!f.time) errors.time = 'Please choose the hour, minute and AM/PM of birth.';
  const manual = f.latitude !== '' && f.longitude !== '' && f.offsetHours !== '';
  if (!f.place && !manual) errors.place = 'Please choose your birthplace from the list.';
  if (f.latitude !== '' && !(Math.abs(num(f.latitude)) <= 66)) errors.latitude = 'Latitude must be between -66 and 66.';
  if (f.longitude !== '' && !(Math.abs(num(f.longitude)) <= 180)) errors.longitude = 'Longitude must be between -180 and 180.';
  if (f.offsetHours !== '' && !(num(f.offsetHours) >= -12 && num(f.offsetHours) <= 14)) errors.offsetHours = 'UTC offset must be between -12 and 14.';
  return errors;
}

export function toRequest(f) {
  const birthPlace = {};
  if (f.place) birthPlace.placeId = f.place.id;
  if (f.latitude !== '') birthPlace.latitude = num(f.latitude);
  if (f.longitude !== '') birthPlace.longitude = num(f.longitude);
  if (f.offsetHours !== '') birthPlace.utcOffsetMinutes = Math.round(num(f.offsetHours) * 60);
  return {
    name: f.name.trim(), gender: f.gender, dateOfBirth: f.date, timeOfBirth: f.time, birthPlace,
    settings: { ayanamsa: f.ayanamsa }, ...(f.fold === '' ? {} : { fold: Number(f.fold) }),
  };
}
