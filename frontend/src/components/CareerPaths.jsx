import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  LoaderCircle,
  AlertCircle,
  Search,
  Layers,
  GraduationCap,
  Wrench,
  Briefcase,
  Target,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { getCareerPaths } from '../api/client.js';

function makeIndustryStyle(color, shade = '500', nextShade = '600') {
  return {
    gradient: `from-${color}-${shade} to-${color}-${nextShade}`,
    bg: `bg-${color}-50`,
    border: `border-${color}-200`,
    badge: `bg-${color}-100 text-${color}-700`,
  };
}

const INDUSTRY_STYLES = {
  IT: { ...makeIndustryStyle('blue'), bg: 'bg-blue-200' },
  Healthcare: makeIndustryStyle('red'),
  Finance: makeIndustryStyle('green'),
  Design: makeIndustryStyle('pink'),
  Government: makeIndustryStyle('amber'),
  Business: makeIndustryStyle('orange'),
  Education: makeIndustryStyle('teal'),
  Media: makeIndustryStyle('purple'),
  Law: makeIndustryStyle('slate'),
  Aviation: makeIndustryStyle('sky'),
  Hospitality: makeIndustryStyle('rose'),
  Defense: {
    ...makeIndustryStyle('lime', '600', '700'),
    badge: 'bg-lime-100 text-lime-800',
  },
  NGO: makeIndustryStyle('emerald'),
};

const DEFAULT_STYLE = makeIndustryStyle('indigo');

const INDUSTRIES = ['All', ...Object.keys(INDUSTRY_STYLES)];

function getDemandBadgeClass(level) {
  if (level === 'Very High') return 'bg-green-100 text-green-700';
  if (level === 'High') return 'bg-blue-100 text-blue-700';
  if (level === 'Moderate') return 'bg-yellow-100 text-yellow-700';
  return 'bg-gray-100 text-gray-600';
}

function splitCsv(value) {
  return value
    ? value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
}

function PathIcon({ icon, fallback = '🎯', className = 'w-7 h-7' }) {
  if (icon && icon.startsWith('http')) {
    return <img src={icon} alt="" className={`${className} object-contain rounded`} />;
  }
  return <span>{icon || fallback}</span>;
}

// Reusable tag section for skills, subjects, and tools in the detail panel
function TagGroup({ icon: Icon, title, csvText, tagClass }) {
  const items = splitCsv(csvText);
  if (items.length === 0) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-[var(--primary)]" />
        <h4>{title}</h4>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <span key={item} className={`text-xs px-2 py-1 rounded-lg ${tagClass}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function CareerPaths({ onOpenRoadmap, darkMode }) {
  const [paths, setPaths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPath, setSelectedPath] = useState(null);
  const [industry, setIndustry] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const loadPaths = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCareerPaths(signal);
      setPaths(data);
    } catch (err) {
      if (err.name !== 'CanceledError') {
        setError(err.message || 'Failed to load career paths');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadPaths(controller.signal);
    return () => controller.abort();
  }, [loadPaths]);

  const filteredPaths = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return paths.filter((item) => {
      const matchesIndustry = industry === 'All' || item.industry === industry;
      const matchesSearch =
        item.title?.toLowerCase().includes(query) ||
        item.industry?.toLowerCase().includes(query) ||
        (item.interest || '').toLowerCase().includes(query);
      return matchesIndustry && matchesSearch;
    });
  }, [paths, industry, searchQuery]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <LoaderCircle className="w-10 h-10 text-[var(--primary)] animate-spin" />
        <p className="text-[var(--muted-foreground)]">Loading career paths…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
          <AlertCircle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-red-700">Could not load career paths</h2>
        <p className="text-sm text-[var(--muted-foreground)] max-w-sm">{error}</p>
        <button
          type="button"
          onClick={() => loadPaths()}
          className="mt-2 px-5 py-2 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] hover:shadow-lg transition-all duration-200"
        >
          Retry
        </button>
      </div>
    );
  }

  const activeStyle = selectedPath
    ? INDUSTRY_STYLES[selectedPath.industry] || DEFAULT_STYLE
    : DEFAULT_STYLE;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="mb-2">Explore Career Paths</h1>
        <p className="text-[var(--muted-foreground)]">
          {paths.length} careers across {Object.keys(INDUSTRY_STYLES).length}+ industries —
          find what fits you
        </p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted-foreground)]" />
        <input
          type="text"
          placeholder="Search by title, industry or interest…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-[var(--border)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] focus:outline-none bg-[var(--card)] text-sm"
        />
      </div>

      <div className="flex gap-2 flex-wrap mb-6">
        {INDUSTRIES.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => setIndustry(tag)}
            className={`px-3 py-1 rounded-full text-xs transition-all duration-200 border ${
              industry === tag
                ? 'bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)] shadow'
                : 'bg-[var(--card)] border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredPaths.length === 0 ? (
            <div className="sm:col-span-2 text-center py-16 text-[var(--muted-foreground)]">
              <Target className="w-10 h-10 mx-auto mb-3 opacity-30" />
              No careers match your search.
            </div>
          ) : (
            filteredPaths.map((item, idx) => {
              const style = INDUSTRY_STYLES[item.industry] || DEFAULT_STYLE;
              const previewSkills = splitCsv(item.skills).slice(0, 3);
              const isSelected = selectedPath?.title === item.title;

              return (
                <button
                  key={item.id ?? item.title ?? idx}
                  type="button"
                  onClick={() => setSelectedPath(item)}
                  className={`${
                    darkMode ? 'bg-slate-800 text-white' : style.bg
                  } border-1 ${style.border} rounded-xl p-5 text-left hover:shadow-lg transition-all duration-200 hover:scale-[1.02] flex flex-col ${
                    isSelected ? 'ring-2 ring-[var(--primary)]' : ''
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${style.gradient} flex items-center justify-center mb-3 text-2xl`}
                  >
                    <PathIcon icon={item.icon} className="w-7 h-7" />
                  </div>
                  <h3 className="mb-1 truncate">{item.title}</h3>
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${style.badge}`}>
                      {item.industry}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${getDemandBadgeClass(
                        item.demand_level
                      )}`}
                    >
                      {item.demand_level} demand
                    </span>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] mb-3 line-clamp-2">
                    {item.overview}
                  </p>
                  {previewSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {previewSkills.map((skill) => (
                        <span
                          key={skill}
                          className="text-xs bg-white/70 border border-white rounded-lg px-2 py-0.5 text-slate-800"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-sm mt-auto pt-1">
                    <span className="text-green-600 font-medium">{item.salary_range}</span>
                    <ChevronRight className="w-4 h-4 text-[var(--muted-foreground)]" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-1">
          {selectedPath ? (
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 sticky top-6 space-y-5">
              <div>
                <div
                  className={`w-14 h-14 rounded-xl bg-gradient-to-br ${activeStyle.gradient} flex items-center justify-center mb-3 text-2xl`}
                >
                  <PathIcon icon={selectedPath.icon} className="w-8 h-8" />
                </div>
                <h2 className="mb-1">{selectedPath.title}</h2>
                <div className="flex flex-wrap gap-2 mb-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${activeStyle.badge}`}>
                    {selectedPath.industry}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${getDemandBadgeClass(
                      selectedPath.demand_level
                    )}`}
                  >
                    {selectedPath.demand_level} demand
                  </span>
                  {selectedPath.entry_level && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      {selectedPath.entry_level}
                    </span>
                  )}
                </div>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {selectedPath.overview}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-4 h-4 text-[var(--primary)]" />
                  <h4>Salary Range</h4>
                </div>
                <p className="text-sm font-semibold text-green-600">
                  {selectedPath.salary_range}
                </p>
              </div>

              <TagGroup
                icon={Layers}
                title="Key Skills"
                csvText={selectedPath.skills}
                tagClass="bg-[var(--accent)] text-[var(--accent-foreground)]"
              />

              <TagGroup
                icon={GraduationCap}
                title="Core Subjects"
                csvText={selectedPath.core_subjects}
                tagClass="bg-blue-50 text-blue-700"
              />

              <TagGroup
                icon={Wrench}
                title="Tools / Technologies"
                csvText={selectedPath.tools}
                tagClass="bg-purple-50 text-purple-700"
              />

              {selectedPath.projects && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Briefcase className="w-4 h-4 text-[var(--primary)]" />
                    <h4>Sample Projects</h4>
                  </div>
                  <ul className="space-y-1">
                    {splitCsv(selectedPath.projects).map((proj) => (
                      <li
                        key={proj}
                        className="text-sm text-[var(--muted-foreground)]"
                      >
                        - {proj}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedPath.future_scope && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
                  <span className="font-medium">Future scope: </span>
                  {selectedPath.future_scope}
                </div>
              )}

              <button
                type="button"
                onClick={() => onOpenRoadmap?.(selectedPath)}
                className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 rounded-xl hover:shadow-lg transition-all duration-200"
              >
                View Full Roadmap →
              </button>
            </div>
          ) : (
            <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 text-center sticky top-6">
              <div className="w-16 h-16 rounded-full bg-[var(--accent)] mx-auto mb-4 flex items-center justify-center">
                <Target className="w-8 h-8 text-[var(--muted-foreground)]" />
              </div>
              <h3 className="mb-2">Select a Career Path</h3>
              <p className="text-sm text-[var(--muted-foreground)]">
                Click any card to see detailed info, skills, tools, and roadmap
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}