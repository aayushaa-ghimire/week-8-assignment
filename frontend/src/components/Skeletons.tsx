export function WorkspaceSkeleton() {
  return (
    <div className="app-shell" aria-busy="true" aria-label="Verifying session">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="skeleton skeleton-brand" />
          <div className="skeleton-row">
            <div className="skeleton skeleton-pill" />
            <div className="skeleton skeleton-pill" />
          </div>
        </div>
      </header>
      <main className="workspace-container">
        <div className="workspace-grid">
          <aside className="composer-panel">
            <div className="card">
              <div className="skeleton skeleton-title" />
              <div className="skeleton skeleton-input" />
              <div className="skeleton skeleton-textarea" />
              <div className="skeleton skeleton-button" />
            </div>
          </aside>
          <section className="tasks-panel">
            <TaskListSkeleton count={4} />
          </section>
        </div>
      </main>
    </div>
  );
}

export function TaskListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="task-grid" aria-busy="true" aria-label="Loading tasks">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="card task-card-skeleton">
          <div className="skeleton-card-header">
            <div className="skeleton skeleton-checkbox" />
            <div className="skeleton skeleton-task-title" />
          </div>
          <div className="skeleton skeleton-task-line" />
          <div className="skeleton skeleton-task-line short" />
          <div className="skeleton-card-footer">
            <div className="skeleton skeleton-date" />
            <div className="skeleton skeleton-actions" />
          </div>
        </div>
      ))}
    </div>
  );
}
