import { useAuthStore } from '../store/authStore';

const API_BASE = '/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchWithAuth(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const { accessToken, refreshToken, setTokens, logout } =
    useAuthStore.getState();

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  // Don't set Content-Type for FormData (browser sets it with boundary)
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  let response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });

  // If 401, try to refresh token
  if (response.status === 401 && refreshToken) {
    const refreshResponse = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (refreshResponse.ok) {
      const tokens = await refreshResponse.json();
      setTokens(tokens.accessToken, tokens.refreshToken);

      // Retry original request with new token
      headers['Authorization'] = `Bearer ${tokens.accessToken}`;
      response = await fetch(`${API_BASE}${url}`, {
        ...options,
        headers,
      });
    } else {
      logout();
      window.location.href = '/login';
      throw new ApiError(401, 'Session expired');
    }
  }

  // Throw on non-2xx responses
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ message: response.statusText }));
    throw new ApiError(response.status, errorBody.message || `Request failed: ${response.status}`);
  }

  return response;
}

export const api = {
  // Auth
  async refreshToken(refreshToken: string) {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    return res.json();
  },

  // Users
  async getMe() {
    const res = await fetchWithAuth('/users/me');
    return res.json();
  },

  async searchUsers(query: string) {
    const res = await fetchWithAuth(`/users/search?q=${encodeURIComponent(query)}`);
    return res.json();
  },

  async getOnlineUsers(): Promise<string[]> {
    const res = await fetchWithAuth('/users/online');
    return res.json();
  },

  // Conversations
  async getConversations() {
    const res = await fetchWithAuth('/conversations');
    return res.json();
  },

  async createDirectConversation(targetUserId: string) {
    const res = await fetchWithAuth('/conversations/direct', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    });
    return res.json();
  },

  async createGroupConversation(name: string, memberIds: string[]) {
    const res = await fetchWithAuth('/conversations/group', {
      method: 'POST',
      body: JSON.stringify({ name, memberIds }),
    });
    return res.json();
  },

  async addMembers(conversationId: string, memberIds: string[]) {
    const res = await fetchWithAuth(`/conversations/${conversationId}/members`, {
      method: 'POST',
      body: JSON.stringify({ memberIds }),
    });
    return res.json();
  },

  // Messages
  async getMessages(conversationId: string, before?: number, limit?: number) {
    const params = new URLSearchParams();
    if (before) params.set('before', String(before));
    if (limit) params.set('limit', String(limit));
    const qs = params.toString();
    const res = await fetchWithAuth(
      `/messages/conversation/${conversationId}${qs ? `?${qs}` : ''}`,
    );
    return res.json();
  },

  async sendMessage(conversationId: string, type: string, content: string, metadata?: Record<string, unknown>) {
    const res = await fetchWithAuth('/messages', {
      method: 'POST',
      body: JSON.stringify({ conversationId, type, content, metadata }),
    });
    return res.json();
  },

  async searchMessages(query: string, conversationId?: string) {
    const params = new URLSearchParams({ q: query });
    if (conversationId) params.set('conversationId', conversationId);
    const res = await fetchWithAuth(`/messages/search?${params.toString()}`);
    return res.json();
  },

  // Sync
  async syncConversation(conversationId: string, afterSeqId: number) {
    const res = await fetchWithAuth(
      `/sync/${conversationId}?afterSeqId=${afterSeqId}`,
    );
    return res.json();
  },

  async bulkSync(conversations: { conversationId: string; afterSeqId: number }[]) {
    const res = await fetchWithAuth('/sync/bulk', {
      method: 'POST',
      body: JSON.stringify({ conversations }),
    });
    return res.json();
  },

  // Files
  async uploadFile(file: File) {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetchWithAuth('/files/upload', {
      method: 'POST',
      body: formData,
    });
    return res.json();
  },

  getFileUrl(fileId: string): string {
    return `${API_BASE}/files/${fileId}`;
  },
};
