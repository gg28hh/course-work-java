import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, serializeQuery } from '../api/apiClient';

function makeResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: vi.fn().mockResolvedValue(body),
  };
}

describe('apiClient', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  it('returns decoded JSON for a successful response', async () => {
    fetch.mockResolvedValue(
      makeResponse(JSON.stringify({ products: [{ id: 4 }], totalProducts: 1 })),
    );

    await expect(apiClient.get('/products')).resolves.toEqual({
      products: [{ id: 4 }],
      totalProducts: 1,
    });
    expect(fetch).toHaveBeenCalledWith(
      '/backend/products',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('returns null for a successful empty 204 response', async () => {
    fetch.mockResolvedValue(makeResponse('', 204));

    await expect(apiClient.delete('/product/4')).resolves.toBeNull();
  });

  it('creates a safe HTTP error for an empty error response', async () => {
    fetch.mockResolvedValue(makeResponse('', 404));

    await expect(apiClient.get('/product/404')).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'http',
      status: 404,
      message: 'The request failed with status 404.',
      fieldErrors: {},
      path: null,
    });
  });

  it('preserves standardized backend messages and field-error arrays', async () => {
    fetch.mockResolvedValue(
      makeResponse(
        JSON.stringify({
          status: 400,
          message: 'Request validation failed.',
          path: '/users',
          fieldErrors: {
            email: ['Email must be valid!', 'Email is required!'],
            firstName: ['First name is required!'],
            ignored: 'Not an array',
          },
        }),
        400,
      ),
    );

    await expect(apiClient.post('/users', {})).rejects.toMatchObject({
      kind: 'http',
      status: 400,
      message: 'Request validation failed.',
      path: '/users',
      fieldErrors: {
        email: ['Email must be valid!', 'Email is required!'],
        firstName: ['First name is required!'],
      },
    });
    expect(fetch).toHaveBeenCalledWith(
      '/backend/users',
      expect.objectContaining({
        method: 'POST',
        body: '{}',
        headers: expect.any(Headers),
      }),
    );
  });

  it('serializes query values while retaining false and zero', async () => {
    expect(
      serializeQuery({
        page: 0,
        size: 4,
        inStock: false,
        name: 'mug',
        absent: null,
      }),
    ).toBe('page=0&size=4&inStock=false&name=mug');
  });

  it('distinguishes network errors from aborted requests', async () => {
    fetch.mockRejectedValueOnce(new TypeError('socket details are private'));
    await expect(apiClient.get('/users')).rejects.toMatchObject({
      kind: 'network',
      message: 'Unable to reach the store. Check your connection and try again.',
    });

    fetch.mockRejectedValueOnce(new DOMException('Aborted', 'AbortError'));
    await expect(apiClient.get('/users')).rejects.toMatchObject({
      kind: 'aborted',
      message: 'The request was cancelled.',
    });
  });

  it('does not expose malformed server error bodies', async () => {
    fetch.mockResolvedValue(makeResponse('<html>internal error</html>', 500));

    const request = apiClient.get('/users');

    await expect(request).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'http',
      status: 500,
      message: 'The request failed with status 500.',
    });
  });
});
