const PRIORITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' };
const NEXT = { todo: 'in_progress', in_progress: 'done' };
const PREV = { in_progress: 'todo', done: 'in_progress' };

function dueLabel(dueDate, status) {
  if (!dueDate) return null;
  const today = new Date().toISOString().slice(0, 10);
  const d = new Date(`${dueDate}T00:00:00`);
  const text = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  if (status !== 'done' && dueDate < today) return { text: `Overdue · ${text}`, late: true };
  if (dueDate === today) return { text: 'Due today', late: false };
  return { text: `Due ${text}`, late: false };
}

export default function TaskCard({ task, onOpen, onMove }) {
  const due = dueLabel(task.dueDate, task.status);
  return (
    <article
      className={`card pri-${task.priority}`}
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(task.id))}
    >
      <button className="card-main" onClick={onOpen} aria-label={`Edit ${task.title}`}>
        <span className={`prio prio-${task.priority}`}>{PRIORITY_LABEL[task.priority]}</span>
        <h3>{task.title}</h3>
        {task.description && <p>{task.description}</p>}
        <span className="meta">
          <span className="assignee">{task.assignee ? task.assignee.name : 'Unassigned'}</span>
          {due && <span className={due.late ? 'late' : ''}>{due.text}</span>}
        </span>
      </button>
      <div className="move">
        {PREV[task.status] && (
          <button onClick={() => onMove(task, PREV[task.status])} aria-label={`Move ${task.title} back`}>←</button>
        )}
        {NEXT[task.status] && (
          <button onClick={() => onMove(task, NEXT[task.status])} aria-label={`Move ${task.title} forward`}>
            {task.status === 'todo' ? 'Start' : 'Mark done'} →
          </button>
        )}
      </div>
    </article>
  );
}
