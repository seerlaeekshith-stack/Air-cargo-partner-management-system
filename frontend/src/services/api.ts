const API_URL = 'http://localhost:5000/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('cargolink_token');
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Only content-type JSON if it's not FormData (for contract file uploads)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message = errorBody.error || `HTTP error! Status: ${response.status}`;
    
    // Auto-logout if unauthorized/token expired
    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem('cargolink_token');
      localStorage.removeItem('cargolink_user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    
    throw new Error(message);
  }

  return response.json();
}

export const api = {
  // Generic Methods
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body: any) => request<T>(path, { 
    method: 'POST', 
    body: body instanceof FormData ? body : JSON.stringify(body) 
  }),
  put: <T>(path: string, body: any) => request<T>(path, { 
    method: 'PUT', 
    body: body instanceof FormData ? body : JSON.stringify(body) 
  }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),

  // Auth Endpoints
  auth: {
    login: (body: any) => api.post<any>('/auth/login', body),
    register: (body: any) => api.post<any>('/auth/register', body),
    getProfile: () => api.get<any>('/auth/profile'),
    forgotPassword: (email: string) => api.post<any>('/auth/forgot-password', { email }),
    resetPassword: (body: any) => api.post<any>('/auth/reset-password', body),
  },

  // Partners Endpoints
  partners: {
    getAirlines: (search = '', country = '', minCapacity = '') => 
      api.get<any[]>(`/partners/airlines?search=${search}&country=${country}&minCapacity=${minCapacity}`),
    getAirlineById: (id: number) => api.get<any>(`/partners/airlines/${id}`),
    createAirline: (body: any) => api.post<any>('/partners/airlines', body),
    updateAirline: (id: number, body: any) => api.put<any>(`/partners/airlines/${id}`, body),
    deleteAirline: (id: number) => api.delete<any>(`/partners/airlines/${id}`),

    getAgents: (search = '', airportCode = '') => 
      api.get<any[]>(`/partners/agents?search=${search}&airportCode=${airportCode}`),
    getAgentById: (id: number) => api.get<any>(`/partners/agents/${id}`),
    createAgent: (body: any) => api.post<any>('/partners/agents', body),
    updateAgent: (id: number, body: any) => api.put<any>(`/partners/agents/${id}`, body),
    deleteAgent: (id: number) => api.delete<any>(`/partners/agents/${id}`),

    getVendors: (search = '') => 
      api.get<any[]>(`/partners/vendors?search=${search}`),
    getVendorById: (id: number) => api.get<any>(`/partners/vendors/${id}`),
    createVendor: (body: any) => api.post<any>('/partners/vendors', body),
    updateVendor: (id: number, body: any) => api.put<any>(`/partners/vendors/${id}`, body),
    deleteVendor: (id: number) => api.delete<any>(`/partners/vendors/${id}`),
  },

  // Rate Agreements Endpoints
  agreements: {
    list: (query: { partnerId?: number; partnerType?: string; route?: string; status?: string } = {}) => {
      const q = new URLSearchParams(query as any).toString();
      return api.get<any[]>(`/agreements?${q}`);
    },
    getById: (id: number) => api.get<any>(`/agreements/${id}`),
    create: (body: any) => api.post<any>('/agreements', body),
    update: (id: number, body: any) => api.put<any>(`/agreements/${id}`, body),
    delete: (id: number) => api.delete<any>(`/agreements/${id}`),
    compare: (route: string, cargoType?: string) => 
      api.get<any[]>(`/agreements/compare?route=${route}${cargoType ? `&cargo_type=${cargoType}` : ''}`),
  },

  // Contracts Endpoints
  contracts: {
    list: (query: { partnerId?: number; partnerType?: string; status?: string } = {}) => {
      const q = new URLSearchParams(query as any).toString();
      return api.get<any[]>(`/contracts?${q}`);
    },
    getById: (id: number) => api.get<any>(`/contracts/${id}`),
    create: (body: any) => api.post<any>('/contracts', body),
    update: (id: number, body: any) => api.put<any>(`/contracts/${id}`, body),
    delete: (id: number) => api.delete<any>(`/contracts/${id}`),
    upload: (id: number, file: File) => {
      const formData = new FormData();
      formData.append('document', file);
      return api.post<any>(`/contracts/${id}/upload`, formData);
    },
  },

  // Regions Endpoints
  regions: {
    list: () => api.get<any[]>('/regions'),
    getById: (id: number) => api.get<any>(`/regions/${id}`),
    create: (body: any) => api.post<any>('/regions', body),
    update: (id: number, body: any) => api.put<any>(`/regions/${id}`, body),
    delete: (id: number) => api.delete<any>(`/regions/${id}`),
  },

  // Communications Endpoints
  communications: {
    list: (partnerId?: number, partnerType?: string) => {
      const params = new URLSearchParams();
      if (partnerId) params.append('partnerId', partnerId.toString());
      if (partnerType) params.append('partnerType', partnerType);
      return api.get<any[]>(`/communications?${params.toString()}`);
    },
    create: (body: any) => api.post<any>('/communications', body),
    delete: (id: number) => api.delete<any>(`/communications/${id}`),
  },

  // Notifications Endpoints
  notifications: {
    list: () => api.get<any[]>('/notifications'),
    read: (id: number) => api.put<any>(`/notifications/${id}/read`, {}),
    readAll: () => api.post<any>('/notifications/read-all', {}),
  },

  // Analytics Endpoints
  analytics: {
    getStats: () => api.get<any>('/analytics/dashboard-stats'),
    getAuditLogs: () => api.get<any[]>('/analytics/audit-logs'),
  },

  // AI Assistant Endpoints
  ai: {
    recommend: (body: { route: string; cargo_type: string; weight: number }) => 
      api.post<any>('/ai/recommend', body),
    suggestPricing: (body: { route: string; currentRate: number }) => 
      api.post<any>('/ai/suggest-pricing', body),
    analyzeManualText: (body: { fileName?: string; contractText: string }) => 
      api.post<any>('/ai/analyze-text', body),
  },

  // Global Search
  globalSearch: (q: string) => api.get<any[]>(`/search?q=${q}`),
};
export { API_URL };
