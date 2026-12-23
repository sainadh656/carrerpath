import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Briefcase,
  Compass,
  ShieldCheck,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const EMPTY_JOB_FORM = {
  type: 'Job',
  title: '',
  company: '',
  location: 'Remote',
  mode: 'Remote',
  duration: 'Full-time',
  stipend: '',
  skills: '',
  eligibility: '',
  deadline: '',
  applicants: 0,
  logo: '💼',
};

const EMPTY_PATH_FORM = {
  title: '',
  category: 'Science',
  icon: 'https://res.cloudinary.com/dzu98c3fj/image/upload/v1775231862/goal-icon.avif',
  industry: 'IT',
  entry_level: 'After 12th',
  skill_type: 'Technical',
  work_type: 'Hybrid',
  demand_level: 'High',
  interest: 'Technology',
  salary_range: '₹6L - ₹18L',
  overview: '',
  roadmap: '',
  skills: '',
  core_subjects: '',
  tools: '',
  projects: '',
  future_scope: 'High',
};

const EMPTY_USER_FORM = {
  username: '',
  email: '',
  full_name: '',
  role: 'user',
  phone: '',
  location: '',
  degree: '',
};

function readStoredUser() {
  try {
    return (
      JSON.parse(localStorage.getItem('careerpath_user') || 'null') ||
      JSON.parse(localStorage.getItem('user') || 'null')
    );
  } catch {
    return null;
  }
}

function formatRoleLabel(role) {
  const val = String(role || 'user').toLowerCase();
  if (val === 'admin') return 'Admin';
  if (val === 'paths_operator' || val === 'pathsoperator') return 'Paths Operator';
  if (val === 'jobs_operator' || val === 'jobsoperator') return 'Jobs Operator';
  return 'User';
}

export default function AdminPanel({ currentUser, token: propToken }) {
  const token =
    propToken ||
    localStorage.getItem('careerpath_token') ||
    localStorage.getItem('token') ||
    '';

  const user = currentUser || readStoredUser();
  const normalizedRole = String(user?.role || '').trim().toLowerCase();

  const isAdmin =
    Boolean(token) &&
    (normalizedRole === 'admin' || user?.username?.toLowerCase() === 'admin');
  const isPathsOperator =
    Boolean(token) &&
    (normalizedRole === 'paths_operator' || normalizedRole === 'pathsoperator');
  const isJobsOperator =
    Boolean(token) &&
    (normalizedRole === 'jobs_operator' || normalizedRole === 'jobsoperator');

  const canManagePaths = isAdmin || isPathsOperator;
  const canManageJobs = isAdmin || isJobsOperator;
  const canManageUsers = isAdmin;
  const hasAccess = canManagePaths || canManageJobs || canManageUsers;

  const defaultTab = canManagePaths ? 'paths' : canManageJobs ? 'jobs' : 'users';
  const [activeTab, setActiveTab] = useState(defaultTab);

  // Sync activeTab if user role changes
  useEffect(() => {
    if (activeTab === 'paths' && !canManagePaths) {
      setActiveTab(canManageJobs ? 'jobs' : 'users');
    } else if (activeTab === 'jobs' && !canManageJobs) {
      setActiveTab(canManagePaths ? 'paths' : 'users');
    } else if (activeTab === 'users' && !canManageUsers) {
      setActiveTab(canManagePaths ? 'paths' : 'jobs');
    }
  }, [activeTab, canManagePaths, canManageJobs, canManageUsers]);

  // Data state
  const [paths, setPaths] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);

  // Modal & Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [jobForm, setJobForm] = useState(EMPTY_JOB_FORM);
  const [pathForm, setPathForm] = useState(EMPTY_PATH_FORM);
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  // Fetch allowed resources
  const fetchData = useCallback(async () => {
    if (!hasAccess) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [pathsRes, jobsRes, usersRes] = await Promise.all([
        canManagePaths ? fetch(`${API_BASE}/paths`) : Promise.resolve(null),
        canManageJobs ? fetch(`${API_BASE}/jobs`) : Promise.resolve(null),
        canManageUsers
          ? fetch(`${API_BASE}/users/all`, { headers: authHeaders() })
          : Promise.resolve(null),
      ]);

      const [pathsData, jobsData, usersData] = await Promise.all([
        pathsRes ? pathsRes.json() : [],
        jobsRes ? jobsRes.json() : [],
        usersRes && usersRes.ok ? usersRes.json() : [],
      ]);

      setPaths(Array.isArray(pathsData) ? pathsData : []);
      setJobs(Array.isArray(jobsData) ? jobsData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
    } catch {
      showToast('error', 'Failed to load management data from server');
    } finally {
      setLoading(false);
    }
  }, [hasAccess, canManagePaths, canManageJobs, canManageUsers, authHeaders]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (!hasAccess) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 rounded-2xl border border-red-200 bg-red-50/70 dark:bg-red-950/20 dark:border-red-900 text-center space-y-3">
        <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
        <h2 className="text-xl font-bold text-red-800 dark:text-red-300">
          Restricted Access
        </h2>
        <p className="text-sm text-red-700 dark:text-red-400">
          This console is restricted to <strong>admin</strong>,{' '}
          <strong>paths_operator</strong>, and <strong>jobs_operator</strong> accounts.
        </p>
      </div>
    );
  }

  // Open Create Modal (Paths & Jobs)
  const openCreateModal = () => {
    if (activeTab === 'users') return;
    setEditingId(null);
    if (activeTab === 'jobs') {
      setJobForm(EMPTY_JOB_FORM);
    } else {
      setPathForm(EMPTY_PATH_FORM);
    }
    setIsModalOpen(true);
  };

  // Open Edit Modal (Paths, Jobs, or Users)
  const openEditModal = (item) => {
    setEditingId(item.id);
    if (activeTab === 'users') {
      const primaryDegree = Array.isArray(item.education)
        ? item.education[0]?.degree || ''
        : typeof item.education === 'string'
        ? item.education
        : '';

      setUserForm({
        username: item.username || '',
        email: item.email || '',
        full_name: item.full_name || '',
        role: item.role || 'user',
        phone: item.phone || '',
        location: item.location || '',
        degree: primaryDegree,
      });
    } else if (activeTab === 'jobs') {
      setJobForm({
        type: item.type || 'Job',
        title: item.title || '',
        company: item.company || '',
        location: item.location || '',
        mode: item.mode || 'Remote',
        duration: item.duration || '',
        stipend: item.stipend || '',
        skills: Array.isArray(item.skills)
          ? item.skills.join(', ')
          : item.skills || '',
        eligibility: item.eligibility || '',
        deadline: item.deadline || '',
        applicants: item.applicants || 0,
        logo: item.logo || '💼',
      });
    } else {
      setPathForm({
        title: item.title || '',
        category: item.category || 'Science',
        icon:
          item.icon ||
          'https://res.cloudinary.com/dzu98c3fj/image/upload/v1775231862/goal-icon.avif',
        industry: item.industry || 'IT',
        entry_level: item.entry_level || 'After 12th',
        skill_type: item.skill_type || 'Technical',
        work_type: item.work_type || 'Hybrid',
        demand_level: item.demand_level || 'High',
        interest: item.interest || '',
        salary_range: item.salary_range || '',
        overview: item.overview || '',
        roadmap: item.roadmap || '',
        skills: item.skills || '',
        core_subjects: item.core_subjects || '',
        tools: item.tools || '',
        projects: item.projects || '',
        future_scope: item.future_scope || 'High',
      });
    }
    setIsModalOpen(true);
  };

  // Submit Create / Update
  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      let endpoint = '';
      let payload = null;
      let label = 'Item';

      if (activeTab === 'users') {
        endpoint = `${API_BASE}/users/${editingId}`;
        payload = {
          username: userForm.username,
          email: userForm.email,
          full_name: userForm.full_name,
          role: userForm.role,
          phone: userForm.phone,
          location: userForm.location,
          education: userForm.degree ? [{ degree: userForm.degree }] : [],
        };
        label = 'User account';
      } else if (activeTab === 'jobs') {
        endpoint = `${API_BASE}/jobs${editingId ? `/${editingId}` : ''}`;
        payload = {
          ...jobForm,
          skills: jobForm.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          applicants: Number(jobForm.applicants) || 0,
        };
        label = 'Job';
      } else {
        endpoint = `${API_BASE}/paths${editingId ? `/${editingId}` : ''}`;
        payload = pathForm;
        label = 'Career path';
      }

      const res = await fetch(endpoint, {
        method: editingId ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Operation failed');
      }

      showToast(
        'success',
        `${label} ${editingId ? 'updated' : 'created'} successfully`
      );
      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete Path, Job, or User
  const handleDelete = async (id, label) => {
    if (!window.confirm(`Delete "${label}"? This action cannot be undone.`))
      return;

    try {
      const endpoint =
        activeTab === 'users'
          ? `${API_BASE}/users/${id}`
          : activeTab === 'jobs'
          ? `${API_BASE}/jobs/${id}`
          : `${API_BASE}/paths/${id}`;

      const res = await fetch(endpoint, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Delete failed');
      }
      showToast('success', `"${label}" deleted`);
      fetchData();
    } catch (err) {
      showToast('error', err.message);
    }
  };

  const q = search.toLowerCase();

  const filteredPaths = paths.filter(
    (p) =>
      p.title?.toLowerCase().includes(q) ||
      p.industry?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q)
  );

  const filteredJobs = jobs.filter(
    (j) =>
      j.title?.toLowerCase().includes(q) ||
      j.company?.toLowerCase().includes(q) ||
      j.location?.toLowerCase().includes(q)
  );

  const filteredUsers = users.filter(
    (u) =>
      u.username?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.full_name?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
  );

  const consoleBadge = isAdmin
    ? 'Admin Console'
    : isPathsOperator
    ? 'Paths Operator Console'
    : 'Jobs Operator Console';

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : 'bg-red-600 text-white border-red-500'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 rounded-2xl p-6 md:p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-200 text-xs font-medium mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{consoleBadge}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold">
              Platform Management Dashboard
            </h1>
            <p className="text-blue-100/80 text-sm mt-1">
              {isAdmin
                ? 'Manage career roadmaps, job listings, and registered user accounts.'
                : isPathsOperator
                ? 'Create, edit, and maintain career roadmaps.'
                : 'Create, edit, and maintain job and internship listings.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {canManagePaths && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 text-center min-w-[105px]">
                <div className="text-2xl font-bold">{paths.length}</div>
                <div className="text-xs text-blue-200">Career Paths</div>
              </div>
            )}
            {canManageJobs && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 text-center min-w-[105px]">
                <div className="text-2xl font-bold">{jobs.length}</div>
                <div className="text-xs text-blue-200">Active Jobs</div>
              </div>
            )}
            {canManageUsers && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 text-center min-w-[105px]">
                <div className="text-2xl font-bold">{users.length}</div>
                <div className="text-xs text-blue-200">Users</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section Tabs + Search + Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--card)] border border-[var(--border)] p-4 rounded-xl">
        <div className="flex items-center gap-2 flex-wrap">
          {canManagePaths && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('paths');
                setSearch('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'paths'
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-[var(--accent)] text-[var(--foreground)]'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>Career Paths ({paths.length})</span>
            </button>
          )}

          {canManageJobs && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('jobs');
                setSearch('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'jobs'
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-[var(--accent)] text-[var(--foreground)]'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>Jobs &amp; Internships ({jobs.length})</span>
            </button>
          )}

          {canManageUsers && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('users');
                setSearch('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                activeTab === 'users'
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-[var(--accent)] text-[var(--foreground)]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Users ({users.length})</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {activeTab !== 'users' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add {activeTab === 'jobs' ? 'Job' : 'Path'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Content Table */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-[var(--muted-foreground)]">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Loading {activeTab}...</span>
          </div>
        ) : activeTab === 'paths' && canManagePaths ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--accent)]/50 text-xs uppercase text-[var(--muted-foreground)]">
                  <th className="py-3.5 px-4">Career Title</th>
                  <th className="py-3.5 px-4">Industry / Category</th>
                  <th className="py-3.5 px-4">Entry Level</th>
                  <th className="py-3.5 px-4">Salary Range</th>
                  <th className="py-3.5 px-4">Demand</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredPaths.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-[var(--muted-foreground)]"
                    >
                      No career paths found.
                    </td>
                  </tr>
                ) : (
                  filteredPaths.map((path) => (
                    <tr
                      key={path.id}
                      className="hover:bg-[var(--accent)]/30 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-semibold">{path.title}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-xs font-medium mr-1.5">
                          {path.industry}
                        </span>
                        <span className="text-xs text-[var(--muted-foreground)]">
                          {path.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">{path.entry_level}</td>
                      <td className="py-3.5 px-4 font-medium text-emerald-600 dark:text-emerald-400">
                        {path.salary_range}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          {path.demand_level}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(path)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-blue-500 hover:text-blue-600 text-xs font-medium transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(path.id, path.title)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-red-500 hover:text-red-600 text-xs font-medium transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'jobs' && canManageJobs ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--accent)]/50 text-xs uppercase text-[var(--muted-foreground)]">
                  <th className="py-3.5 px-4">Role &amp; Company</th>
                  <th className="py-3.5 px-4">Type / Mode</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 px-4">Stipend / CTC</th>
                  <th className="py-3.5 px-4">Deadline</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredJobs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-[var(--muted-foreground)]"
                    >
                      No jobs or internships found.
                    </td>
                  </tr>
                ) : (
                  filteredJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="hover:bg-[var(--accent)]/30 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl">{job.logo || '💼'}</span>
                          <div>
                            <div className="font-semibold">{job.title}</div>
                            <div className="text-xs text-[var(--muted-foreground)]">
                              {job.company}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium mr-1.5 ${
                            job.type === 'Internship'
                              ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          }`}
                        >
                          {job.type}
                        </span>
                        <span className="text-xs text-[var(--muted-foreground)]">
                          {job.mode}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">{job.location}</td>
                      <td className="py-3.5 px-4 font-medium text-emerald-600 dark:text-emerald-400">
                        {job.stipend}
                      </td>
                      <td className="py-3.5 px-4 text-xs">{job.deadline}</td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(job)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-blue-500 hover:text-blue-600 text-xs font-medium transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(job.id, job.title)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-red-500 hover:text-red-600 text-xs font-medium transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--accent)]/50 text-xs uppercase text-[var(--muted-foreground)]">
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Location / Education</th>
                  <th className="py-3.5 px-4">Skills</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-[var(--muted-foreground)]"
                    >
                      No user accounts found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = Number(u.id) === Number(user?.id);
                    const eduLabel = Array.isArray(u.education)
                      ? u.education[0]?.degree || ''
                      : '';
                    const uRole = String(u.role || 'user').toLowerCase();
                    const roleBadgeClass =
                      uRole === 'admin'
                        ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                        : uRole === 'paths_operator' || uRole === 'pathsoperator'
                        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                        : uRole === 'jobs_operator' || uRole === 'jobsoperator'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-[var(--accent)]/30 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold">
                            {u.full_name || u.username}
                          </div>
                          <div className="text-xs text-[var(--muted-foreground)]">
                            @{u.username}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs">{u.email}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${roleBadgeClass}`}
                          >
                            {formatRoleLabel(u.role)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[var(--muted-foreground)]">
                          {[u.location, eduLabel].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {Array.isArray(u.skills) && u.skills.length > 0
                            ? u.skills
                                .slice(0, 3)
                                .map((s) => s.name)
                                .join(', ')
                            : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-blue-500 hover:text-blue-600 text-xs font-medium transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleDelete(u.id, u.username)}
                            title={
                              isSelf
                                ? 'Cannot delete your own active admin account'
                                : `Delete ${u.username}`
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-red-500 hover:text-red-600 disabled:opacity-40 disabled:pointer-events-none text-xs font-medium transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
              <h3 className="text-lg font-bold">
                {editingId ? 'Edit' : 'Create New'}{' '}
                {activeTab === 'users'
                  ? 'User Account'
                  : activeTab === 'jobs'
                  ? 'Job / Internship'
                  : 'Career Path'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--accent)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-6 space-y-4 max-h-[75vh] overflow-y-auto"
            >
              {activeTab === 'users' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Username *
                      </label>
                      <input
                        type="text"
                        required
                        value={userForm.username}
                        onChange={(e) =>
                          setUserForm({ ...userForm, username: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={userForm.email}
                        onChange={(e) =>
                          setUserForm({ ...userForm, email: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={userForm.full_name}
                        onChange={(e) =>
                          setUserForm({ ...userForm, full_name: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Account Role
                      </label>
                      <select
                        value={userForm.role}
                        disabled={Number(editingId) === Number(user?.id)}
                        onChange={(e) =>
                          setUserForm({ ...userForm, role: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm disabled:opacity-60"
                      >
                        <option value="user">User (Standard)</option>
                        <option value="paths_operator">Paths Operator (Edit Paths)</option>
                        <option value="jobs_operator">Jobs Operator (Edit Jobs)</option>
                        <option value="admin">Admin (Full Access)</option>
                      </select>
                      {Number(editingId) === Number(user?.id) && (
                        <p className="text-[11px] text-[var(--muted-foreground)] mt-1">
                          You cannot change your own active admin role.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Phone
                      </label>
                      <input
                        type="text"
                        value={userForm.phone}
                        onChange={(e) =>
                          setUserForm({ ...userForm, phone: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        value={userForm.location}
                        onChange={(e) =>
                          setUserForm({ ...userForm, location: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Education / Degree
                      </label>
                      <input
                        type="text"
                        value={userForm.degree}
                        onChange={(e) =>
                          setUserForm({ ...userForm, degree: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      />
                    </div>
                  </div>
                </>
              ) : activeTab === 'jobs' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Opportunity Type
                      </label>
                      <select
                        value={jobForm.type}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, type: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm"
                      >
                        <option value="Job">Job</option>
                        <option value="Internship">Internship</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Logo Emoji
                      </label>
                      <input
                        type="text"
                        value={jobForm.logo}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, logo: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="💼"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Role Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={jobForm.title}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, title: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="e.g. Full Stack Developer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Company Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={jobForm.company}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, company: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="e.g. TechCorp Solutions"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        value={jobForm.location}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, location: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="Bangalore / Remote"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Work Mode
                      </label>
                      <select
                        value={jobForm.mode}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, mode: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm"
                      >
                        <option value="Remote">Remote</option>
                        <option value="Hybrid">Hybrid</option>
                        <option value="On-site">On-site</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Duration
                      </label>
                      <input
                        type="text"
                        value={jobForm.duration}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, duration: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="Full-time / 6 months"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Stipend / Salary
                      </label>
                      <input
                        type="text"
                        value={jobForm.stipend}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, stipend: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="₹8-12 LPA or ₹20,000/month"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Application Deadline
                      </label>
                      <input
                        type="date"
                        value={jobForm.deadline}
                        onChange={(e) =>
                          setJobForm({ ...jobForm, deadline: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Required Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={jobForm.skills}
                      onChange={(e) =>
                        setJobForm({ ...jobForm, skills: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      placeholder="React, Node.js, SQL"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Eligibility Criteria
                    </label>
                    <input
                      type="text"
                      value={jobForm.eligibility}
                      onChange={(e) =>
                        setJobForm({ ...jobForm, eligibility: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      placeholder="B.Tech / Any graduate with 0-2 years experience"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Career Path Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={pathForm.title}
                        onChange={(e) =>
                          setPathForm({ ...pathForm, title: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="e.g. AI / ML Engineer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Industry
                      </label>
                      <input
                        type="text"
                        value={pathForm.industry}
                        onChange={(e) =>
                          setPathForm({ ...pathForm, industry: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="IT, Healthcare, Government, Finance..."
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Stream / Category
                      </label>
                      <select
                        value={pathForm.category}
                        onChange={(e) =>
                          setPathForm({ ...pathForm, category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm"
                      >
                        <option value="Science">Science</option>
                        <option value="Commerce">Commerce</option>
                        <option value="Arts">Arts</option>
                        <option value="All">All Streams</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Entry Level
                      </label>
                      <select
                        value={pathForm.entry_level}
                        onChange={(e) =>
                          setPathForm({
                            ...pathForm,
                            entry_level: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm"
                      >
                        <option value="After 12th">After 12th</option>
                        <option value="After Graduation">After Graduation</option>
                        <option value="After PG">After PG</option>
                        <option value="Any">Any</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Demand Level
                      </label>
                      <select
                        value={pathForm.demand_level}
                        onChange={(e) =>
                          setPathForm({
                            ...pathForm,
                            demand_level: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm"
                      >
                        <option value="High">High</option>
                        <option value="Very High">Very High</option>
                        <option value="Future">Future</option>
                        <option value="Moderate">Moderate</option>
                        <option value="Stable">Stable</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Salary Range
                      </label>
                      <input
                        type="text"
                        value={pathForm.salary_range}
                        onChange={(e) =>
                          setPathForm({
                            ...pathForm,
                            salary_range: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="8L-40L"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Skill Type
                      </label>
                      <input
                        type="text"
                        value={pathForm.skill_type}
                        onChange={(e) =>
                          setPathForm({
                            ...pathForm,
                            skill_type: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="Technical / Analytical / Creative"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Work Type
                      </label>
                      <input
                        type="text"
                        value={pathForm.work_type}
                        onChange={(e) =>
                          setPathForm({
                            ...pathForm,
                            work_type: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="Private / Govt / Remote"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Overview
                    </label>
                    <textarea
                      rows={2}
                      value={pathForm.overview}
                      onChange={(e) =>
                        setPathForm({ ...pathForm, overview: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                      placeholder="Short summary of what professionals in this role do..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Roadmap Steps
                      </label>
                      <input
                        type="text"
                        value={pathForm.roadmap}
                        onChange={(e) =>
                          setPathForm({ ...pathForm, roadmap: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="12th -> B.Tech -> DSA -> Projects"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Key Skills
                      </label>
                      <input
                        type="text"
                        value={pathForm.skills}
                        onChange={(e) =>
                          setPathForm({ ...pathForm, skills: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="Python, SQL, Machine Learning"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Core Subjects
                      </label>
                      <input
                        type="text"
                        value={pathForm.core_subjects}
                        onChange={(e) =>
                          setPathForm({
                            ...pathForm,
                            core_subjects: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="Linear Algebra, Statistics, DBMS"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Tools &amp; Technologies
                      </label>
                      <input
                        type="text"
                        value={pathForm.tools}
                        onChange={(e) =>
                          setPathForm({ ...pathForm, tools: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent text-sm"
                        placeholder="VS Code, Git, PyTorch"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border)] text-sm font-medium hover:bg-[var(--accent)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Create'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}