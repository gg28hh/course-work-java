import { apiClient } from './apiClient';

export const getCategories = (query, options) =>
  apiClient.get('/categories', { ...options, query });

export const getCategory = (id, options) =>
  apiClient.get(`/category/${encodeURIComponent(id)}`, options);

export const createCategory = (category, options) =>
  apiClient.post('/category', category, options);

export const updateCategory = (id, category, options) =>
  apiClient.put(`/category/${encodeURIComponent(id)}`, category, options);

export const deleteCategory = (id, options) =>
  apiClient.delete(`/category/${encodeURIComponent(id)}`, options);
