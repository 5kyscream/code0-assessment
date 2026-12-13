import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Plus, RefreshCw } from 'lucide-react';
import Navbar from '../components/Navbar';
import StatsCards from '../components/StatsCards';
import FilterBar from '../components/FilterBar';
import ApplicationCard from '../components/ApplicationCard';
import ApplicationModal from '../components/ApplicationModal';
import {
  createApplication,
  deleteApplication,
  fetchApplications,
  fetchApplicationStats,
  updateApplication,
} from '../api/applications';
import { extractApiError } from '../api/client';

export default function DashboardPage() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [loadingList, setLoadingList] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);

  // Debounce search input to avoid firing an API call on every single keystroke
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const showToast = useCallback((message) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? '' : current));
    }, 3000);
  }, []);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const data = await fetchApplicationStats();
      setStats(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard stats.').message);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const loadApplications = useCallback(async () => {
    setLoadingList(true);
    setError('');
    try {
      const data = await fetchApplications({
        status: statusFilter,
        search: debouncedSearch,
        sort: sortBy,
      });
      setApplications(data.applications);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load applications.').message);
    } finally {
      setLoadingList(false);
    }
  }, [statusFilter, debouncedSearch, sortBy]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadApplications(), loadStats()]);
  }, [loadApplications, loadStats]);

  const handleOpenCreate = () => {
    setEditingApp(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (application) => {
    setEditingApp(application);
    setModalOpen(true);
  };

  const handleSaveApplication = async (payload) => {
    if (editingApp?._id) {
      await updateApplication(editingApp._id, payload);
      showToast('Application updated.');
    } else {
      await createApplication(payload);
      showToast('Application added.');
    }
    await refreshAll();
  };

  const handleQuickStatusChange = async (id, nextStatus) => {
    setError('');
    try {
      await updateApplication(id, { status: nextStatus });
      showToast(`Status updated to ${nextStatus}.`);
      await refreshAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update status.').message);
    }
  };

  const handleDeleteApplication = async (id) => {
    setError('');
    try {
      await deleteApplication(id);
      showToast('Application deleted.');
      await refreshAll();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete application.').message);
    }
  };

  const hasActiveFilters = statusFilter !== 'All' || debouncedSearch.trim() !== '';

  return (
    <div className="page-shell">
      <Navbar />

      <main className="container dashboard-main">
        <div className="dashboard-heading">
          <div>
            <h1>Application Pipeline</h1>
            <p className="muted-text">
              Monitor your progress across companies, interviews, and offers.
            </p>
          </div>
        </div>

        {toast && <div className="toast-banner" role="status">{toast}</div>}

        {error && (
          <div className="alert alert-error alert-with-action" role="alert">
            <span>{error}</span>
            <button type="button" className="btn btn-ghost btn-xs" onClick={refreshAll}>
              <RefreshCw size={13} />
              Retry
            </button>
          </div>
        )}

        <StatsCards
          stats={stats}
          activeStatus={statusFilter}
          onSelectStatus={setStatusFilter}
          loading={loadingStats}
        />

        <FilterBar
          status={statusFilter}
          onStatusChange={setStatusFilter}
          search={searchQuery}
          onSearchChange={setSearchQuery}
          sort={sortBy}
          onSortChange={setSortBy}
          onAddNew={handleOpenCreate}
        />

        {loadingList ? (
          <div className="skeleton-grid" aria-label="Loading applications">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton-card" />
            ))}
          </div>
        ) : applications.length === 0 ? (
          <section className="empty-state">
            <div className="empty-icon">
              <Briefcase size={28} />
            </div>
            {hasActiveFilters ? (
              <>
                <h3>No matching applications</h3>
                <p className="muted-text">
                  Try clearing your search term or switching the status filter back to All.
                </p>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setStatusFilter('All');
                    setSearchQuery('');
                  }}
                >
                  Reset Filters
                </button>
              </>
            ) : (
              <>
                <h3>No applications tracked yet</h3>
                <p className="muted-text">
                  Log your first role to start tracking interview progress and follow-ups.
                </p>
                <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
                  <Plus size={16} />
                  <span>Add Your First Application</span>
                </button>
              </>
            )}
          </section>
        ) : (
          <section className="cards-grid" aria-label="Job applications list">
            {applications.map((item) => (
              <ApplicationCard
                key={item._id}
                application={item}
                onEdit={handleOpenEdit}
                onDelete={handleDeleteApplication}
                onStatusQuickChange={handleQuickStatusChange}
              />
            ))}
          </section>
        )}
      </main>

      <ApplicationModal
        isOpen={modalOpen}
        initialData={editingApp}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveApplication}
      />
    </div>
  );
}
