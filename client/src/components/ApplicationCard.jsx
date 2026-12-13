import { useState } from 'react';
import { Calendar, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { STATUS_OPTIONS } from '../api/applications';

function formatDate(dateString) {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ApplicationCard({
  application,
  onEdit,
  onDelete,
  onStatusQuickChange,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleStatusChange = async (e) => {
    const nextStatus = e.target.value;
    setBusy(true);
    try {
      await onStatusQuickChange(application._id, nextStatus);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await onDelete(application._id);
    } finally {
      setBusy(false);
      setConfirmingDelete(false);
    }
  };

  const tone = application.status.toLowerCase();

  return (
    <article className="app-card">
      <div className="app-card-main">
        <div className="app-card-header">
          <div>
            <h3 className="app-company">{application.company}</h3>
            <p className="app-role">{application.role}</p>
          </div>
          <span className={`badge badge-${tone}`}>{application.status}</span>
        </div>

        <div className="app-meta">
          <span className="meta-item">
            <Calendar size={14} />
            Applied {formatDate(application.appliedDate)}
          </span>
          {application.jobLink && (
            <a
              href={application.jobLink}
              target="_blank"
              rel="noopener noreferrer"
              className="meta-link"
            >
              <ExternalLink size={14} />
              Job Posting
            </a>
          )}
        </div>

        {application.notes && <p className="app-notes">{application.notes}</p>}
      </div>

      <div className="app-card-footer">
        <label className="quick-status">
          <span className="sr-only">Update status for {application.company}</span>
          <select
            value={application.status}
            onChange={handleStatusChange}
            disabled={busy}
            className="select-input select-sm"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>

        <div className="card-actions">
          {confirmingDelete ? (
            <div className="confirm-inline">
              <span className="confirm-text">Delete?</span>
              <button
                type="button"
                className="btn btn-danger btn-xs"
                onClick={handleDelete}
                disabled={busy}
              >
                Confirm
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => setConfirmingDelete(false)}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onEdit(application)}
                disabled={busy}
              >
                <Pencil size={14} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-danger-text"
                onClick={() => setConfirmingDelete(true)}
                disabled={busy}
              >
                <Trash2 size={14} />
                <span>Delete</span>
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
