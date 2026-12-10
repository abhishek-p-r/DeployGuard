import api from './api';

export const riskService = {
  async analyze(payload) {
    const { data } = await api.post('/risk/analyze', payload);
    return data.data.assessment;
  },
  async getHistory(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/risk/history', { params: clean });
    return data;
  },
  async getById(id) {
    const { data } = await api.get(`/risk/${id}`);
    return data.data.assessment;
  },
};
