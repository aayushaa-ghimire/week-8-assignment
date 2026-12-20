import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, tasksApi } from '../api/client';
import { ErrorBanner } from '../components/ErrorBanner';
import { TaskListSkeleton } from '../components/Skeletons';
import { TaskCard } from '../components/TaskCard';
import { TaskComposer } from '../components/TaskComposer';
import { useAuth } from '../context/AuthContext';
import type { CreateTaskInput, Task, TaskFilter, TaskSort, UpdateTaskInput } from '../types';

export function DashboardPage() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [sort, setSort] = useState<TaskSort>('created_desc');
  const [searchQuery, setSearchQuery] = useState('');

  const getErrorMessage = (err: unknown, fallback: string) => {
    if (err instanceof ApiError) return err.message;
    if (err instanceof Error && err.message) return err.message;
    return fallback;
  };

  const fetchTasks = useCallback(async (currentSort: TaskSort) => {
    setIsLoading(true);
    try {
      const res = await tasksApi.list({ sort: currentSort });
      setTasks(res.tasks);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks(sort);
  }, [fetchTasks, sort]);

  async function handleCreateTask(input: CreateTaskInput) {
    setErrorMessage(null);
    try {
      const res = await tasksApi.create(input);
      setTasks((prev) => [res.task, ...prev]);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to create task.'));
      throw err;
    }
  }

  async function handleToggleComplete(task: Task) {
    setErrorMessage(null);
    try {
      const res = await tasksApi.update(task.id, { isCompleted: !task.isCompleted });
      setTasks((prev) => prev.map((item) => (item.id === task.id ? res.task : item)));
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to update task status.'));
    }
  }

  async function handleUpdateTask(id: string, input: UpdateTaskInput) {
    setErrorMessage(null);
    try {
      const res = await tasksApi.update(id, input);
      setTasks((prev) => prev.map((item) => (item.id === id ? res.task : item)));
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to save task changes.'));
      throw err;
    }
  }

  async function handleDeleteTask(id: string) {
    setErrorMessage(null);
    try {
      await tasksApi.remove(id);
      // Remove from local state ONLY after a successful 2xx response
      setTasks((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to delete task. Item was kept.'));
    }
  }

  const counts = useMemo(() => {
    const completed = tasks.filter((t) => t.isCompleted).length;
    return {
      all: tasks.length,
      active: tasks.length - completed,
      completed,
    };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (filter === 'active' && task.isCompleted) return false;
      if (filter === 'completed' && !task.isCompleted) return false;
      if (query) {
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDesc = task.description.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc) return false;
      }
      return true;
    });
  }, [tasks, filter, searchQuery]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <span className="brand-mark">Ledger</span>
            <nav className="filter-tabs" aria-label="Task status filter">
              {(
                [
                  { id: 'all', label: 'All', count: counts.all },
                  { id: 'active', label: 'Active', count: counts.active },
                  { id: 'completed', label: 'Completed', count: counts.completed },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`filter-tab ${filter === tab.id ? 'active' : ''}`}
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={filter === tab.id}
                >
                  <span>{tab.label}</span>
                  <span className="filter-count tabular-nums">{tab.count}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="topbar-right">
            <div className="user-badge" title={user?.email}>
              <span className="user-name">{user?.name}</span>
              <span className="user-email">{user?.email}</span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="workspace-container">
        <ErrorBanner message={errorMessage} onDismiss={() => setErrorMessage(null)} />

        <div className="workspace-header">
          <div>
            <h1 className="workspace-title">Tasks</h1>
            <p className="workspace-subtitle tabular-nums">
              {counts.active} active · {counts.completed} completed
            </p>
          </div>

          <div className="workspace-controls">
            <input
              type="search"
              className="input input-search"
              placeholder="Filter by keyword…"
              aria-label="Filter tasks by keyword"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              className="select"
              aria-label="Sort tasks"
              value={sort}
              onChange={(e) => setSort(e.target.value as TaskSort)}
            >
              <option value="created_desc">Newest first</option>
              <option value="created_asc">Oldest first</option>
              <option value="dueDate_asc">Due date (earliest)</option>
              <option value="dueDate_desc">Due date (latest)</option>
            </select>
          </div>
        </div>

        <div className="workspace-grid">
          <aside className="composer-panel">
            <TaskComposer onCreate={handleCreateTask} />
          </aside>

          <section className="tasks-panel" aria-label="Task list">
            {isLoading ? (
              <TaskListSkeleton count={4} />
            ) : visibleTasks.length === 0 ? (
              <div className="card empty-state">
                <h2 className="empty-state-title">
                  {tasks.length === 0 ? 'No tasks recorded yet' : 'No matching tasks'}
                </h2>
                <p className="empty-state-text">
                  {tasks.length === 0
                    ? 'Use the composer on the left to add your first task.'
                    : 'Adjust your status filter or search keyword to view other tasks.'}
                </p>
              </div>
            ) : (
              <div className="task-grid">
                {visibleTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onToggleComplete={handleToggleComplete}
                    onUpdate={handleUpdateTask}
                    onDelete={handleDeleteTask}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
