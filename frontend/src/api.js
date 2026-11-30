const origin = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:5050' : '');

export async function request(path, data, token) {
    if (!origin) throw new Error('The savings service is not connected yet.');
    const headers = { 'X-Time-Zone': Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (data) headers['Content-Type'] = 'application/json';
    let response;
    try {
        response = await fetch(origin.replace(/\/$/, '') + path, {
            method: data ? 'POST' : 'GET', headers, body: data ? JSON.stringify(data) : undefined
        });
    } catch {
        throw new Error('Could not reach SmartCents. Check your connection and try again.');
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = new Error(result.error || 'The request could not be completed.');
        error.status = response.status;
        throw error;
    }
    return result;
}
