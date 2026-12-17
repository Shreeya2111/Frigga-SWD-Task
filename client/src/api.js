// Every call to the backend lives in this file
const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

// Carries the server's message and, for validation errors, a message per field
export class ApiError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.details = details;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.');
  }

  if (response.status === 204) return null; // deleted, nothing to read

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed (${response.status})`, data?.details);
  }
  if (data === null) {
    throw new ApiError('The server sent an unexpected response. Check VITE_API_URL.');
  }
  return data;
}

const bugPath = (id) => `/bugs/${encodeURIComponent(id)}`;

export function listBugs({ status, severity } = {}) {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (severity) query.set('severity', severity);
  return request(query.size ? `/bugs?${query}` : '/bugs');
}

export const getBug = (id) => request(bugPath(id));
export const getSimilarBugs = (id) => request(`${bugPath(id)}/similar`);
export const createBug = (bug) => request('/bugs', { method: 'POST', body: bug });
export const updateBug = (id, changes) => request(bugPath(id), { method: 'PATCH', body: changes });
export const deleteBug = (id) => request(bugPath(id), { method: 'DELETE' });
