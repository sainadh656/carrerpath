import { useCallback, useEffect, useState } from 'react';
import {
  Pen,
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Target,
  Award,
  Briefcase,
  Clock,
  DollarSign,
  LogIn,
  LogOut,
  LoaderCircle,
  AlertCircle,
  Check,
  X,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  getAuthToken,
  clearAuthToken,
  getUserProfile,
  updateUserProfile,
  withdrawAppliedJob,
} from '../api/client.js';

const SKILL_COLORS = [
  'bg-blue-500',
  'bg-yellow-500',
  'bg-cyan-500',
  'bg-green-500',
  'bg-purple-500',
  'bg-orange-500',
  'bg-pink-500',
  'bg-red-500',
];

function extractPrimaryEducation(education) {
  if (Array.isArray(education) && education.length > 0) {
    return {
      degree: education[0]?.degree || '',
      institution: education[0]?.institution || '',
      year: education[0]?.year || '',
    };
  }
  if (typeof education === 'string' && education.trim()) {
    return { degree: education.trim(), institution: '', year: '' };
  }
  return { degree: '', institution: '', year: '' };
}

export default function Profile({
  onRetakeOnboarding,
  onOpenAuth,
  currentUser,
  onAuthChange,
}) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saveMessage, setSaveMessage] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formState, setFormState] = useState({
    full_name: '',
    role: '',
    phone: '',
    location: '',
    degree: '',
    institution: '',
    year: '',
    projects_built: 0,
  });

  const [showSkillForm, setShowSkillForm] = useState(false);
  const [newSkill, setNewSkill] = useState({ name: '', level: 75 });

  const [showCertForm, setShowCertForm] = useState(false);
  const [newCert, setNewCert] = useState({
    name: '',
    issuer: '',
    date: new Date().toISOString().slice(0, 10),
  });

  const showToast = (msg) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(null), 3500);
  };

  const loadProfile = useCallback(async (signal) => {
    const token = getAuthToken();
    if (!token) {
      setProfile(null);
      setError('Please sign in to load your profile from the API.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await getUserProfile(signal);
      setProfile(data);
    } catch (err) {
      if (err.name !== 'CanceledError') {
        setError(err.message || 'Failed to load profile');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadProfile(controller.signal);
    return () => controller.abort();
  }, [loadProfile, currentUser]);

  const startEditing = () => {
    if (!profile) return;
    const edu = extractPrimaryEducation(profile.education);
    setFormState({
      full_name: profile.full_name || '',
      role: profile.role || '',
      phone: profile.phone || '',
      location: profile.location || '',
      degree: edu.degree,
      institution: edu.institution,
      year: edu.year,
      projects_built: Number(profile.projects_built ?? 0) || 0,
    });
    setSaveMessage(null);
    setError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setError(null);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile || saving) return;

    setSaving(true);
    setError(null);
    setSaveMessage(null);

    const existingEdu = Array.isArray(profile.education) ? profile.education : [];
    const updatedPrimaryEdu = {
      ...(existingEdu[0] || {}),
      degree: formState.degree.trim(),
      institution: formState.institution.trim(),
      year: formState.year.trim(),
    };
    const nextEducation =
      updatedPrimaryEdu.degree ||
      updatedPrimaryEdu.institution ||
      updatedPrimaryEdu.year
        ? [updatedPrimaryEdu, ...existingEdu.slice(1)]
        : existingEdu.slice(1);

    const updatedPayload = {
      ...profile,
      full_name: formState.full_name.trim(),
      role: formState.role.trim(),
      phone: formState.phone.trim(),
      location: formState.location.trim(),
      education: nextEducation,
      projects_built: Number(formState.projects_built) || 0,
    };

    try {
      await updateUserProfile(updatedPayload);
      setProfile(updatedPayload);
      onAuthChange?.(updatedPayload);
      setIsEditing(false);
      showToast('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to save profile changes');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSkill = async (e) => {
    e.preventDefault();
    if (!profile || saving || !newSkill.name.trim()) return;

    const clampedLevel = Math.min(100, Math.max(0, Number(newSkill.level) || 0));
    const existingSkills = Array.isArray(profile.skills) ? profile.skills : [];
    const nextSkills = [
      ...existingSkills,
      {
        name: newSkill.name.trim(),
        level: clampedLevel,
        color: SKILL_COLORS[existingSkills.length % SKILL_COLORS.length],
      },
    ];

    setSaving(true);
    setError(null);
    try {
      await updateUserProfile({ ...profile, skills: nextSkills });
      setProfile((prev) => ({ ...prev, skills: nextSkills }));
      setNewSkill({ name: '', level: 75 });
      setShowSkillForm(false);
      showToast('Skill added.');
    } catch (err) {
      setError(err.message || 'Could not save skill');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveSkill = async (indexToRemove) => {
    if (!profile || saving) return;
    const existingSkills = Array.isArray(profile.skills) ? profile.skills : [];
    const nextSkills = existingSkills.filter((_, idx) => idx !== indexToRemove);

    setSaving(true);
    setError(null);
    try {
      await updateUserProfile({ ...profile, skills: nextSkills });
      setProfile((prev) => ({ ...prev, skills: nextSkills }));
      showToast('Skill removed.');
    } catch (err) {
      setError(err.message || 'Could not remove skill');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCertification = async (e) => {
    e.preventDefault();
    if (!profile || saving || !newCert.name.trim()) return;

    const existingCerts = Array.isArray(profile.certifications)
      ? profile.certifications
      : [];
    const nextCerts = [
      ...existingCerts,
      {
        name: newCert.name.trim(),
        issuer: newCert.issuer.trim(),
        date: newCert.date || new Date().toISOString().slice(0, 10),
        verified: true,
      },
    ];

    setSaving(true);
    setError(null);
    try {
      await updateUserProfile({ ...profile, certifications: nextCerts });
      setProfile((prev) => ({ ...prev, certifications: nextCerts }));
      setNewCert({
        name: '',
        issuer: '',
        date: new Date().toISOString().slice(0, 10),
      });
      setShowCertForm(false);
      showToast('Certification added.');
    } catch (err) {
      setError(err.message || 'Could not save certification');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCertification = async (indexToRemove) => {
    if (!profile || saving) return;
    const existingCerts = Array.isArray(profile.certifications)
      ? profile.certifications
      : [];
    const nextCerts = existingCerts.filter((_, idx) => idx !== indexToRemove);

    setSaving(true);
    setError(null);
    try {
      await updateUserProfile({ ...profile, certifications: nextCerts });
      setProfile((prev) => ({ ...prev, certifications: nextCerts }));
      showToast('Certification removed.');
    } catch (err) {
      setError(err.message || 'Could not remove certification');
    } finally {
      setSaving(false);
    }
  };

  const handleWithdrawJob = async (jobId, title) => {
    if (!profile || saving) return;
    if (!window.confirm(`Withdraw your application for "${title}"?`)) return;

    setSaving(true);
    setError(null);
    try {
      const res = await withdrawAppliedJob(jobId);
      const nextApplied = Array.isArray(res?.applied_jobs)
        ? res.applied_jobs
        : (profile.applied_jobs || []).filter(
            (j) => Number(j.id) !== Number(jobId)
          );

      const updated = { ...profile, applied_jobs: nextApplied };
      setProfile(updated);
      onAuthChange?.(updated);
      showToast('Application withdrawn.');
    } catch (err) {
      setError(err.message || 'Could not withdraw application');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    clearAuthToken();
    setProfile(null);
    setIsEditing(false);
    setShowSkillForm(false);
    setShowCertForm(false);
    onAuthChange?.(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <LoaderCircle className="w-10 h-10 text-[var(--primary)] animate-spin" />
        <p className="text-[var(--muted-foreground)]">Loading your profile…</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto p-6 mt-8 bg-[var(--card)] border border-[var(--border)] rounded-2xl text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2>Sign in to view your profile</h2>
        <p className="text-sm text-[var(--muted-foreground)]">
          {error ||
            'Authenticate with your account to fetch details from /users/profile.'}
        </p>
        <button
          type="button"
          onClick={() => onOpenAuth?.('login')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-sm font-medium"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign In / Register</span>
        </button>
      </div>
    );
  }

  const displayName = profile.full_name || profile.username || 'User';
  const roleLabel = profile.role || 'Member';
  const skills = Array.isArray(profile.skills) ? profile.skills : [];
  const certifications = Array.isArray(profile.certifications)
    ? profile.certifications
    : [];
  const appliedJobs = Array.isArray(profile.applied_jobs)
    ? profile.applied_jobs
    : [];
  const projects = Array.isArray(profile.projects) ? profile.projects : [];
  const recentActivity = Array.isArray(profile.recent_activity)
    ? profile.recent_activity
    : [];
  const primaryEdu = extractPrimaryEducation(profile.education);
  const educationSummary =
    [primaryEdu.degree, primaryEdu.institution, primaryEdu.year]
      .filter(Boolean)
      .join(' · ') || 'Not specified';

  const stats = [
    {
      label: 'Applied Jobs',
      value: String(appliedJobs.length),
      icon: Briefcase,
      color: 'text-indigo-600',
    },
    {
      label: 'Certifications',
      value: String(certifications.length),
      icon: GraduationCap,
      color: 'text-blue-600',
    },
    {
      label: 'Projects Built',
      value: String(profile.projects_built ?? projects.length ?? 0),
      icon: Target,
      color: 'text-green-600',
    },
    {
      label: 'Skills Learned',
      value: String(skills.length),
      icon: Award,
      color: 'text-purple-600',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
      {saveMessage && (
        <div className="mb-4 rounded-xl border border-green-200 bg-green-50 text-green-800 px-4 py-3 text-sm flex items-center gap-2">
          <Check className="w-4 h-4 text-green-600 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl p-6 md:p-8 text-white mb-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-4xl shrink-0">
            👤
          </div>
          <div className="flex-1 min-w-0 w-full">
            <div className="flex items-start justify-between gap-4 mb-2 flex-wrap">
              <div>
                <h1 className="text-3xl mb-1">{displayName}</h1>
                <p className="text-blue-100">
                  @{profile.username} · {roleLabel}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={isEditing ? cancelEditing : startEditing}
                  className={`backdrop-blur-sm px-3 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 text-sm ${
                    isEditing
                      ? 'bg-white text-blue-600 font-medium'
                      : 'bg-white/20 hover:bg-white/30 text-white'
                  }`}
                  title="Edit profile"
                  aria-label="Edit profile"
                >
                  {isEditing ? (
                    <>
                      <X className="w-4 h-4" />
                      <span>Cancel</span>
                    </>
                  ) : (
                    <>
                      <Pen className="w-4 h-4" />
                      <span>Edit Profile</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="bg-white/20 backdrop-blur-sm px-3 py-2 rounded-lg hover:bg-white/30 transition-colors inline-flex items-center gap-1.5 text-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 shrink-0" />
                <span className="truncate">{profile.email || 'No email'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 shrink-0" />
                <span>{profile.phone || 'No phone added'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>{profile.location || 'Location not set'}</span>
              </div>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span className="truncate">{educationSummary}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isEditing && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-[var(--card)] border border-blue-200 dark:border-blue-800 rounded-2xl p-6 mb-6 space-y-5 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <div>
              <h2 className="text-lg">Edit Profile Details</h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Update your personal information, role, and education
              </p>
            </div>
            {onRetakeOnboarding && (
              <button
                type="button"
                onClick={onRetakeOnboarding}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                Retake Career Preferences
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={formState.full_name}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    full_name: e.target.value,
                  }))
                }
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                Target Role / Title
              </label>
              <input
                type="text"
                value={formState.role}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, role: e.target.value }))
                }
                placeholder="e.g., Full Stack Developer"
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={formState.phone}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                Location
              </label>
              <input
                type="text"
                value={formState.location}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    location: e.target.value,
                  }))
                }
                placeholder="City, State"
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                Degree / Course
              </label>
              <input
                type="text"
                value={formState.degree}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, degree: e.target.value }))
                }
                placeholder="e.g., B.Tech in Computer Science"
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                College / Institution
              </label>
              <input
                type="text"
                value={formState.institution}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    institution: e.target.value,
                  }))
                }
                placeholder="Enter college or university"
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                Graduation Year
              </label>
              <input
                type="text"
                value={formState.year}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, year: e.target.value }))
                }
                placeholder="e.g., 2026"
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                Projects Built Count
              </label>
              <input
                type="number"
                min="0"
                value={formState.projects_built}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    projects_built: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-[var(--border)] hover:bg-[var(--accent)] text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 text-sm font-medium transition-colors"
            >
              {saving ? (
                <LoaderCircle className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5"
            >
              <Icon className={`w-6 h-6 ${stat.color} mb-2`} />
              <div className="text-2xl mb-1">{stat.value}</div>
              <div className="text-sm text-[var(--muted-foreground)]">
                {stat.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Applied Jobs Section */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            <h2>Applied Jobs &amp; Internships ({appliedJobs.length})</h2>
          </div>
        </div>

        {appliedJobs.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            You haven&apos;t applied to any jobs or internships yet. Explore the
            Jobs tab to submit your first application.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {appliedJobs.map((job) => (
              <div
                key={job.id}
                className="p-4 rounded-xl border border-[var(--border)] hover:bg-[var(--accent)]/40 transition-colors flex items-start gap-3.5"
              >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center text-2xl shrink-0">
                  {job.logo || '💼'}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="min-w-0">
                      <h4 className="truncate font-semibold">{job.title}</h4>
                      <p className="text-xs text-[var(--muted-foreground)] truncate">
                        {job.company}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                        {job.status || 'Applied'}
                      </span>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleWithdrawJob(job.id, job.title)}
                        title="Withdraw application"
                        aria-label={`Withdraw application for ${job.title}`}
                        className="text-red-500 hover:text-red-700 p-1 rounded-lg hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted-foreground)] mt-2">
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        job.type === 'Internship'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-purple-100 text-purple-700'
                      }`}
                    >
                      {job.type || 'Job'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {job.location} ({job.mode})
                    </span>
                    {job.stipend && (
                      <span className="inline-flex items-center gap-1 text-green-600 font-medium">
                        <DollarSign className="w-3.5 h-3.5" />
                        {job.stipend}
                      </span>
                    )}
                    {job.appliedAt && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Applied {job.appliedAt}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Skills & Certifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2>Skills &amp; Proficiency</h2>
            <button
              type="button"
              disabled={saving}
              onClick={() => setShowSkillForm((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline text-sm disabled:opacity-50"
            >
              {showSkillForm ? (
                <>
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Add Skill</span>
                </>
              )}
            </button>
          </div>

          {showSkillForm && (
            <form
              onSubmit={handleCreateSkill}
              className="mb-5 p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-[var(--muted)]/40 space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                  Skill Name *
                </label>
                <input
                  type="text"
                  required
                  value={newSkill.name}
                  onChange={(e) =>
                    setNewSkill((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g., React.js, Python, SQL"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="skill-range"
                    className="text-xs font-medium text-[var(--muted-foreground)]"
                  >
                    Proficiency Range (0–100%)
                  </label>
                  <span className="text-xs font-semibold text-blue-600">
                    {newSkill.level}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    id="skill-range"
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={newSkill.level}
                    onChange={(e) =>
                      setNewSkill((prev) => ({
                        ...prev,
                        level: Number(e.target.value),
                      }))
                    }
                    className="flex-1 accent-blue-600 cursor-pointer"
                  />
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={newSkill.level}
                    onChange={(e) =>
                      setNewSkill((prev) => ({
                        ...prev,
                        level: Number(e.target.value),
                      }))
                    }
                    aria-label="Proficiency percentage"
                    className="w-16 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm text-center"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSkillForm(false)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs hover:bg-[var(--accent)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !newSkill.name.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 text-xs font-medium"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Skill</span>
                </button>
              </div>
            </form>
          )}

          {skills.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              No skills added yet. Click &ldquo;Add Skill&rdquo; to add one.
            </p>
          ) : (
            <div className="space-y-4">
              {skills.map((skill, idx) => (
                <div key={`${skill.name}-${idx}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm">{skill.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-[var(--muted-foreground)]">
                        {skill.level}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(idx)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title={`Remove ${skill.name}`}
                        aria-label={`Remove ${skill.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="w-full bg-[var(--muted)] rounded-full h-2 overflow-hidden">
                    <div
                      className={`${skill.color || 'bg-blue-500'} h-2 rounded-full transition-all duration-500`}
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2>Certifications</h2>
            <button
              type="button"
              disabled={saving}
              onClick={() => setShowCertForm((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline text-sm disabled:opacity-50"
            >
              {showCertForm ? (
                <>
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Add Certification</span>
                </>
              )}
            </button>
          </div>

          {showCertForm && (
            <form
              onSubmit={handleCreateCertification}
              className="mb-5 p-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-[var(--muted)]/40 space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                  Certificate Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCert.name}
                  onChange={(e) =>
                    setNewCert((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g., AWS Certified Cloud Practitioner"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Issue Company / Organization *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCert.issuer}
                    onChange={(e) =>
                      setNewCert((prev) => ({
                        ...prev,
                        issuer: e.target.value,
                      }))
                    }
                    placeholder="e.g., Amazon Web Services, Coursera"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
                    Issue Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newCert.date}
                    onChange={(e) =>
                      setNewCert((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--background)] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCertForm(false)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs hover:bg-[var(--accent)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !newCert.name.trim() || !newCert.issuer.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 text-xs font-medium"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Certification</span>
                </button>
              </div>
            </form>
          )}

          {certifications.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              No certifications recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {certifications.map((cert, idx) => (
                <div
                  key={`${cert.name || idx}-${idx}`}
                  className="p-4 rounded-lg border border-[var(--border)] hover:bg-[var(--accent)] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h4 className="flex-1">
                      {typeof cert === 'string' ? cert : cert.name}
                    </h4>
                    <div className="flex items-center gap-2 shrink-0">
                      {cert.verified && (
                        <span className="text-green-600 text-xs bg-green-50 px-2 py-0.5 rounded-full">
                          Verified
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveCertification(idx)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title="Remove certification"
                        aria-label="Remove certification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {cert.issuer && (
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {cert.issuer}
                    </p>
                  )}
                  {cert.date && (
                    <p className="text-xs text-[var(--muted-foreground)] mt-1">
                      Issued: {cert.date}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {recentActivity.length > 0 && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 mt-6">
          <h2 className="mb-4">Recent Activity</h2>
          <div className="space-y-3">
            {recentActivity.map((entry, idx) => (
              <div
                key={idx}
                className="flex items-center gap-4 p-3 rounded-lg hover:bg-[var(--accent)] transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center text-xl shrink-0">
                  {entry.icon || '📌'}
                </div>
                <div className="flex-1">
                  <p className="text-sm">
                    <span className="font-medium">
                      {entry.action || 'Activity'}
                    </span>{' '}
                    {entry.target || ''}
                  </p>
                  {entry.date && (
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {entry.date}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}