import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  Filter,
  RotateCcw,
  Briefcase,
  Check,
  ExternalLink,
  MapPin,
  Clock,
  DollarSign,
  TrendingUp,
  AlertCircle,
  LoaderCircle,
  X,
} from 'lucide-react';
import { applyToJob, getAuthToken, getJobs } from '../api/client.js';

const INITIAL_FILTERS = {
  type: 'All',
  mode: 'All',
  experience: 'All',
  minSalaryLpa: 0,
  sortBy: 'recommended',
};

const TYPE_OPTIONS = ['All', 'Internship', 'Job'];
const MODE_OPTIONS = ['All', 'Remote', 'Hybrid', 'On-site'];
const EXPERIENCE_OPTIONS = [
  'All',
  'Fresher / Student',
  '0-1 Years',
  '1-3 Years',
  '2-4 Years',
];
const SALARY_OPTIONS = [
  { label: 'Any Compensation', value: 0 },
  { label: '₹3+ LPA (or ₹25k+/mo)', value: 3 },
  { label: '₹6+ LPA', value: 6 },
  { label: '₹8+ LPA', value: 8 },
  { label: '₹12+ LPA', value: 12 },
];

function normalizeJob(item, index) {
  const skills = Array.isArray(item.skills)
    ? item.skills
    : typeof item.skills === 'string'
    ? item.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return {
    id: item.id ?? index + 1,
    type: item.type || 'Job',
    title: item.title || 'Untitled Role',
    company: item.company || 'Company',
    location: item.location || 'Remote',
    mode: item.mode || 'Hybrid',
    experienceLevel:
      item.experienceLevel || item.experience_level || 'Fresher / Student',
    duration: item.duration || 'Full-time',
    stipend: item.stipend || item.salary_range || 'Competitive',
    annualMinLpa: Number(item.annualMinLpa ?? item.annual_min_lpa ?? 0) || 0,
    skills,
    eligibility: item.eligibility || 'Open to applicants',
    deadline: item.deadline || '2026-12-31',
    applicants: Number(item.applicants ?? 0) || 0,
    logo: item.logo || '💼',
  };
}

export default function Jobs({ currentUser, onOpenAuth, onProfileUpdated }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [confirmJob, setConfirmJob] = useState(null);
  const [applying, setApplying] = useState(false);
  const [appliedIds, setAppliedIds] = useState(() =>
    Array.isArray(currentUser?.applied_jobs)
      ? currentUser.applied_jobs.map((j) => Number(j.id))
      : []
  );

  useEffect(() => {
    if (Array.isArray(currentUser?.applied_jobs)) {
      setAppliedIds(currentUser.applied_jobs.map((j) => Number(j.id)));
    } else if (!currentUser) {
      setAppliedIds([]);
    }
  }, [currentUser]);

  const loadJobs = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getJobs({}, signal);
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.jobs)
        ? data.jobs
        : [];
      setJobs(list.map(normalizeJob));
    } catch (err) {
      if (err.name !== 'CanceledError') {
        setJobs([]);
        setError(err.message || 'Failed to load jobs');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadJobs(controller.signal);
    return () => controller.abort();
  }, [loadJobs]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setSearch('');
    setFilters(INITIAL_FILTERS);
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.type !== 'All') count += 1;
    if (filters.mode !== 'All') count += 1;
    if (filters.experience !== 'All') count += 1;
    if (filters.minSalaryLpa > 0) count += 1;
    return count;
  }, [filters]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = jobs.filter((job) => {
      const matchesSearch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.skills.some((skill) => skill.toLowerCase().includes(q));
      const matchesType = filters.type === 'All' || job.type === filters.type;
      const matchesMode = filters.mode === 'All' || job.mode === filters.mode;
      const matchesExp =
        filters.experience === 'All' ||
        job.experienceLevel === filters.experience;
      const matchesSalary = job.annualMinLpa >= filters.minSalaryLpa;
      return (
        matchesSearch &&
        matchesType &&
        matchesMode &&
        matchesExp &&
        matchesSalary
      );
    });

    if (filters.sortBy === 'salary-high') {
      return [...list].sort((a, b) => b.annualMinLpa - a.annualMinLpa);
    }
    if (filters.sortBy === 'deadline') {
      return [...list].sort(
        (a, b) => new Date(a.deadline) - new Date(b.deadline)
      );
    }
    if (filters.sortBy === 'applicants-low') {
      return [...list].sort((a, b) => a.applicants - b.applicants);
    }
    return list;
  }, [jobs, search, filters]);

  const summary = useMemo(
    () => ({
      total: filteredJobs.length,
      internships: filteredJobs.filter((j) => j.type === 'Internship').length,
      fullTime: filteredJobs.filter((j) => j.type === 'Job').length,
      remote: filteredJobs.filter((j) => j.mode === 'Remote').length,
    }),
    [filteredJobs]
  );

  const handleConfirmApply = async () => {
    if (!confirmJob || applying) return;

    if (!getAuthToken()) {
      const pendingJob = confirmJob;
      setConfirmJob(null);
      onOpenAuth?.('login');
      void pendingJob;
      return;
    }

    setApplying(true);
    try {
      const result = await applyToJob(confirmJob);
      setAppliedIds((prev) =>
        prev.includes(Number(confirmJob.id))
          ? prev
          : [...prev, Number(confirmJob.id)]
      );
      if (result?.applied_jobs && currentUser) {
        onProfileUpdated?.({
          ...currentUser,
          applied_jobs: result.applied_jobs,
          recent_activity: result.recent_activity || currentUser.recent_activity,
        });
      }
      setConfirmJob(null);
    } catch (err) {
      setError(err.message || 'Failed to submit application');
      setConfirmJob(null);
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <LoaderCircle className="w-10 h-10 text-[var(--primary)] animate-spin" />
        <p className="text-[var(--muted-foreground)]">Loading opportunities…</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <h1 className="mb-2">Jobs &amp; Opportunities</h1>
          <p className="text-[var(--muted-foreground)]">
            Filter internships and full-time roles by experience, compensation, and work mode
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadJobs()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--accent)] text-sm transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 flex items-center justify-between gap-3 text-sm text-red-900">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadJobs()}
            className="px-3 py-1 rounded-lg bg-red-100 hover:bg-red-200 font-medium text-xs shrink-0"
          >
            Retry API
          </button>
        </div>
      )}

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 mb-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--muted-foreground)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role, company, location, or skills..."
              className="w-full pl-10 pr-4 py-2 border border-[var(--border)] rounded-lg bg-[var(--background)] focus:ring-2 focus:ring-[var(--primary)] focus:outline-none text-sm"
            />
          </div>

          <div className="relative">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted-foreground)] pointer-events-none" />
            <select
              value={filters.sortBy}
              onChange={(e) => updateFilter('sortBy', e.target.value)}
              aria-label="Sort jobs"
              className="w-full pl-9 pr-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--background)] text-sm focus:ring-2 focus:ring-[var(--primary)] focus:outline-none"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="salary-high">Sort: Highest Salary</option>
              <option value="deadline">Sort: Earliest Deadline</option>
              <option value="applicants-low">Sort: Fewest Applicants</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className={`flex items-center justify-center gap-2 px-4 py-2 border rounded-lg text-sm transition-colors ${
              showFilters || activeFilterCount > 0
                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                : 'border-[var(--border)] hover:bg-[var(--accent)]'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span>
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>
        </div>

        {showFilters && (
          <div className="pt-4 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5">
                Opportunity Type
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TYPE_OPTIONS.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => updateFilter('type', type)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      filters.type === type
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-[var(--background)] border-[var(--border)] hover:border-blue-400'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5">
                Work Mode
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MODE_OPTIONS.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateFilter('mode', mode)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${
                      filters.mode === mode
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-[var(--background)] border-[var(--border)] hover:border-blue-400'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-experience"
                className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5"
              >
                Experience Level
              </label>
              <select
                id="filter-experience"
                value={filters.experience}
                onChange={(e) => updateFilter('experience', e.target.value)}
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--background)] text-sm focus:ring-2 focus:ring-[var(--primary)] focus:outline-none"
              >
                {EXPERIENCE_OPTIONS.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp === 'All' ? 'All Experience Levels' : exp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-salary"
                className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5"
              >
                Minimum Salary / Stipend
              </label>
              <select
                id="filter-salary"
                value={filters.minSalaryLpa}
                onChange={(e) =>
                  updateFilter('minSalaryLpa', Number(e.target.value))
                }
                className="w-full px-3 py-2 border border-[var(--border)] rounded-lg bg-[var(--background)] text-sm focus:ring-2 focus:ring-[var(--primary)] focus:outline-none"
              >
                {SALARY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {(activeFilterCount > 0 || search.trim()) && (
          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[var(--border)] text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[var(--muted-foreground)]">Active:</span>
              {filters.type !== 'All' && (
                <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-700">
                  Type: {filters.type}
                </span>
              )}
              {filters.mode !== 'All' && (
                <span className="px-2.5 py-1 rounded-full bg-orange-100 text-orange-700">
                  Mode: {filters.mode}
                </span>
              )}
              {filters.experience !== 'All' && (
                <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700">
                  Exp: {filters.experience}
                </span>
              )}
              {filters.minSalaryLpa > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-700">
                  Min: ₹{filters.minSalaryLpa}+ LPA
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-red-600 hover:underline font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="text-2xl text-blue-600 mb-1">{summary.total}</div>
          <div className="text-sm text-blue-900">Matching Roles</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <div className="text-2xl text-green-600 mb-1">
            {summary.internships}
          </div>
          <div className="text-sm text-green-900">Internships</div>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
          <div className="text-2xl text-purple-600 mb-1">
            {summary.fullTime}
          </div>
          <div className="text-sm text-purple-900">Full-time Jobs</div>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <div className="text-2xl text-orange-600 mb-1">{summary.remote}</div>
          <div className="text-sm text-orange-900">Remote Positions</div>
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-12 text-center space-y-3">
          <Briefcase className="w-10 h-10 mx-auto text-[var(--muted-foreground)] opacity-40" />
          <h3>No opportunities available</h3>
          <p className="text-sm text-[var(--muted-foreground)]">
            {jobs.length === 0
              ? 'No jobs were returned from the API. Try refreshing or check your backend connection.'
              : 'No jobs match your current search or filter criteria.'}
          </p>
          {jobs.length > 0 ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm"
            >
              Reset All Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => loadJobs()}
              className="mt-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm"
            >
              Reload Jobs
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredJobs.map((job) => {
            const isApplied = appliedIds.includes(Number(job.id));
            return (
              <div
                key={job.id}
                className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 hover:shadow-lg transition-all duration-200"
              >
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center text-3xl shrink-0">
                    {job.logo}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className="truncate">{job.title}</h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs shrink-0 ${
                              job.type === 'Internship'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-green-100 text-green-700'
                            }`}
                          >
                            {job.type}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700">
                            {job.mode}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-xs bg-purple-100 text-purple-700">
                            {job.experienceLevel}
                          </span>
                        </div>
                        <p className="text-[var(--muted-foreground)]">
                          {job.company}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isApplied}
                        onClick={() => setConfirmJob(job)}
                        className={`shrink-0 px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 ${
                          isApplied
                            ? 'bg-green-100 text-green-700 border border-green-200 cursor-default'
                            : 'bg-[var(--primary)] text-[var(--primary-foreground)] hover:shadow-lg'
                        }`}
                      >
                        {isApplied ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Applied</span>
                          </>
                        ) : (
                          <>
                            <span>Apply</span>
                            <ExternalLink className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-sm">
                      <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span className="truncate">{job.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span className="truncate">{job.duration}</span>
                      </div>
                      <div className="flex items-center gap-2 text-green-600">
                        <DollarSign className="w-4 h-4 shrink-0" />
                        <span className="truncate">{job.stipend}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
                        <TrendingUp className="w-4 h-4 shrink-0" />
                        <span className="truncate">
                          {job.applicants + (isApplied ? 1 : 0)} applicants
                        </span>
                      </div>
                    </div>

                    <div className="mb-3">
                      <p className="text-sm text-[var(--muted-foreground)] mb-2">
                        Required Skills:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {job.skills.map((skill) => (
                          <span
                            key={skill}
                            className="text-xs bg-[var(--accent)] text-[var(--accent-foreground)] px-3 py-1 rounded-full"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm flex-wrap gap-2">
                      <p className="text-[var(--muted-foreground)]">
                        <span className="font-medium">Eligibility:</span>{' '}
                        {job.eligibility}
                      </p>
                      <p className="text-amber-600">
                        Deadline: {job.deadline}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirmJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--card)] border border-[var(--border)] p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-medium text-blue-600">
                  Confirm Application
                </span>
                <h2 id="apply-modal-title" className="text-lg mt-0.5">
                  Apply for {confirmJob.title}?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setConfirmJob(null)}
                className="p-1.5 rounded-lg hover:bg-[var(--accent)] text-[var(--muted-foreground)]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-[var(--muted)]/60 p-4 space-y-1.5 text-sm">
              <p className="font-medium">{confirmJob.company}</p>
              <p className="text-[var(--muted-foreground)]">
                {confirmJob.location} · {confirmJob.mode} · {confirmJob.duration}
              </p>
              <p className="text-green-600 font-medium">{confirmJob.stipend}</p>
            </div>

            <p className="text-sm text-[var(--muted-foreground)]">
              Submit your profile details for this {confirmJob.type.toLowerCase()}?
            </p>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={applying}
                onClick={() => setConfirmJob(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border)] hover:bg-[var(--accent)] text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={applying}
                onClick={handleConfirmApply}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 text-sm transition-colors"
              >
                {applying ? 'Submitting...' : 'Confirm Apply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}