// src/components/Dashboard.jsx
import { useState, useMemo } from 'react';
import {
  Briefcase,
  Building2,
  Cpu,
  Layers,
  TrendingUp,
  ArrowUpRight,
  BarChart3,
  PieChart as PieChartIcon,
  Award,
} from 'lucide-react';

const SECTORS_DATA = [
  {
    id: 'ai-data',
    name: 'AI & Data Science',
    share: 24,
    growth: '+34%',
    avgSalary: '₹14.5 LPA',
    color: 'from-blue-500 to-indigo-600',
    badgeColor: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    barColor: 'bg-blue-500',
    strokeHex: '#3b82f6',
    careers: [
      { title: 'AI / ML Engineer', demand: 96, salary: '₹16–28 LPA', openings: '18.4k' },
      { title: 'Data Scientist', demand: 89, salary: '₹12–22 LPA', openings: '14.2k' },
      { title: 'Data Engineer', demand: 85, salary: '₹10–18 LPA', openings: '11.8k' },
    ],
    companies: [
      { name: 'Google', roles: 420, rating: 4.6, hiringTrend: '+22%' },
      { name: 'Microsoft', roles: 380, rating: 4.5, hiringTrend: '+19%' },
      { name: 'NVIDIA', roles: 290, rating: 4.8, hiringTrend: '+41%' },
      { name: 'Fractal Analytics', roles: 215, rating: 4.2, hiringTrend: '+15%' },
    ],
    skills: [
      { name: 'Python & PyTorch', score: 95 },
      { name: 'LLM Fine-Tuning / RAG', score: 92 },
      { name: 'SQL & Apache Spark', score: 86 },
      { name: 'MLOps & Model Deployment', score: 81 },
    ],
  },
  {
    id: 'cloud-sec',
    name: 'Cloud & Cybersecurity',
    share: 18,
    growth: '+28%',
    avgSalary: '₹13.2 LPA',
    color: 'from-emerald-500 to-teal-600',
    badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    barColor: 'bg-emerald-500',
    strokeHex: '#10b981',
    careers: [
      { title: 'Cloud Solutions Architect', demand: 92, salary: '₹18–32 LPA', openings: '12.1k' },
      { title: 'Cybersecurity Analyst', demand: 90, salary: '₹10–20 LPA', openings: '15.6k' },
      { title: 'DevSecOps Engineer', demand: 84, salary: '₹12–22 LPA', openings: '9.4k' },
    ],
    companies: [
      { name: 'Amazon (AWS)', roles: 510, rating: 4.3, hiringTrend: '+25%' },
      { name: 'Palo Alto Networks', roles: 240, rating: 4.5, hiringTrend: '+30%' },
      { name: 'CrowdStrike', roles: 195, rating: 4.6, hiringTrend: '+27%' },
      { name: 'TCS Cyber Defense', roles: 620, rating: 4.0, hiringTrend: '+18%' },
    ],
    skills: [
      { name: 'AWS / Azure Architecture', score: 94 },
      { name: 'Kubernetes & Docker', score: 89 },
      { name: 'Zero Trust & IAM', score: 87 },
      { name: 'Terraform / CI-CD', score: 83 },
    ],
  },
  {
    id: 'software-eng',
    name: 'Full-Stack & Product Eng',
    share: 18,
    growth: '+21%',
    avgSalary: '₹11.8 LPA',
    color: 'from-violet-500 to-purple-600',
    badgeColor: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
    barColor: 'bg-violet-500',
    strokeHex: '#8b5cf6',
    careers: [
      { title: 'Full-Stack Developer', demand: 93, salary: '₹9–18 LPA', openings: '24.5k' },
      { title: 'Platform / Backend Engineer', demand: 87, salary: '₹12–24 LPA', openings: '16.0k' },
      { title: 'Mobile App Developer', demand: 79, salary: '₹8–16 LPA', openings: '10.3k' },
    ],
    companies: [
      { name: 'Atlassian', roles: 210, rating: 4.6, hiringTrend: '+16%' },
      { name: 'Uber', roles: 265, rating: 4.4, hiringTrend: '+20%' },
      { name: 'Razorpay', roles: 190, rating: 4.3, hiringTrend: '+24%' },
      { name: 'Infosys', roles: 890, rating: 4.0, hiringTrend: '+12%' },
    ],
    skills: [
      { name: 'React / Next.js & TypeScript', score: 93 },
      { name: 'Node.js / Java Spring Boot', score: 88 },
      { name: 'System Design & APIs', score: 85 },
      { name: 'PostgreSQL & Redis', score: 80 },
    ],
  },
  {
    id: 'medical-health',
    name: 'Medical & Healthcare',
    share: 16,
    growth: '+25%',
    avgSalary: '₹11.5 LPA',
    color: 'from-rose-500 to-pink-600',
    badgeColor: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    barColor: 'bg-rose-500',
    strokeHex: '#f43f5e',
    careers: [
      { title: 'Specialist Physician / Surgeon', demand: 95, salary: '₹18–40 LPA', openings: '14.8k' },
      { title: 'Clinical Data & Health Informatics', demand: 88, salary: '₹9–18 LPA', openings: '11.5k' },
      { title: 'Registered Nurse / ICU Specialist', demand: 92, salary: '₹5–11 LPA', openings: '32.0k' },
    ],
    companies: [
      { name: 'Apollo Hospitals', roles: 740, rating: 4.4, hiringTrend: '+23%' },
      { name: 'Fortis Healthcare', roles: 520, rating: 4.2, hiringTrend: '+19%' },
      { name: 'Manipal Hospitals', roles: 480, rating: 4.3, hiringTrend: '+21%' },
      { name: 'Sun Pharma / Dr. Reddy’s', roles: 610, rating: 4.3, hiringTrend: '+17%' },
    ],
    skills: [
      { name: 'Clinical Diagnostics & Patient Care', score: 96 },
      { name: 'Electronic Health Records (EHR)', score: 87 },
      { name: 'Biostatistics & Clinical Trials', score: 84 },
      { name: 'Telemedicine & Medical Imaging AI', score: 80 },
    ],
  },
  {
    id: 'gov-public',
    name: 'Government & Public Sector',
    share: 14,
    growth: '+15%',
    avgSalary: '₹9.8 LPA',
    color: 'from-cyan-600 to-sky-700',
    badgeColor: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300',
    barColor: 'bg-cyan-600',
    strokeHex: '#0891b2',
    careers: [
      { title: 'Civil Services & Policy Administrator', demand: 94, salary: '₹10–22 LPA', openings: '9.2k' },
      { title: 'PSU Engineer / Technical Officer', demand: 89, salary: '₹11–19 LPA', openings: '16.5k' },
      { title: 'Public Digital Infrastructure Analyst', demand: 85, salary: '₹8–16 LPA', openings: '12.4k' },
    ],
    companies: [
      { name: 'UPSC / State Public Service', roles: 950, rating: 4.7, hiringTrend: '+14%' },
      { name: 'ISRO / DRDO', roles: 430, rating: 4.8, hiringTrend: '+22%' },
      { name: 'NIC & Digital India Corp', roles: 390, rating: 4.2, hiringTrend: '+26%' },
      { name: 'NTPC / ONGC / SBI', roles: 880, rating: 4.4, hiringTrend: '+12%' },
    ],
    skills: [
      { name: 'Public Policy & Governance', score: 93 },
      { name: 'e-Governance & Digital Public Goods', score: 88 },
      { name: 'Project & Infrastructure Management', score: 86 },
      { name: 'Regulatory Compliance & Economics', score: 82 },
    ],
  },
  {
    id: 'product-design',
    name: 'Product & FinTech Growth',
    share: 10,
    growth: '+19%',
    avgSalary: '₹12.4 LPA',
    color: 'from-amber-500 to-orange-600',
    badgeColor: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    barColor: 'bg-amber-500',
    strokeHex: '#f59e0b',
    careers: [
      { title: 'Technical Product Manager', demand: 88, salary: '₹15–28 LPA', openings: '8.7k' },
      { title: 'UI/UX Product Designer', demand: 83, salary: '₹9–17 LPA', openings: '11.2k' },
      { title: 'FinTech Business Analyst', demand: 81, salary: '₹8–15 LPA', openings: '13.4k' },
    ],
    companies: [
      { name: 'PhonePe', roles: 230, rating: 4.3, hiringTrend: '+21%' },
      { name: 'Swiggy', roles: 175, rating: 4.2, hiringTrend: '+14%' },
      { name: 'CRED', roles: 120, rating: 4.4, hiringTrend: '+18%' },
      { name: 'Deloitte Digital', roles: 410, rating: 4.1, hiringTrend: '+15%' },
    ],
    skills: [
      { name: 'Product Analytics & SQL', score: 90 },
      { name: 'Figma & Design Systems', score: 88 },
      { name: 'Go-To-Market & Roadmapping', score: 84 },
      { name: 'Financial Modeling', score: 79 },
    ],
  },
];

const SECTOR_TREND_SERIES = [
  { id: 'ai-data', shortLabel: 'AI', name: 'AI & Data', dotClass: 'bg-blue-500', barClass: 'bg-blue-500' },
  { id: 'cloud-sec', shortLabel: 'Cloud', name: 'Cloud', dotClass: 'bg-emerald-500', barClass: 'bg-emerald-500' },
  { id: 'software-eng', shortLabel: 'SWE', name: 'Software Eng', dotClass: 'bg-violet-500', barClass: 'bg-violet-500' },
  { id: 'medical-health', shortLabel: 'Medical', name: 'Medical', dotClass: 'bg-rose-500', barClass: 'bg-rose-500' },
  { id: 'gov-public', shortLabel: 'Gov', name: 'Government', dotClass: 'bg-cyan-600', barClass: 'bg-cyan-600' },
  { id: 'product-design', shortLabel: 'Product', name: 'Product', dotClass: 'bg-amber-500', barClass: 'bg-amber-500' },
];

const MONTHLY_DEMAND_TREND = [
  { month: 'Jul', scores: { 'ai-data': 68, 'cloud-sec': 58, 'software-eng': 64, 'medical-health': 62, 'gov-public': 55, 'product-design': 48 } },
  { month: 'Aug', scores: { 'ai-data': 72, 'cloud-sec': 61, 'software-eng': 66, 'medical-health': 65, 'gov-public': 57, 'product-design': 51 } },
  { month: 'Sep', scores: { 'ai-data': 78, 'cloud-sec': 65, 'software-eng': 67, 'medical-health': 69, 'gov-public': 60, 'product-design': 54 } },
  { month: 'Oct', scores: { 'ai-data': 84, 'cloud-sec': 70, 'software-eng': 70, 'medical-health': 73, 'gov-public': 62, 'product-design': 58 } },
  { month: 'Nov', scores: { 'ai-data': 91, 'cloud-sec': 74, 'software-eng': 72, 'medical-health': 77, 'gov-public': 66, 'product-design': 61 } },
  { month: 'Dec', scores: { 'ai-data': 96, 'cloud-sec': 79, 'software-eng': 75, 'medical-health': 82, 'gov-public': 69, 'product-design': 65 } },
];

// Reusable progress bar so we do not repeat track and fill classes everywhere
function ProgressBar({ percent, colorClass, trackClass = 'bg-gray-100 dark:bg-gray-800', heightClass = 'h-3' }) {
  return (
    <div className={`w-full ${trackClass} rounded-full ${heightClass} overflow-hidden`}>
      <div
        className={`${colorClass} ${heightClass} rounded-full transition-all duration-500`}
        style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }}
      />
    </div>
  );
}

export default function Dashboard({ onNavigate }) {
  const [selectedSectorId, setSelectedSectorId] = useState('ai-data');

  const activeSector = useMemo(
    () => SECTORS_DATA.find((s) => s.id === selectedSectorId) || SECTORS_DATA[0],
    [selectedSectorId]
  );

  const donutSegments = useMemo(() => {
    const circumference = 2 * Math.PI * 14;
    let cumulativePercent = 0;

    return SECTORS_DATA.map((sector) => {
      const strokeLength = (sector.share / 100) * circumference;
      const offset = -((cumulativePercent / 100) * circumference);
      cumulativePercent += sector.share;

      return {
        ...sector,
        strokeDasharray: `${strokeLength.toFixed(2)} ${circumference.toFixed(2)}`,
        strokeDashoffset: offset.toFixed(2),
      };
    });
  }, []);

  const maxOpenings = useMemo(
    () => Math.max(...activeSector.companies.map((c) => c.roles), 1),
    [activeSector]
  );

  const gradientBarClass = `bg-gradient-to-r ${activeSector.color}`;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 rounded-2xl p-6 md:p-8 text-white shadow-lg">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-200 text-xs font-medium mb-3">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>2026 Market Intelligence</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold mb-2">
            Career & Sector Analytics Dashboard
          </h1>
          <p className="text-blue-100/80 text-sm md:text-base max-w-2xl">
            Explore high-growth technology, medical, and government sectors alongside top employers, career roles, and skill benchmarks.
          </p>
        </div>

        {/* Top KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/15">
          <div>
            <div className="text-xs text-blue-200">Active Sector</div>
            <div className="text-lg md:text-xl font-semibold mt-0.5">{activeSector.name}</div>
          </div>
          <div>
            <div className="text-xs text-blue-200">YoY Sector Growth</div>
            <div className="text-lg md:text-xl font-semibold text-emerald-300 mt-0.5">
              {activeSector.growth}
            </div>
          </div>
          <div>
            <div className="text-xs text-blue-200">Typical Compensation</div>
            <div className="text-lg md:text-xl font-semibold mt-0.5">{activeSector.avgSalary}</div>
          </div>
          <div>
            <div className="text-xs text-blue-200">Market Share</div>
            <div className="text-lg md:text-xl font-semibold mt-0.5">{activeSector.share}%</div>
          </div>
        </div>
      </div>

      {/* Sector Selector Grid (6 Sectors) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <span>Select Industry Sector</span>
          </h2>
          <span className="text-xs text-[var(--muted-foreground)]">
            Click a sector to update all charts
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SECTORS_DATA.map((sector) => {
            const isSelected = sector.id === selectedSectorId;
            return (
              <button
                key={sector.id}
                type="button"
                onClick={() => setSelectedSectorId(sector.id)}
                className={`p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'border-blue-600 shadow-md ring-1 ring-blue-600'
                    : 'bg-[var(--card)] border-[var(--border)] hover:border-blue-400'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${sector.badgeColor}`}>
                    {sector.growth} YoY
                  </span>
                  <span className="text-sm font-bold">{sector.share}%</span>
                </div>
                <h3 className="font-semibold text-sm md:text-base">{sector.name}</h3>
                <div className="mt-3">
                  <ProgressBar
                    percent={sector.share * 3}
                    colorClass={sector.barColor}
                    trackClass="bg-gray-200 dark:bg-gray-800"
                    heightClass="h-1.5"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 1: Sector Market Share Donut + 6-Month Hiring Demand Grouped Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sector Distribution Visual (SVG Donut Chart) */}
        <div className="lg:col-span-5 bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-semibold flex items-center gap-2 mb-1">
              <PieChartIcon className="w-5 h-5 text-indigo-500" />
              <span>Hiring Share by Sector</span>
            </h2>
            <p className="text-xs text-[var(--muted-foreground)] mb-6">
              Distribution of tracked opportunities across private, medical & public sectors
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-auto">
            <div className="relative w-44 h-44 shrink-0">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-gray-200 dark:text-gray-800"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.id}
                    cx="18"
                    cy="18"
                    r="14"
                    fill="transparent"
                    stroke={seg.strokeHex}
                    strokeWidth="4"
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold">6</span>
                <span className="text-[11px] text-[var(--muted-foreground)]">Core Sectors</span>
              </div>
            </div>

            <div className="space-y-2 w-full">
              {SECTORS_DATA.map((s) => (
                <div key={s.id} className="flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-sm shrink-0 ${s.barColor}`} />
                    <span className="truncate max-w-[155px]">{s.name}</span>
                  </div>
                  <span className="font-semibold">{s.share}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 6-Month Hiring Velocity Grouped Bar Chart */}
        <div className="lg:col-span-7 bg-[var(--card)] border border-[var(--border)] rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-semibold flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-500" />
                <span>6-Month Sector Demand Index</span>
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Monthly hiring momentum index (H2 2026)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              {SECTOR_TREND_SERIES.map((series) => (
                <span key={series.id} className="flex items-center gap-1">
                  <span className={`w-2.5 h-2.5 rounded-full ${series.dotClass}`} /> {series.shortLabel}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-3 h-52 items-end pt-4 border-b border-[var(--border)] pb-2">
            {MONTHLY_DEMAND_TREND.map((item) => (
              <div key={item.month} className="flex flex-col items-center h-full justify-end gap-2">
                <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-40">
                  {SECTOR_TREND_SERIES.map((series) => {
                    const value = item.scores[series.id];
                    return (
                      <div
                        key={series.id}
                        title={`${series.name}: ${value}`}
                        className={`w-1.5 sm:w-2 ${series.barClass} rounded-t transition-all duration-500`}
                        style={{ height: `${value}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-3 pt-2 text-center text-xs text-[var(--muted-foreground)] font-medium">
            {MONTHLY_DEMAND_TREND.map((item) => (
              <span key={item.month}>{item.month}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Top Careers Bar Graph + Top Skills Proficiency Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Careers Graph */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-semibold flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-blue-600" />
                <span>Top Careers in {activeSector.name}</span>
              </h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                Ranked by demand index & typical compensation range
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate?.('paths')}
              className="text-xs font-medium text-blue-600 hover:underline flex items-center gap-1"
            >
              Explore Roadmaps <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-5">
            {activeSector.careers.map((career) => (
              <div key={career.title} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm gap-2">
                  <span className="font-semibold">{career.title}</span>
                  <div className="flex items-center gap-2.5 text-xs shrink-0">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-medium">
                      {career.salary}
                    </span>
                    <span className="text-[var(--muted-foreground)]">{career.openings} roles</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <ProgressBar percent={career.demand} colorClass={gradientBarClass} />
                  </div>
                  <span className="text-xs font-bold w-10 text-right">{career.demand}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Skills Demand Graph */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6">
          <div className="mb-5">
            <h2 className="font-semibold flex items-center gap-2">
              <Cpu className="w-5 h-5 text-purple-600" />
              <span>Top Skills Required ({activeSector.name})</span>
            </h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Core competencies prioritized across {activeSector.name} postings
            </p>
          </div>

          <div className="space-y-5">
            {activeSector.skills.map((skill, idx) => (
              <div key={skill.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    {skill.name}
                  </span>
                  <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                    {skill.score}% relevance
                  </span>
                </div>
                <ProgressBar percent={skill.score} colorClass={gradientBarClass} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Top Hiring Companies / Institutions Horizontal Bar Comparison */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="font-semibold flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-600" />
              <span>Top Hiring Companies & Institutions</span>
            </h2>
            <p className="text-xs text-[var(--muted-foreground)]">
              Active openings and hiring momentum across leading organizations
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
            <Award className="w-4 h-4 text-amber-500" />
            <span>2026 Sector Benchmarks</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeSector.companies.map((company) => {
            const widthPercent = Math.round((company.roles / maxOpenings) * 100);
            return (
              <div
                key={company.name}
                className="p-4 rounded-xl border border-[var(--border)] hover:border-blue-400 transition-colors space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm md:text-base">{company.name}</h3>
                    <span className="text-xs text-[var(--muted-foreground)]">
                      {activeSector.name} • ★ {company.rating}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold">{company.roles} Openings</div>
                    <div className="text-xs font-medium text-emerald-600">
                      {company.hiringTrend} growth
                    </div>
                  </div>
                </div>

                <ProgressBar
                  percent={widthPercent}
                  colorClass={gradientBarClass}
                  heightClass="h-2.5"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}