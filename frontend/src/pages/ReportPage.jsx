import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MapPicker from '../components/MapPicker';
import api, { getErrorMessage } from '../services/api';

const categories = ['Household waste', 'Construction debris', 'Plastic waste', 'Overflowing bin', 'Other'];

export default function ReportPage() {
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const voiceRecognition = useRef(null);
  const [form, setForm] = useState({ title: '', description: '', category: categories[0], address: '', latitude: '', longitude: '' });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');

  useEffect(() => () => {
    if (voiceRecognition.current) {
      voiceRecognition.current.onstart = null;
      voiceRecognition.current.onend = null;
      voiceRecognition.current.onresult = null;
      voiceRecognition.current.onerror = null;
      voiceRecognition.current.abort();
    }
  }, []);

  function update(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })); }
  function toggleVoiceInput() {
    if (voiceRecognition.current) {
      voiceRecognition.current.stop();
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage('Voice dictation is not supported in this browser. You can type your description instead.');
      return;
    }

    const recognition = new Recognition();
    recognition.lang = navigator.language || 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    voiceRecognition.current = recognition;
    recognition.onstart = () => {
      setIsListening(true);
      setVoiceMessage('Listening. Describe the waste and nearby landmarks.');
    };
    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const phrase = event.results[index][0].transcript.trim();
        if (event.results[index].isFinal) finalText += `${phrase} `;
        else interimText += `${phrase} `;
      }
      if (finalText.trim()) {
        setForm((current) => ({
          ...current,
          description: [current.description.trim(), finalText.trim()].filter(Boolean).join(' '),
        }));
        setVoiceMessage('Text added. Review or edit your description before submitting.');
      } else if (interimText.trim()) {
        setVoiceMessage(`Hearing: ${interimText.trim()}`);
      }
    };
    recognition.onerror = (event) => {
      const messages = {
        'not-allowed': 'Microphone access was blocked. Allow microphone access in your browser settings and try again.',
        'no-speech': 'No speech was detected. Press the button and try again.',
        'audio-capture': 'No microphone was found. Connect or enable a microphone and try again.',
        network: 'Voice recognition needs an internet connection in this browser.',
      };
      voiceRecognition.current = null;
      setIsListening(false);
      setVoiceMessage(messages[event.error] || 'Voice input stopped unexpectedly. You can type your description instead.');
    };
    recognition.onend = () => {
      if (voiceRecognition.current === recognition) {
        voiceRecognition.current = null;
        setIsListening(false);
        setVoiceMessage('Voice input finished. Review or edit your description before submitting.');
      }
    };
    try {
      recognition.start();
    } catch {
      voiceRecognition.current = null;
      setIsListening(false);
      setVoiceMessage('Could not start voice input. Check microphone access and try again.');
    }
  }
  function setCoordinates(latitude, longitude) {
    setForm((current) => ({ ...current, latitude: latitude.toFixed(6), longitude: longitude.toFixed(6) }));
    setLocationMessage('Map pin selected. Add a recognizable street or area name below.');
  }
  function locateMe() {
    if (!navigator.geolocation) { setLocationMessage('This browser does not support location. Choose a point on the map instead.'); return; }
    setLocating(true); setLocationMessage('');
    navigator.geolocation.getCurrentPosition(({ coords }) => { setCoordinates(coords.latitude, coords.longitude); setLocationMessage('Your current position was captured. Please add an area or street name.'); setLocating(false); }, (geoError) => {
      const messages = { 1: 'Location permission was denied. Choose a point on the map instead.', 2: 'Your location is unavailable. Choose a point on the map instead.', 3: 'Location lookup took too long. Try again or choose a point on the map.' };
      setLocationMessage(messages[geoError.code] || 'Could not read your location. Choose a point on the map instead.'); setLocating(false);
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  }
  function chooseImage(event) {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type) || chosen.size > 5 * 1024 * 1024) {
      setError('Choose a JPG, PNG, or WebP image that is 5 MB or smaller.'); event.target.value = ''; setFile(null); return;
    }
    setError(''); setFile(chosen);
  }
  async function submit(event) {
    event.preventDefault(); setError('');
    if (!file) { setError('Add a photo so the collection team can see the issue.'); return; }
    if (!form.latitude || !form.longitude) { setError('Pin the waste location on the map or capture your current location.'); return; }
    setBusy(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.append(key, value));
      payload.append('image', file);
      const { data } = await api.post('/complaints', payload);
      navigate(`/track?search=${data.complaint.id}`, { state: { submitted: true, reportId: data.complaint.id } });
    } catch (requestError) { setError(getErrorMessage(requestError)); }
    finally { setBusy(false); }
  }

  return <section className="page-shell form-page"><div className="page-intro"><Link className="back-link" to="/dashboard">← Back to dashboard</Link><span className="eyebrow">HELP YOUR LOCAL TEAM</span><h1>Report a waste issue.</h1><p>Share what you saw and where you saw it. Your report goes directly to the community record.</p></div>
    <form className="report-layout" onSubmit={submit}>
      <div className="content-panel report-form-panel"><div className="panel-heading"><div><span className="form-kicker">THE DETAILS</span><h2>What needs attention?</h2></div><span className="required-note">* Required</span></div>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="form-stack"><label>Short title<input name="title" placeholder="e.g. Overflowing bins near the bus stop" minLength="4" maxLength="120" value={form.title} onChange={update} required /><small>Use a few words that describe what the team will find.</small></label>
          <label>Waste category<select name="category" value={form.category} onChange={update}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
          <label>Description<textarea name="description" rows="5" placeholder="Describe the waste and any useful nearby landmarks…" minLength="10" maxLength="3000" value={form.description} onChange={update} required /><small>10–3,000 characters.</small></label>
          <div className="voice-assistant"><button type="button" className={`button button-small ${isListening ? 'button-primary' : 'button-outline'}`} onClick={toggleVoiceInput} aria-pressed={isListening}>{isListening ? '■ Stop voice input' : '🎙 Speak description'}</button><small className="voice-assistant-help">Dictation uses your browser’s speech service. Review the text before submitting.</small>{voiceMessage && <small className={`voice-status${isListening ? ' is-listening' : ''}`} role="status" aria-live="polite">{voiceMessage}</small>}</div>
          <div className="upload-box" onClick={() => fileInput.current?.click()} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') fileInput.current?.click(); }} role="button" tabIndex="0"><span className="upload-icon">↥</span><div><strong>{file ? file.name : 'Add a photo of the waste'}</strong><small>{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · ready to upload` : 'JPG, PNG, or WebP · up to 5 MB · required'}</small></div><span className="upload-action">Browse</span><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} hidden /></div>
        </div>
        <div className="form-divider" /><div className="panel-heading location-heading"><div><span className="form-kicker">THE LOCATION</span><h2>Pin it on the map.</h2></div><button type="button" className="button button-outline button-small" onClick={locateMe} disabled={locating}>{locating ? <><span className="spinner" /> Finding you…</> : <>⌖ Use my location</>}</button></div>
        <p className="helper-copy">Allow location access or click the map to place a pin. You can drag the map to find the right spot.</p>
        <MapPicker latitude={form.latitude} longitude={form.longitude} onChoose={setCoordinates} />
        {locationMessage && <p className="location-message">{locationMessage}</p>}
        <div className="coordinate-row"><label>Latitude<input type="number" step="any" min="-90" max="90" name="latitude" placeholder="Click map or use GPS" value={form.latitude} onChange={update} required /></label><label>Longitude<input type="number" step="any" min="-180" max="180" name="longitude" placeholder="Click map or use GPS" value={form.longitude} onChange={update} required /></label></div>
        <label className="address-field">Area or street address<input name="address" placeholder="e.g. 12th Main Road, Indiranagar" minLength="3" maxLength="250" value={form.address} onChange={update} required /><small>A recognizable address helps the crew find the pin.</small></label>
        <div className="submit-row"><p>Your report will be visible on the community map.</p><button className="button button-primary button-large" disabled={busy}>{busy ? <><span className="spinner spinner-light" /> Sending…</> : <>Submit report <span>↗</span></>}</button></div>
      </div>
      <aside className="report-aside"><div className="aside-tip"><span>✳</span><h3>A clear report helps everyone.</h3><p>Include the closest landmark, how much waste there is, and anything that may help the collection team plan a visit.</p></div><div className="aside-safety"><b>Before you submit</b><p>Please don’t enter private information or go near unsafe waste. A safe distance is enough for a helpful photo.</p></div></aside>
    </form>
  </section>;
}
