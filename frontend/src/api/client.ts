import type {
  ApiErrorPayload,
  AuthResponse,
  CreateTaskInput,
  Task,
  TaskFilter,
  TaskSort,
  UpdateTaskInput,
  User,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'ledger_auth_token';

let inMemoryToken: string | null = null;

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = 'ERROR') {
    super(message);
    this.status = status;
    this.code = code;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

export function getStoredToken(): string | null {
  if (inMemoryToken) return inMemoryToken;
  try {
    const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (stored) {
      inMemoryToken = stored;
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function setStoredToken(token: string | null): void {
  inMemoryToken = token;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function notifyUnauthorized(): void {
  unauthorizedListeners.forEach((listener) => listener());
}

interface RequestOptions extends RequestInit {
  skipUnauthorizedEvent?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipUnauthorizedEvent = false, headers: customHeaders, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (rest.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getStoredToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(
      0,
      'Unable to reach the server. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const payload = (data ?? {}) as ApiErrorPayload;
    const message =
      payload.error?.message || `Request failed with status ${response.status}.`;
    const code = payload.error?.code || 'HTTP_ERROR';

    if (response.status === 401 && !skipUnauthorizedEvent) {
      notifyUnauthorized();
    }

    throw new ApiError(response.status, message, code);
  }

  return data as T;
}

export const authApi = {
  signup(input: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(input),
      skipUnauthorizedEvent: true,
    });
  },

  login(input: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
      skipUnauthorizedEvent: true,
    });
  },

  logout(): Promise<{ message: string }> {
    return request<{ message: string }>('/api/auth/logout', {
      method: 'POST',
      skipUnauthorizedEvent: true,
    });
  },

  me(): Promise<{ user: User }> {
    return request<{ user: User }>('/api/auth/me', {
      method: 'GET',
      skipUnauthorizedEvent: true,
    });
  },
};

export const tasksApi = {
  list(params?: { status?: TaskFilter; sort?: TaskSort; search?: string }): Promise<{ tasks: Task[] }> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.sort) query.set('sort', params.sort);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();
    return request<{ tasks: Task[] }>(`/api/tasks${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },

  create(input: CreateTaskInput): Promise<{ task: Task }> {
    return request<{ task: Task }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  update(id: string, input: UpdateTaskInput): Promise<{ task: Task }> {
    return request<{ task: Task }>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  remove(id: string): Promise<{ message: string; id: string }> {
    return request<{ message: string; id: string }>(`/api/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
