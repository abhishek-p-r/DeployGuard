import api from './api';

export const assistantService = {
  async getStatus() {
    const { data } = await api.get('/assistant/status');
    return data;
  },

  async chat(payload) {
    const { data } = await api.post('/assistant/chat', payload);
    return data;
  },
};
