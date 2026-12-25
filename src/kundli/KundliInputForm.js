import React, { useState } from 'react';
import BirthPlaceAutocomplete from './BirthPlaceAutocomplete';
import DateOfBirth from './DateOfBirth';
import TimeOfBirth from './TimeOfBirth';

export default function KundliInputForm({ form, set, errors, loading, slow, onSubmit, remember, setRemember, onForget }) {
  const [advanced, setAdvanced] = useState(false);
  const field = (key, label, child) => (
    <div className="k-field">
      <label htmlFor={`k-${key}`}>{label}</label>
      {child}
      {errors[key] && <span className="k-error" role="alert">{errors[key]}</span>}
    </div>
  );
  const input = (key, props) => <input id={`k-${key}`} value={form[key]} onChange={(e) => set({ [key]: e.target.value, fold: '' })} {...props} />;
  const problems = errors.form ? [errors.form] : Object.entries(errors).filter(([key]) => key !== 'needsFold').map(([, text]) => text);
  const showAdvanced = advanced || errors.latitude || errors.longitude || errors.offsetHours;

  return (
    <form className="k-card k-form" onSubmit={onSubmit} noValidate>
      {field('name', 'Full name', input('name', { type: 'text', maxLength: 80, placeholder: 'Enter your name' }))}
      <fieldset className="k-field">
        <legend>Gender</legend>
        <div className="k-radios">
          {[['male', 'Male'], ['female', 'Female'], ['other', 'Other / Prefer not to say']].map(([v, l]) => (
            <label key={v}><input type="radio" name="gender" checked={form.gender === v} onChange={() => set({ gender: v })} /> {l}</label>
          ))}
        </div>
        {errors.gender && <span className="k-error" role="alert">{errors.gender}</span>}
      </fieldset>
      <div className="k-row">
        {field('date', 'Date of birth', <DateOfBirth form={form} onChange={set} />)}
        {field('time', 'Time of birth', <TimeOfBirth form={form} onChange={set} />)}
      </div>
      {field('place', 'Place of birth', (
        <BirthPlaceAutocomplete text={form.placeText} selected={form.place}
          onChange={(placeText, place) => set({ placeText, place, latitude: '', longitude: '', offsetHours: '', fold: '' })} />
      ))}
      {(errors.needsFold || form.fold !== '') && field('fold', 'The clock showed this time twice. Which one?', (
        <select id="k-fold" value={form.fold} onChange={(e) => set({ fold: e.target.value })}>
          <option value="">Choose…</option><option value="0">First (earlier)</option><option value="1">Second (later)</option>
        </select>
      ))}

      <button type="button" className="k-link" aria-expanded={!!showAdvanced} onClick={() => setAdvanced(!advanced)}>
        {showAdvanced ? '−' : '+'} Advanced settings
      </button>
      {showAdvanced && (
        <div className="k-advanced">
          <div className="k-row">
            {field('latitude', 'Latitude (north +)', input('latitude', { type: 'number', step: 'any', placeholder: form.place ? String(form.place.lat) : '' }))}
            {field('longitude', 'Longitude (east +)', input('longitude', { type: 'number', step: 'any', placeholder: form.place ? String(form.place.lon) : '' }))}
          </div>
          <div className="k-row">
            {field('offsetHours', 'UTC offset in hours', input('offsetHours', { type: 'number', step: 0.25, placeholder: 'Automatic (India 5.5)' }))}
            {field('ayanamsa', 'Ayanamsa', <select id="k-ayanamsa" value={form.ayanamsa} onChange={(e) => set({ ayanamsa: e.target.value })}><option value="lahiri">Lahiri / Chitrapaksha</option></select>)}
          </div>
          {field('chartStyle', 'Chart style', (
            <select id="k-chartStyle" value={form.chartStyle} onChange={(e) => set({ chartStyle: e.target.value })}>
              <option value="north">North Indian</option><option value="south">South Indian</option>
            </select>
          ))}
          <small>Vedic sidereal zodiac, whole-sign houses, mean Rahu and Ketu.</small>
        </div>
      )}

      <label className="k-check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep these details on this device</label>
      {remember && <button type="button" className="k-link" onClick={onForget}>Delete saved details</button>}
      {problems.length > 0 && (
        <div className="k-warning" role="alert">
          <strong>Please check:</strong>
          <ul>{problems.map((text) => <li key={text}>{text}</li>)}</ul>
        </div>
      )}
      <button type="submit" className="k-primary" disabled={loading}>{loading ? 'Calculating your chart…' : 'Generate My Free Kundli'}</button>
      {slow && <p className="k-note" role="status">The server is waking up. This can take about a minute.</p>}
      <p className="k-note">No sign-up. Your birth details are used only to calculate the chart and are not saved on our server.</p>
    </form>
  );
}
