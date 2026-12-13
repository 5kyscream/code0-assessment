import { Briefcase, CalendarClock, CheckCircle2, Layers, XCircle } from 'lucide-react';

const CARD_CONFIG = [
  { key: 'All', label: 'Total Tracked', icon: Layers, tone: 'neutral' },
  { key: 'Applied', label: 'Applied', icon: Briefcase, tone: 'applied' },
  { key: 'Interview', label: 'Interview', icon: CalendarClock, tone: 'interview' },
  { key: 'Offer', label: 'Offer', icon: CheckCircle2, tone: 'offer' },
  { key: 'Rejected', label: 'Rejected', icon: XCircle, tone: 'rejected' },
];

export default function StatsCards({ stats, activeStatus, onSelectStatus, loading }) {
  const counts = stats?.counts || { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 };
  const total = stats?.total ?? 0;

  return (
    <section className="stats-section" aria-label="Application statistics">
      <div className="stats-grid">
        {CARD_CONFIG.map(({ key, label, icon: Icon, tone }) => {
          const value = key === 'All' ? total : counts[key] ?? 0;
          const isActive = activeStatus === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectStatus(key)}
              className={`stat-card stat-${tone} ${isActive ? 'stat-active' : ''}`}
            >
              <div className="stat-header">
                <span className="stat-label">{label}</span>
                <Icon size={17} className="stat-icon" />
              </div>
              <div className="stat-value">{loading ? '—' : value}</div>
            </button>
          );
        })}
      </div>

      {!loading && total > 0 && (
        <div className="response-rate-bar">
          <span>
            Response rate: <strong>{stats.responseRate}%</strong>{' '}
            <span className="muted-text">
              (applications that moved past initial Applied stage)
            </span>
          </span>
        </div>
      )}
    </section>
  );
}
