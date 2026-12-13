import { Plus, Search, X } from 'lucide-react';
import { STATUS_OPTIONS } from '../api/applications';

const FILTER_TABS = ['All', ...STATUS_OPTIONS];

export default function FilterBar({
  status,
  onStatusChange,
  search,
  onSearchChange,
  sort,
  onSortChange,
  onAddNew,
}) {
  return (
    <section className="toolbar" aria-label="Filter and search applications">
      <div className="toolbar-top">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by company or role..."
            aria-label="Search applications by company or role"
          />
          {search && (
            <button
              type="button"
              className="icon-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="toolbar-actions">
          <select
            className="select-input"
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Sort applications"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="company">Company (A–Z)</option>
          </select>

          <button type="button" className="btn btn-primary" onClick={onAddNew}>
            <Plus size={16} />
            <span>Add Application</span>
          </button>
        </div>
      </div>

      <div className="status-pills" role="tablist" aria-label="Filter by status">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={status === tab}
            onClick={() => onStatusChange(tab)}
            className={`pill ${status === tab ? 'pill-active' : ''}`}
          >
            {tab}
          </button>
        ))}
      </div>
    </section>
  );
}
