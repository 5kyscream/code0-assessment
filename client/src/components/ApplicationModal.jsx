import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { STATUS_OPTIONS } from '../api/applications';
import { extractApiError } from '../api/client';

function toDateInputValue(value) {
  if (!value) return new Date().toISOString().slice(0, 10);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  return date.toISOString().slice(0, 10);
}

export default function ApplicationModal({ isOpen, initialData, onClose, onSubmit }) {
  const isEditing = Boolean(initialData?._id);

  const [form, setForm] = useState({
    company: '',
    role: '',
    status: 'Applied',
    appliedDate: toDateInputValue(),
    jobLink: '',
    notes: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFieldErrors({});
    setFormError('');
    if (initialData) {
      setForm({
        company: initialData.company || '',
        role: initialData.role || '',
        status: initialData.status || 'Applied',
        appliedDate: toDateInputValue(initialData.appliedDate),
        jobLink: initialData.jobLink || '',
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        company: '',
        role: '',
        status: 'Applied',
        appliedDate: toDateInputValue(),
        jobLink: '',
        notes: '',
      });
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const validateClient = () => {
    const errors = {};
    if (!form.company.trim()) errors.company = 'Company name is required';
    if (!form.role.trim()) errors.role = 'Job role is required';
    if (form.jobLink.trim()) {
      try {
        const parsed = new URL(form.jobLink.trim());
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          errors.jobLink = 'Link must start with http:// or https://';
        }
      } catch {
        errors.jobLink = 'Please enter a valid URL (e.g., https://company.com/jobs/123)';
      }
    }
    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        company: form.company.trim(),
        role: form.role.trim(),
        status: form.status,
        appliedDate: form.appliedDate,
        jobLink: form.jobLink.trim(),
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to save application.');
      setFormError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-panel">
        <div className="modal-header">
          <h2 id="modal-title">{isEditing ? 'Edit Application' : 'Add Job Application'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {formError && <div className="alert alert-error">{formError}</div>}

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="company">Company *</label>
              <input
                id="company"
                name="company"
                type="text"
                value={form.company}
                onChange={handleChange}
                placeholder="e.g., Frigga Cloud"
                maxLength={120}
              />
              {fieldErrors.company && <span className="field-error">{fieldErrors.company}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="role">Role *</label>
              <input
                id="role"
                name="role"
                type="text"
                value={form.role}
                onChange={handleChange}
                placeholder="e.g., Software Developer Intern"
                maxLength={120}
              />
              {fieldErrors.role && <span className="field-error">{fieldErrors.role}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="status">Status</label>
              <select id="status" name="status" value={form.status} onChange={handleChange}>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {fieldErrors.status && <span className="field-error">{fieldErrors.status}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="appliedDate">Applied Date</label>
              <input
                id="appliedDate"
                name="appliedDate"
                type="date"
                value={form.appliedDate}
                onChange={handleChange}
              />
              {fieldErrors.appliedDate && (
                <span className="field-error">{fieldErrors.appliedDate}</span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="jobLink">Job Posting URL</label>
            <input
              id="jobLink"
              name="jobLink"
              type="url"
              value={form.jobLink}
              onChange={handleChange}
              placeholder="https://company.com/careers/role"
            />
            {fieldErrors.jobLink && <span className="field-error">{fieldErrors.jobLink}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="notes">Notes & Follow-ups</label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              value={form.notes}
              onChange={handleChange}
              placeholder="Recruiter name, interview rounds, follow-up dates..."
              maxLength={2000}
            />
            {fieldErrors.notes && <span className="field-error">{fieldErrors.notes}</span>}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
