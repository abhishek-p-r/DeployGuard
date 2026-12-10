import api from './api';

export const projectService = {
  async list(params = {}) {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/projects', { params: clean });
    return data;
  },
  async getById(id) {
    const { data } = await api.get(`/projects/${id}`);
    return data.data;
  },
  async create(payload) {
    const { data } = await api.post('/projects', payload);
    return data.data.project;
  },
  async update(id, payload) {
    const { data } = await api.put(`/projects/${id}`, payload);
    return data.data.project;
  },
  async remove(id) {
    const { data } = await api.delete(`/projects/${id}`);
    return data;
  },
};
