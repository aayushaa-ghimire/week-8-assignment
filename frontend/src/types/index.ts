export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  dueDate: string | null;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TaskFilter = 'all' | 'active' | 'completed';

export type TaskSort = 'created_desc' | 'created_asc' | 'dueDate_asc' | 'dueDate_desc';

export interface CreateTaskInput {
  title: string;
  description?: string;
  dueDate?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  dueDate?: string | null;
  isCompleted?: boolean;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface ApiErrorPayload {
  error?: {
    message?: string;
    code?: string;
    details?: unknown;
  };
}
