import client from './client';

export const listReadings = (page, limit = 10) =>
  client.get('/readings', { params: { page, limit } }).then((res) => res.data);
export const createReading = (data) => client.post('/readings', data).then((res) => res.data.reading);
export const updateReading = (id, data) => client.put(`/readings/${id}`, data).then((res) => res.data.reading);
export const deleteReading = (id) => client.delete(`/readings/${id}`);
