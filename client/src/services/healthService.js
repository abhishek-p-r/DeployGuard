import api from './api';

export const healthService = {
  async getMetrics(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/health/metrics', { params: clean });
    return data.data;
  },
  async getStatus(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/health/status', { params: clean });
    return data.data;
  },
  async simulate(payload = {}) {
    const { data } = await api.post('/health/simulate', payload);
    return data.data;
  },
};
