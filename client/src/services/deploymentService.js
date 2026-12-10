import api from './api';

export const deploymentService = {
  async list(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/deployments', { params: clean });
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/deployments', payload);
    return data.data;
  },
  async getById(id) {
    const { data } = await api.get(`/deployments/${id}`);
    return data.data;
  },
  async simulate(id, payload = {}) {
    const { data } = await api.post(`/deployments/${id}/simulate`, payload);
    return data.data;
  },
  async cancel(id) {
    const { data } = await api.post(`/deployments/${id}/cancel`);
    return data.data;
  },
};
