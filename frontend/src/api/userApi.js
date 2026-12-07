import { apiClient } from './apiClient';

export const getUsers = (options) => apiClient.get('/users', options);

export const getUser = (id, options) =>
  apiClient.get(`/users/${encodeURIComponent(id)}`, options);

export const createUser = (user, options) =>
  apiClient.post('/users', user, options);

export const updateUser = (id, user, options) =>
  apiClient.put(`/users/${encodeURIComponent(id)}`, user, options);
