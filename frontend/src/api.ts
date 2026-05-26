import axios from 'axios';

const API = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5206' });

export const apiGet = (url: string) => API.get(url).then(r => r.data);
export const apiPost = (url: string, data?: any) => API.post(url, data).then(r => r.data);

export const api = {
  // Health
  health: () => API.get('/api/health'),

  // Dashboard
  dashboard: () => API.get('/api/dashboard'),

  // Connections
  getConnections: () => API.get('/api/connections'),
  createConnection: (data: any) => API.post('/api/connections', data),
  verifyConnection: (id: string) => API.post(`/api/connections/${id}/verify`),
  deleteConnection: (id: string) => API.delete(`/api/connections/${id}`),
  copilotReadiness: (id: string) => API.get(`/api/connections/${id}/copilot-readiness`),

  // Jobs
  getJobs: () => API.get('/api/jobs'),
  createJob: (data: any) => API.post('/api/jobs', data),
  getJob: (id: string) => API.get(`/api/jobs/${id}`),
  startJob: (id: string) => API.post(`/api/jobs/${id}/start`),
  pauseJob: (id: string) => API.post(`/api/jobs/${id}/pause`),
  resumeJob: (id: string) => API.post(`/api/jobs/${id}/resume`),
  cancelJob: (id: string) => API.post(`/api/jobs/${id}/cancel`),
  deleteJob: (id: string) => API.delete(`/api/jobs/${id}`),
  getJobLogs: (id: string) => API.get(`/api/jobs/${id}/logs`),

  // Pre-scan & Risk
  runPrescan: (id: string) => API.post(`/api/jobs/${id}/prescan`),
  getPrescan: (id: string) => API.get(`/api/jobs/${id}/prescan`),
  getRisk: (id: string) => API.get(`/api/jobs/${id}/risk`),

  // AI
  aiChat: (messages: any[], jobId?: string) => API.post('/api/ai/chat', { messages, job_id: jobId }),

  // Reports
  exportReport: (id: string) => API.get(`/api/reports/export/${id}`),

  // Workstation
  workstationScan: () => API.get('/api/workstation/scan'),
};

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024, sizes = ['B','KB','MB','GB','TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatETA(seconds: number): string {
  if (!seconds || seconds <= 0) return '—';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds/60)}m ${seconds%60}s`;
  return `${Math.floor(seconds/3600)}h ${Math.floor((seconds%3600)/60)}m`;
}

export function timeAgo(iso: string): string {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h/24)}d ago`;
}
