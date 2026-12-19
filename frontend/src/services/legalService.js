import api from './api';

// Public read of the Privacy Policy and Terms of Service text.
export const legalService = {
  get: (page) => api.get(`/public/legal/${page}`).then((r) => r.data.data),
};
