import api from './api';

export const rollbackService = {
  async list(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/rollbacks', { params: clean });
    return data;
  },
  async getCandidates(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/rollbacks/candidates', { params: clean });
    return data.data.candidates;
  },
  async create(payload) {
    const { data } = await api.post('/rollbacks', payload);
    return data.data.rollback;
  },
};
