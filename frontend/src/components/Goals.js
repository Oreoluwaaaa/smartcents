import React, { useState } from 'react';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const format = value => currency.format(value);
const periods = { daily: ['day','today'], weekly: ['week','this week'], monthly: ['month','this month'] };

function Rhythm({ value }) {
    return <label>Savings rhythm<select name="rhythm" defaultValue={value}>
        <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
    </select></label>;
}

export default function Goals({ account, update }) {
    const [panel, setPanel] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const pending = React.useRef(null);
    const goals = Object.entries(account.goals);
    const { count, saved, rhythm } = account.streak;
    const [unit, when] = periods[rhythm];
    function open(kind, name) {
        setPanel({ kind, name }); setError(''); setNotice(''); pending.current = null;
    }
    async function submit(event) {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const payload = { action: panel.kind, ...(panel.name && { name: panel.name }), ...fields };
        const signature = JSON.stringify(payload);
        if (pending.current?.signature !== signature) pending.current = { signature, requestId: crypto.randomUUID() };
        setBusy(true); setError('');
        try {
            await update({ ...payload, requestId: pending.current.requestId });
            setNotice({ create: 'Goal added.', contribute: 'Contribution saved.', rhythm: 'Rhythm updated.', delete: 'Goal deleted.' }[panel.kind]);
            setPanel(null); pending.current = null;
        } catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }
    return <section>
        <div className="title"><h1>Savings goals</h1><button disabled={busy} onClick={() => open('create')}>Add goal</button></div>
        <div className="streak"><span aria-hidden="true">🔥</span><div><strong>{count ? count + '-' + unit + ' streak' : 'Start your streak'}</strong>
            <small>{saved ? 'You saved ' + when + '.' : count ? 'Save ' + when + ' to keep it going.' : 'Your first contribution starts your ' + rhythm + ' streak.'}</small></div>
            <button className="text" disabled={busy} onClick={() => open('rhythm')}>Change rhythm</button></div>
        {goals.map(([name,[target,balance]]) => <article key={name} className="goal">
            <div className="goal-heading"><h2>{name}</h2><button className="text" disabled={busy} onClick={() => open('contribute',name)}>Add money</button></div>
            <div className="numbers"><strong>{format(balance)}</strong><span> of {format(target)}</span></div>
            <progress aria-label={name + ' progress'} max={Math.max(1,target)} value={Math.min(Math.max(1,target),balance)} />
            <div className="foot"><span>{balance >= target ? 'Goal reached' : format(target - balance) + ' to go'}</span>
            <button disabled={busy} className="quiet" aria-label={'Delete ' + name} onClick={() => open('delete',name)}>Delete</button></div></article>)}
        {!goals.length && <p className="empty">What are you saving for? Add your first goal to get started.</p>}
        <p role="status">{notice}</p>
        {panel && <dialog key={panel.kind + (panel.name || '')} ref={node => { if (node && !node.open) node.showModal(); }} onCancel={e => { if (busy) e.preventDefault(); else setPanel(null); }} aria-labelledby="form-title">
            <h2 id="form-title">{{create:'Add a goal',contribute:'Add money',rhythm:'Change rhythm',delete:'Delete goal?'}[panel.kind]}</h2>
            <form onSubmit={submit}>
                {panel.name && <p>{panel.name}</p>}
                {panel.kind === 'create' && <><label>Goal name<input autoFocus name="name" maxLength="100" required /></label>
                    <label>Target amount ($)<input type="number" name="target" step=".01" min=".01" max="999999999" required /></label></>}
                {panel.kind === 'contribute' && <label>Contribution ($)<input autoFocus type="number" name="amount" step=".01" min=".01" max="999999999" required /></label>}
                {(panel.kind === 'rhythm' || (panel.kind === 'create' && !goals.length)) && <Rhythm value={rhythm} />}
                {panel.kind === 'delete' && <p>This removes the goal and its balance. Your streak history stays.</p>}
                {error && <p role="alert">{error}</p>}
                <div className="actions"><button disabled={busy}>{busy ? 'Saving…' : {create:'Add goal',contribute:'Save contribution',rhythm:'Save rhythm',delete:'Delete goal'}[panel.kind]}</button>
                    <button className="text" disabled={busy} type="button" onClick={() => setPanel(null)}>Cancel</button></div>
            </form></dialog>}
    </section>;
}
