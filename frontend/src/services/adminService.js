import api from './api';

export const adminService = {
  login: (email, password) =>
    api.post('/admin/login', { email, password }).then((r) => {
      localStorage.setItem('mf_admin_token', r.data.token);
      localStorage.setItem('mf_admin_user', JSON.stringify(r.data.user));
      return r.data;
    }),

  me: () => api.get('/admin/me').then((r) => r.data),

  logout: () =>
    api.post('/admin/logout').finally(() => {
      localStorage.removeItem('mf_admin_token');
      localStorage.removeItem('mf_admin_user');
    }),

  // --- Self-service profile (admin + staff) ---
  updateProfile: (payload) =>
    api.put('/admin/profile', payload).then((r) => {
      localStorage.setItem('mf_admin_user', JSON.stringify(r.data.user));
      return r.data;
    }),
  changePassword: (payload) =>
    api.post('/admin/profile/password', payload).then((r) => {
      if (r.data.user) localStorage.setItem('mf_admin_user', JSON.stringify(r.data.user));
      return r.data;
    }),
  uploadAvatar: (file) => {
    const form = new FormData();
    form.append('avatar', file);
    return api
      .post('/admin/profile/avatar', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => {
        if (r.data.user) localStorage.setItem('mf_admin_user', JSON.stringify(r.data.user));
        return r.data;
      });
  },
  removeAvatar: () =>
    api.delete('/admin/profile/avatar').then((r) => {
      if (r.data.user) localStorage.setItem('mf_admin_user', JSON.stringify(r.data.user));
      return r.data;
    }),

  // --- Studio settings (global social links, admin only) ---
  settings: () => api.get('/admin/settings').then((r) => r.data),
  updateSettings: (payload) => api.put('/admin/settings', payload).then((r) => r.data),
  // Replaces database contents with an uploaded SQL backup. The server requires confirm === 'RESTORE'.
  restoreDatabaseBackup: (file) => {
    const form = new FormData();
    form.append('backup', file);
    form.append('confirm', 'RESTORE');
    return api
      .post('/admin/database-backup/restore', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  // Downloads the SQL database export. Errors come back as blobs, so read the JSON message from them.
  downloadDatabaseBackup: async () => {
    try {
      const r = await api.get('/admin/database-backup', { responseType: 'blob' });
      const disposition = r.headers['content-disposition'] || '';
      const named = disposition.match(/filename="?([^";]+)"?/);
      const filename = named?.[1] || `magicframes-backup-${new Date().toISOString().slice(0, 10)}.sql`;
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      let message = 'Backup failed.';
      try {
        message = JSON.parse(await err.response.data.text()).message || message;
      } catch {
        /* keep the generic message */
      }
      throw new Error(message);
    }
  },

  // --- Staff management (admin only) ---
  staff: (params = {}) => api.get('/admin/staff', { params }).then((r) => r.data.data),
  createStaff: (payload) => api.post('/admin/staff', payload).then((r) => r.data.data),
  updateStaff: (id, payload) => api.put(`/admin/staff/${id}`, payload).then((r) => r.data.data),
  resetStaffPassword: (id, password) =>
    api.post(`/admin/staff/${id}/reset-password`, { password }).then((r) => r.data),
  deleteStaff: (id) => api.delete(`/admin/staff/${id}`).then((r) => r.data),

  dashboard: () => api.get('/admin/dashboard').then((r) => r.data),

  albums: (params = {}) => api.get('/admin/albums', { params }).then((r) => r.data),
  albumCategories: () => api.get('/admin/albums/categories').then((r) => r.data.data),
  album: (id) => api.get(`/admin/albums/${id}`).then((r) => r.data.data),
  createAlbum: (payload) => api.post('/admin/albums', payload).then((r) => r.data),
  updateAlbum: (id, payload) => api.put(`/admin/albums/${id}`, payload).then((r) => r.data.data),
  // Album design (admin only). Returns { draft, published, has_previous, published_at }.
  getAlbumDesign: (id) => api.get(`/admin/albums/${id}/design`).then((r) => r.data.data),
  designPhotos: (id) => api.get(`/admin/albums/${id}/design/photos`).then((r) => r.data.data),
  saveAlbumDesign: (id, draft) => api.put(`/admin/albums/${id}/design`, draft).then((r) => r.data.data),
  publishAlbumDesign: (id) => api.post(`/admin/albums/${id}/design/publish`).then((r) => r.data.data),
  restoreAlbumDesign: (id) => api.post(`/admin/albums/${id}/design/restore`).then((r) => r.data.data),
  // Album cover: upload a file, import from a Drive or https link, or remove it. Each returns the updated album.
  uploadAlbumCover: (id, file) => {
    const form = new FormData();
    form.append('cover', file);
    return api
      .post(`/admin/albums/${id}/cover`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data);
  },
  importAlbumCover: (id, url) => api.post(`/admin/albums/${id}/cover/import`, { url }).then((r) => r.data.data),
  removeAlbumCover: (id) => api.delete(`/admin/albums/${id}/cover`).then((r) => r.data.data),
  deleteAlbum: (id) => api.delete(`/admin/albums/${id}`).then((r) => r.data),
  sync: (id) => api.post(`/admin/albums/${id}/sync`).then((r) => r.data),
  syncStatus: (id) => api.get(`/admin/albums/${id}/sync-status`).then((r) => r.data),
  analytics: (id) => api.get(`/admin/albums/${id}/analytics`).then((r) => r.data),
  share: (id) => api.get(`/admin/albums/${id}/share`).then((r) => r.data),
  enquiries: (id) => api.get(`/admin/albums/${id}/enquiries`).then((r) => r.data),
  deleteEnquiry: (id, enquiryId) =>
    api.delete(`/admin/albums/${id}/enquiries/${enquiryId}`).then((r) => r.data),
  comments: (id) => api.get(`/admin/albums/${id}/comments`).then((r) => r.data),
  enquiries: (params) => api.get('/admin/enquiries', { params }).then((r) => r.data),
  deleteEnquiry: (id) => api.delete(`/admin/enquiries/${id}`).then((r) => r.data),
  retryEnquiryCrm: (id) => api.post(`/admin/enquiries/${id}/retry-crm`).then((r) => r.data),
  legalPages: () => api.get('/admin/legal-pages').then((r) => r.data.data),
  updateLegalPage: (page, payload) =>
    api.put(`/admin/legal-pages/${page}`, payload).then((r) => r.data.data),
  sections: (id) => api.get(`/admin/albums/${id}/sections`).then((r) => r.data.data),
  updateSection: (id, eventId, payload) =>
    api.put(`/admin/albums/${id}/sections/${eventId}`, payload).then((r) => r.data.data),
  uploadSectionCover: (id, eventId, file, focus) => {
    const form = new FormData();
    form.append('cover', file);
    if (focus) {
      form.append('cover_focus_x', String(focus.x));
      form.append('cover_focus_y', String(focus.y));
    }
    return api
      .post(`/admin/albums/${id}/sections/${eventId}/cover`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data);
  },
  deleteSectionCover: (id, eventId) =>
    api.delete(`/admin/albums/${id}/sections/${eventId}/cover`).then((r) => r.data.data),
  updateSectionsOrder: (id, order) =>
    api.put(`/admin/albums/${id}/sections/order`, { order }).then((r) => r.data),
  galleryVideos: (id) => api.get(`/admin/albums/${id}/gallery-videos`).then((r) => r.data.data),
  updateGalleryPosters: (id, posters) =>
    api.put(`/admin/albums/${id}/gallery-videos`, { posters }).then((r) => r.data.data),
  updateGalleryOrder: (id, order) =>
    api.put(`/admin/albums/${id}/gallery-videos/order`, { order }).then((r) => r.data.data),

  getStoredUser: () => {
    try {
      return JSON.parse(localStorage.getItem('mf_admin_user'));
    } catch {
      return null;
    }
  },
};
