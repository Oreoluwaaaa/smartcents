import React, { useState } from 'react';
import { request } from '../api';

export default function Entry({ onLogin, initialSignup }) {
    const [signup, setSignup] = useState(initialSignup);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    async function submit(event) {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError('');
        try {
            if (signup) await request('/signup', fields);
            const { token } = await request('/login', { username: fields.username, password: fields.password });
            onLogin(token);
        } catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }
    return <section className="narrow"><h1>{signup ? 'Create an account' : 'Welcome back.'}</h1>
        <p className="intro">Keep track of your savings goals and the habit behind them.</p>
        <form onSubmit={submit}>
            {signup && <label>First name<input name="firstName" autoComplete="given-name" maxLength="80" required /></label>}
            <label>Username<input name="username" autoComplete="username" maxLength="100" required /></label>
            <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined} required /></label>
            {error && <p role="alert">{error}</p>}
            <button disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
            <button type="button" className="text" disabled={busy} onClick={() => { setSignup(!signup); setError(''); }}>{signup ? 'Sign in instead' : 'Create an account'}</button>
        </form></section>;
}
