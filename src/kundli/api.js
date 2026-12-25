const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

async function call(path, options) {
  const res = await fetch(`${BASE_URL}${path}`, options);
  const data = await res.json().catch(() => null);
  if (!data || !data.success) {
    const error = new Error((data && data.error) || 'The server is not responding. Please try again.');
    error.field = data && data.field;
    throw error;
  }
  return data;
}

export const searchPlaces = (q, signal) => call(`/api/places?q=${encodeURIComponent(q)}`, { signal });
export const generateKundli = (body) => call('/api/kundli/generate', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
