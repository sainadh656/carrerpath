import axios from 'axios';

const TOKEN_KEY = 'careerpath_token';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

client.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error.name === 'CanceledError') {
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      clearAuthToken();
    }

    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please check your connection and try again.'
        : null) ||
      error.message ||
      'Unable to reach the server';

    const normalizedError = new Error(message);
    normalizedError.status = error.response?.status;
    return Promise.reject(normalizedError);
  }
);

export async function loginUser(credentials, signal) {
  const { data } = await client.post('/users/login', credentials, { signal });
  if (data?.token) setAuthToken(data.token);
  return data;
}

export async function registerUser(payload, signal) {
  const { data } = await client.post('/users/register', payload, { signal });
  if (data?.token) setAuthToken(data.token);
  return data;
}

export async function getUserProfile(signal) {
  const { data } = await client.get('/users/profile', { signal });
  return data;
}

export async function updateUserProfile(payload, signal) {
  const { data } = await client.put('/users/profile', payload, { signal });
  return data;
}

export async function applyToJob(job, signal) {
  const { data } = await client.post('/users/applied-jobs', { job }, { signal });
  return data;
}

export async function withdrawAppliedJob(jobId, signal) {
  const { data } = await client.delete(`/users/applied-jobs/${jobId}`, { signal });
  return data;
}

export async function getCareerPaths(signal) {
  const { data } = await client.get('/paths', { signal });
  return Array.isArray(data) ? data : [];
}

export async function sendRoadmapChatMessage(payload, signal) {
  const { data } = await client.post('/chat', payload, { signal });
  return data;
}

export async function getJobs(params = {}, signal) {
  const { data } = await client.get('/jobs', { params, signal });
  return Array.isArray(data) ? data : [];
}

export default client;