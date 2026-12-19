import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import {
  handleClientSeoRequest,
  isStaticMode,
  setStaticMode,
} from './clientSeoEngine';

const rawApiUrl = (import.meta as any).env?.VITE_API_URL?.trim();
const isDev = Boolean((import.meta as any).env?.DEV);
export const API_BASE = rawApiUrl
  ? `${rawApiUrl.replace(/\/+$/, '').replace(/\/api\/v1$/, '')}/api/v1`
  : isDev
    ? '/api/v1'
    : 'https://seo-checkerr-backend.onrender.com/api/v1';

const runClientAdapter = async (cfg: AxiosRequestConfig): Promise<AxiosResponse> => {
  const result = await handleClientSeoRequest(cfg);
  if (result.status >= 400) {
    const err: any = new Error(result.data?.error || 'Request failed');
    err.response = {
      status: result.status,
      statusText: 'Error',
      data: result.data,
      headers: {},
      config: cfg,
    };
    err.config = cfg;
    throw err;
  }
  return {
    data: result.data,
    status: result.status,
    statusText: 'OK',
    headers: {},
    config: cfg as any,
  };
};

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (isStaticMode()) {
    config.adapter = runClientAdapter;
  }
  return config;
});

api.interceptors.response.use(
  async (response) => {
    if (
      typeof response.data === 'string' &&
      response.data.trim().toLowerCase().startsWith('<!doctype html')
    ) {
      setStaticMode(true);
      return runClientAdapter(response.config);
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Detect static hosting (e.g. Render Static Site returning plain text/HTML 404 for /api/v1/*)
    const isJsonBackend404 =
      error.response?.status === 404 &&
      typeof error.response?.data === 'object' &&
      error.response?.data !== null &&
      typeof error.response?.data?.error === 'string';

    const isStaticHostMissingApi =
      originalRequest &&
      !originalRequest._clientFallbackTried &&
      ((error.response?.status === 404 && !isJsonBackend404) ||
        (error.code === 'ERR_NETWORK' &&
          typeof window !== 'undefined' &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1'));

    if (isStaticHostMissingApi) {
      originalRequest._clientFallbackTried = true;
      setStaticMode(true);
      return runClientAdapter(originalRequest);
    }

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshRes = await axios.post(`${API_BASE}/auth/refresh`, {}, { withCredentials: true });
        const newToken = refreshRes.data.accessToken;
        localStorage.setItem('accessToken', newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshErr) {
        localStorage.removeItem('accessToken');
        window.location.href = '/login';
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);
