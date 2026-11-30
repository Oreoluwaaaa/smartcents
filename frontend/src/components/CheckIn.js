import React, { useState } from 'react';

export default function CheckIn({ send }) {
    const [message, setMessage] = useState('');
    const [reply, setReply] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    async function submit(event) {
        event.preventDefault(); setBusy(true); setError(''); setReply('');
        try { setReply((await send(message)).advice); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }
    return <section className="narrow"><h1>Money check-in</h1>
        <form onSubmit={submit}><label>What’s on your mind about money?
            <textarea value={message} onChange={e => setMessage(e.target.value)} required maxLength="2000" rows="5" /></label>
            <small>Your message is sent to Gemini for a short response.</small>
            <button disabled={busy || !message.trim()}>{busy ? 'Thinking…' : 'Check in'}</button></form>
        {error && <p role="alert">{error}</p>}{reply && <section className="response" aria-live="polite"><h2>Your check-in</h2><p>{reply}</p></section>}
    </section>;
}
