import api from './api';

export const incidentService = {
  async list(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/incidents', { params: clean });
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/incidents', payload);
    return data.data.incident;
  },
  async update(id, payload) {
    const { data } = await api.put(`/incidents/${id}`, payload);
    return data.data.incident;
  },
};
