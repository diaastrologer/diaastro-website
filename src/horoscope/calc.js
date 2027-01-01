// Daily horoscope by Moon sign (Chandra gochar): which house the Moon is in today, counted from each rashi.
// Readings are general guidance for Ruchi ji to review.
import { EclipticGeoMoon } from 'astronomy-engine';

export const RASHI = [
  ['Aries', 'Mesh', 'मेष', '♈'], ['Taurus', 'Vrishabh', 'वृषभ', '♉'], ['Gemini', 'Mithun', 'मिथुन', '♊'],
  ['Cancer', 'Kark', 'कर्क', '♋'], ['Leo', 'Simha', 'सिंह', '♌'], ['Virgo', 'Kanya', 'कन्या', '♍'],
  ['Libra', 'Tula', 'तुला', '♎'], ['Scorpio', 'Vrishchik', 'वृश्चिक', '♏'], ['Sagittarius', 'Dhanu', 'धनु', '♐'],
  ['Capricorn', 'Makar', 'मकर', '♑'], ['Aquarius', 'Kumbh', 'कुंभ', '♒'], ['Pisces', 'Meen', 'मीन', '♓'],
];

// Index 0 = Moon in the 1st house from your rashi. tone: good, steady or care.
export const HOUSES = [
  { tone: 'good', day: 'The Moon is in your own sign, so you feel things clearly and people notice you.', work: 'Put your idea forward and start what you have been postponing.', love: 'Say what you feel simply and warmly.', self: 'Give yourself some quiet time as well.' },
  { tone: 'steady', day: 'Your attention turns to money, family and the words you use.', work: 'Review accounts and pending payments before taking on anything new.', love: 'A gentle tone at home goes a long way.', self: 'Eat on time and choose simple food.' },
  { tone: 'good', day: 'Courage and energy are with you today.', work: 'A good day for calls, messages, short trips and follow-ups.', love: 'Reach out to a brother, sister or friend.', self: 'Movement will lift your mood.' },
  { tone: 'care', day: 'Your mind may feel sensitive and drawn towards home.', work: 'Finish routine tasks and avoid hurried decisions.', love: 'Listen more than you argue.', self: 'Rest well and keep the evening calm.' },
  { tone: 'steady', day: 'Your creativity is active, though plans may need a second look.', work: 'Good for learning and planning. Check details before you commit.', love: 'Make time for children or someone you love.', self: 'Let worries go with a few minutes of prayer or breathing.' },
  { tone: 'good', day: 'You have the strength to clear obstacles and pending work.', work: 'Tackle the difficult task first.', love: 'Small acts of help are appreciated.', self: 'A good day to restart a healthy routine.' },
  { tone: 'good', day: 'Partnerships and company bring comfort today.', work: 'Meetings and agreements go better when you work together.', love: 'A pleasant day to spend time with your partner.', self: 'Keep a balance between others and yourself.' },
  { tone: 'care', day: 'This is the Moon in your eighth house, so go gently.', work: 'Avoid risks and big commitments. Double-check everything.', love: 'Do not react to a passing remark.', self: 'Drive carefully, slow down and rest.' },
  { tone: 'steady', day: 'Your thoughts turn to faith, teachers and the bigger picture.', work: 'Steady effort counts more than quick results.', love: 'Share a meaningful conversation.', self: 'Gratitude practice helps today.' },
  { tone: 'good', day: 'Work and reputation are in focus, and effort is seen.', work: 'Take the lead on an important task.', love: 'Keep some energy for home after work.', self: 'Take short breaks between tasks.' },
  { tone: 'good', day: 'A supportive day for gains, friends and wishes.', work: 'Follow up on what is due to you and connect with your network.', love: 'Enjoy time with friends and loved ones.', self: 'Your spirits are high. Use them well.' },
  { tone: 'care', day: 'Energy is lower and the mind wants some distance.', work: 'Watch your spending and finish old work instead of starting new.', love: 'Avoid assumptions and ask kindly.', self: 'Sleep early and reduce screen time.' },
];

// Sunday first: ruling planet and its colour.
const DAY = [['Sun', 'Orange'], ['Moon', 'White'], ['Mars', 'Red'], ['Mercury', 'Green'], ['Jupiter', 'Yellow'], ['Venus', 'Pink'], ['Saturn', 'Dark blue']];

export function horoscope(now = new Date()) {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
  const morning = new Date(`${date}T06:00:00+05:30`);
  const ayanamsa = 23.85317 + 1.3969713 * ((morning.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * 86400000));
  const moon = Math.floor((((EclipticGeoMoon(morning).lon - ayanamsa) % 360) + 360) % 360 / 30);
  const [lord, colour] = DAY[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return {
    date, moon, lord, colour,
    signs: RASHI.map(([name, hindi, devanagari, symbol], i) => {
      const house = ((moon - i + 12) % 12) + 1;
      return { name, hindi, devanagari, symbol, house, ...HOUSES[house - 1] };
    }),
  };
}
