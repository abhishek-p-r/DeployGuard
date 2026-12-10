import api from './api';

export const dashboardService = {
  async getStats(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/dashboard/stats', { params: cleanParams });
    return data.data;
  },
  async getActivity(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/dashboard/activity', { params: cleanParams });
    return data.data;
  },
};
