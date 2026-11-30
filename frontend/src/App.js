import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, HashRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Entry from './components/Entry';
import Goals from './components/Goals';
import CheckIn from './components/CheckIn';
import { request } from './api';

function Pages({ preview }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [token, setToken] = useState(() => preview ? 'preview' : localStorage.getItem('token'));
    const [account, setAccount] = useState(null);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    const signOut = useCallback(() => {
        localStorage.removeItem('token'); setToken(null); setAccount(null); setError('');
        navigate('/login', { replace: true });
    }, [navigate]);
    const call = useCallback(async (path, data) => {
        try { return await (preview || request)(path, data, token); }
        catch (e) { if (e.status === 401) signOut(); throw e; }
    }, [preview, token, signOut]);
    useEffect(() => {
        if (!token || location.pathname === '/check-in') return;
        let active = true;
        function refresh() {
            call('/account').then(result => { if (active) { setAccount(result); setError(''); } })
                .catch(e => { if (active) setError(e.message); });
        }
        refresh();
        const midnight = new Date(); midnight.setHours(24,0,0,0);
        const timer = setTimeout(() => setRetry(n => n + 1), midnight.getTime() - Date.now());
        window.addEventListener('focus', refresh);
        return () => { active = false; clearTimeout(timer); window.removeEventListener('focus',refresh); };
    }, [call, location.pathname, token, retry]);
    function login(value) { localStorage.setItem('token', value); setToken(value); navigate('/goals', { replace:true }); }
    const entry = <Entry onLogin={login} initialSignup={location.pathname === '/signup'} />;
    const goals = error ? <p role="alert">{error} <button className="text" onClick={() => setRetry(n => n+1)}>Retry</button></p>
        : account ? <Goals account={account} update={async data => setAccount(await call('/savings',data))} /> : <p>Loading your goals…</p>;
    return <><header><div className="bar"><NavLink className="brand" to={token ? '/goals' : '/login'} aria-label="SmartCents home"><img className="brand-mark" src="/navbar.png" alt="" /><img className="brand-name" src="/navtext.png" alt="Smart Cents" /></NavLink>
        {token && <nav aria-label="Main"><NavLink to="/goals">Goals</NavLink><NavLink to="/check-in">Money check-in</NavLink></nav>}
        {token && !preview && <button className="quiet" onClick={signOut}>Sign out</button>}</div></header>
        <main>{preview && <p className="preview">Design preview · Sample account</p>}<Routes>
            <Route path="/login" element={token ? <Navigate to="/goals" replace /> : entry} />
            <Route path="/signup" element={token ? <Navigate to="/goals" replace /> : entry} />
            <Route path="/goals" element={token ? goals : <Navigate to="/login" replace />} />
            <Route path="/check-in" element={token ? <CheckIn send={input => call('/invest',{input})} /> : <Navigate to="/login" replace />} />
            <Route path="/invest" element={<Navigate to="/check-in" replace />} />
            <Route path="*" element={<Navigate to={token ? '/goals' : '/login'} replace />} />
        </Routes></main></>;
}

export default function App() {
    const preview = window.location.protocol === 'file:' && window.smartCentsPreview;
    const Router = preview ? HashRouter : BrowserRouter;
    return <Router><Pages preview={preview} /></Router>;
}
