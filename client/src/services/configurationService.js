import api from './api';

export const configurationService = {
  async list(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/configurations', { params: clean });
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/configurations', payload);
    return data.data.configuration;
  },
  async update(id, payload) {
    const { data } = await api.put(`/configurations/${id}`, payload);
    return data.data.configuration;
  },
  async remove(id) {
    const { data } = await api.delete(`/configurations/${id}`);
    return data;
  },
};
