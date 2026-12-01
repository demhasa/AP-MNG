// Small wrapper around fetch. Every request sends the session cookie and
// throws an Error with the Albanian message returned by the server.
async function request(method, url, body) {
  const options = { method, credentials: 'same-origin', headers: {} };

  if (body instanceof FormData) {
    options.body = body;
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch('/api' + url, options);
  } catch {
    throw new Error('Nuk mund të lidhemi me serverin. Kontrolloni lidhjen.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Ndodhi një gabim i papritur.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body ?? {}),
  put: (url, body) => request('PUT', url, body),
  delete: (url) => request('DELETE', url),
};

export function buildQuery(params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) query.set(key, value);
  });
  const text = query.toString();
  return text ? '?' + text : '';
}
