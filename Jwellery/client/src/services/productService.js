import api from './api';

const multipartConfig = (data) =>
  data instanceof FormData ? { headers: { 'Content-Type': undefined } } : undefined;

export const productService = {
  // Public Storefront Routes
  getProducts: (params = {}) => api.get('/products', { params }),
  getFeatured: (params) => api.get('/products/featured', { params }),
  getDiamondRings: (params) => api.get('/products/diamond-rings', { params }),
  getBySlug: (slug) => api.get(`/products/slug/${slug}`),
  search: (params) => api.get('/products/search', { params }),

  // Admin Operations (Connected to Backend API)
  getAdminProducts: (params = {}) => api.get('/products/admin/list', { params }),
  getById: (id) => api.get(`/products/admin/${id}`),
  create: (data) => api.post('/products', data, multipartConfig(data)),
  update: (id, data) => api.put(`/products/${id}`, data, multipartConfig(data)),
  deleteImage: (productId, imageId) => api.delete(`/products/${productId}/images/${imageId}`),
  toggleStatus: (id) => api.patch(`/products/${id}/toggle-status`),
  delete: (id) => api.delete(`/products/${id}`),
};
