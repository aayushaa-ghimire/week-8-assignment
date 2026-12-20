import React, { useState } from 'react';
import type { Task, UpdateTaskInput } from '../types';

interface TaskCardProps {
  task: Task;
  onToggleComplete: (task: Task) => Promise<void>;
  onUpdate: (id: string, input: UpdateTaskInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function toDateInputValue(isoDate: string | null): string {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(isoDate: string | null): string {
  if (!isoDate) return 'No due date';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'Invalid date';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function isOverdue(isoDate: string | null, isCompleted: boolean): boolean {
  if (!isoDate || isCompleted) return false;
  const due = new Date(isoDate);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

export function TaskCard({ task, onToggleComplete, onUpdate, onDelete }: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description);
  const [editDueDate, setEditDueDate] = useState(toDateInputValue(task.dueDate));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  function startEditing() {
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditDueDate(toDateInputValue(task.dueDate));
    setValidationError(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setValidationError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setValidationError('Task title cannot be empty.');
      return;
    }

    setValidationError(null);
    setIsSaving(true);
    try {
      await onUpdate(task.id, {
        title: trimmedTitle,
        description: editDescription.trim(),
        dueDate: editDueDate ? new Date(`${editDueDate}T00:00:00`).toISOString() : null,
      });
      setIsEditing(false);
    } catch {
      // Top error banner handles server failure; keep edit mode open
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggle() {
    if (isToggling || isDeleting) return;
    setIsToggling(true);
    try {
      await onToggleComplete(task);
    } finally {
      setIsToggling(false);
    }
  }

  async function handleDelete() {
    if (isDeleting || isToggling) return;
    setIsDeleting(true);
    try {
      await onDelete(task.id);
    } finally {
      setIsDeleting(false);
    }
  }

  const overdue = isOverdue(task.dueDate, task.isCompleted);

  if (isEditing) {
    return (
      <article className="card task-card task-card-editing">
        <form onSubmit={handleSave} className="edit-form" noValidate>
          <div className="field">
            <label htmlFor={`edit-title-${task.id}`} className="field-label">
              Title <span className="required-mark">*</span>
            </label>
            <input
              id={`edit-title-${task.id}`}
              type="text"
              className={`input ${validationError ? 'input-error' : ''}`}
              value={editTitle}
              onChange={(e) => {
                setEditTitle(e.target.value);
                if (validationError) setValidationError(null);
              }}
              maxLength={200}
              disabled={isSaving}
              autoFocus
            />
            {validationError && (
              <p className="field-error" role="alert">
                {validationError}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor={`edit-desc-${task.id}`} className="field-label">
              Notes
            </label>
            <textarea
              id={`edit-desc-${task.id}`}
              className="textarea"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              rows={3}
              maxLength={2000}
              disabled={isSaving}
            />
          </div>

          <div className="field">
            <label htmlFor={`edit-date-${task.id}`} className="field-label">
              Due Date
            </label>
            <input
              id={`edit-date-${task.id}`}
              type="date"
              className="input tabular-nums"
              value={editDueDate}
              onChange={(e) => setEditDueDate(e.target.value)}
              disabled={isSaving}
            />
          </div>

          <div className="edit-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={cancelEditing}
              disabled={isSaving}
            >
              Cancel
            </button>
          </div>
        </form>
      </article>
    );
  }

  return (
    <article className={`card task-card ${task.isCompleted ? 'task-completed' : ''}`}>
      <div className="task-card-top">
        <button
          type="button"
          role="checkbox"
          aria-checked={task.isCompleted}
          aria-label={task.isCompleted ? `Mark "${task.title}" as active` : `Mark "${task.title}" as completed`}
          className={`task-checkbox ${task.isCompleted ? 'checked' : ''}`}
          onClick={handleToggle}
          disabled={isToggling || isDeleting}
        >
          {task.isCompleted && (
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="checkbox-icon">
              <path
                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>

        <div className="task-body">
          <h3 className="task-title">{task.title}</h3>
          {task.description && <p className="task-description">{task.description}</p>}
        </div>
      </div>

      <div className="task-card-footer">
        <div className="task-meta">
          <span className={`task-date tabular-nums ${overdue ? 'task-date-overdue' : ''}`}>
            {formatDisplayDate(task.dueDate)}
          </span>
          {overdue && <span className="task-overdue-tag">Overdue</span>}
        </div>

        <div className="task-actions">
          <button
            type="button"
            className="btn-action"
            onClick={startEditing}
            disabled={isDeleting || isToggling}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn-action btn-action-danger"
            onClick={handleDelete}
            disabled={isDeleting || isToggling}
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </article>
  );
}
