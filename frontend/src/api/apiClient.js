const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/backend').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  constructor(message, { kind, status = null, fieldErrors = {}, path = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.path = path;
  }
}

function serializeQuery(query) {
  const params = new URLSearchParams();

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => params.append(key, String(item)));
      return;
    }

    params.set(key, String(value));
  });

  return params.toString();
}

function parseFieldErrors(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, messages]) => Array.isArray(messages))
      .map(([field, messages]) => [
        field,
        messages.filter((message) => typeof message === 'string'),
      ]),
  );
}

async function readBody(response) {
  const text = await response.text();
  if (!text.trim()) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function request(path, { method = 'GET', query, body, signal, headers } = {}) {
  const queryString = serializeQuery(query);
  const url = `${API_BASE_URL}${path}${queryString ? `?${queryString}` : ''}`;
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');

  if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new ApiError('The request was cancelled.', { kind: 'aborted' });
    }
    throw new ApiError(
      'Unable to reach the store. Check your connection and try again.',
      { kind: 'network' },
    );
  }

  const data = await readBody(response);
  if (!response.ok) {
    const message =
      typeof data?.message === 'string' && data.message.trim()
        ? data.message
        : `The request failed with status ${response.status}.`;

    throw new ApiError(message, {
      kind: 'http',
      status: response.status,
      fieldErrors: parseFieldErrors(data?.fieldErrors),
      path: typeof data?.path === 'string' ? data.path : null,
    });
  }

  return data;
}

export const apiClient = {
  get: (path, options) => request(path, options),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};

export { serializeQuery };
