import React, { useState } from 'react';
import type { CreateTaskInput } from '../types';

interface TaskComposerProps {
  onCreate: (input: CreateTaskInput) => Promise<void>;
}

export function TaskComposer({ onCreate }: TaskComposerProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setValidationError('Please enter a task title.');
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);
    try {
      await onCreate({
        title: trimmedTitle,
        description: description.trim(),
        dueDate: dueDate ? new Date(`${dueDate}T00:00:00`).toISOString() : null,
      });
      setTitle('');
      setDescription('');
      setDueDate('');
    } catch {
      // Top-level error banner handles server/network errors; keep form values intact
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="card composer-card">
      <div className="composer-header">
        <h2 className="composer-heading">New Task</h2>
        <button
          type="button"
          className="btn-text"
          onClick={() => setIsCollapsed((prev) => !prev)}
          aria-expanded={!isCollapsed}
        >
          {isCollapsed ? 'Expand' : 'Collapse'}
        </button>
      </div>

      {!isCollapsed && (
        <form onSubmit={handleSubmit} className="composer-form" noValidate>
          <div className="field">
            <label htmlFor="task-title" className="field-label">
              Title <span className="required-mark">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              className={`input ${validationError ? 'input-error' : ''}`}
              placeholder="Prepare Q4 financial review"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (validationError) setValidationError(null);
              }}
              maxLength={200}
              disabled={isSubmitting}
              required
            />
            {validationError && (
              <p className="field-error" role="alert">
                {validationError}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="task-description" className="field-label">
              Notes
            </label>
            <textarea
              id="task-description"
              className="textarea"
              placeholder="Optional context, links, or next steps"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={2000}
              disabled={isSubmitting}
            />
          </div>

          <div className="field">
            <label htmlFor="task-due-date" className="field-label">
              Due Date
            </label>
            <input
              id="task-due-date"
              type="date"
              className="input tabular-nums"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
            {isSubmitting ? 'Adding task…' : 'Add Task'}
          </button>
        </form>
      )}
    </div>
  );
}
