import api from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data.data;
  },
  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    return data.data;
  },
  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  async getMe() {
    const { data } = await api.get('/auth/me');
    return data.data.user;
  },
  async updateProfile(payload) {
    const { data } = await api.put('/auth/profile', payload);
    return data.data.user;
  },
  async changePassword(payload) {
    const { data } = await api.put('/auth/password', payload);
    return data;
  },
  async listUsers(params = {}) {
    const { data } = await api.get('/auth/users', { params });
    return data;
  },
  async updateUserByAdmin(id, payload) {
    const { data } = await api.patch(`/auth/users/${id}`, payload);
    return data.data.user;
  },
};
