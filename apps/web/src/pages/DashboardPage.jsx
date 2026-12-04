import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownRight, ArrowRight, ArrowUpRight, CheckCircle2, Clock3, Download, FilePlus2, Inbox, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from './shared.jsx';

const palette = ['#0f8b82', '#4b9fc2', '#e3a34f', '#dc7180', '#7185d9', '#8e75bd', '#65a883', '#d6855d', '#4daeb5', '#bc829a'];

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setRefresh((value) => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    setError('');
    api('/analytics/dashboard').then(setData).catch((err) => setError(err.message));
  }, [refresh]);

  const isStudent = user.role === 'student';
  const isFaculty = user.role === 'faculty';
  const heading = isStudent ? `Good to see you, ${user.name.split(' ')[0]}.` : isFaculty ? 'Your work, at a glance.' : 'Campus, in good hands.';
  const subtitle = isStudent ? 'Here’s what’s happening with your campus requests.' : isFaculty ? 'A clear view of the requests on your plate.' : 'A thoughtful overview of campus operations.';

  return <div className="dashboard-page">
    <div className="page-heading heading-with-action"><div><div className="eyebrow"><span className="eyebrow-dot" /> {isStudent ? 'YOUR CAMPUS' : isFaculty ? 'FACULTY WORKSPACE' : 'CAMPUS OVERVIEW'}</div><h1>{heading}</h1><p>{subtitle}</p></div><div className="heading-actions"><button className="icon-btn refresh-btn" onClick={() => setRefresh(refresh + 1)} title="Refresh dashboard"><RefreshCw size={17} /></button>{user.role === 'admin' && data && <button className="button button-secondary" onClick={() => downloadReport(data)}><Download size={15} /> Export report</button>}{isStudent && <Link className="button button-primary" to="/complaints/new"><FilePlus2 size={16} /> Report an issue</Link>}</div></div>
    {error && <div className="alert-error page-alert">{error}</div>}
    {!data && !error ? <div className="loading-panel"><span className="loader" /> Gathering your campus updates…</div> : data && <>
      <div className="metric-grid">
        <MetricCard label={isStudent ? 'My requests' : 'Total requests'} value={data.summary.total} icon={Inbox} tone="violet" hint={isStudent ? 'Your campus reports' : 'Across the campus'} />
        <MetricCard label="Awaiting action" value={data.summary.pending} icon={Clock3} tone="amber" hint="Submitted or under review" />
        <MetricCard label="In progress" value={data.summary.inProgress} icon={RefreshCw} tone="blue" hint="Being taken care of" />
        <MetricCard label="Resolved" value={data.summary.resolved} icon={CheckCircle2} tone="green" hint={data.summary.avgResolutionHours ? `Avg. ${data.summary.avgResolutionHours} hrs to resolve` : 'Campus made a little better'} />
        <MetricCard label="Rejected" value={data.summary.rejected} icon={ShieldAlert} tone="rose" hint="Closed with a reason" />
      </div>
      <div className="dashboard-grid">
        <section className="panel trend-panel">
          <div className="panel-head"><div><h2>Requests over time</h2><p>A six-month look at campus care</p></div><span className="period-chip">LAST 6 MONTHS <ChevronTiny /></span></div>
          <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data.monthly} margin={{ left: -18, right: 4, top: 8, bottom: 0 }}><defs><linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0f8b82" stopOpacity={0.28} /><stop offset="100%" stopColor="#0f8b82" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#e6efec" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#9299a7', fontSize: 11 }} dy={9} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#9299a7', fontSize: 11 }} /><Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #eaecf0', fontSize: 12, boxShadow: '0 8px 24px #17203312' }} /><Area type="monotone" dataKey="count" name="Requests" stroke="#0f8b82" strokeWidth={2.5} fill="url(#trendFill)" /></AreaChart></ResponsiveContainer></div>
        </section>
        <section className="panel category-panel">
          <div className="panel-head"><div><h2>Where it matters</h2><p>Requests by category</p></div><span className="panel-menu">···</span></div>
          <div className="category-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.categories} dataKey="count" nameKey="name" innerRadius={58} outerRadius={78} paddingAngle={3} stroke="none">{data.categories.map((entry, index) => <Cell key={entry.name} fill={palette[index % palette.length]} />)}</Pie><Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #eaecf0', fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="donut-label"><strong>{data.summary.total}</strong><span>requests</span></div></div>
          <div className="category-legend">{data.categories.length ? data.categories.slice(0, 4).map((item, index) => <div key={item.name}><span style={{ backgroundColor: palette[index % palette.length] }} />{item.name}<strong>{item.count}</strong></div>) : <div className="chart-empty">New requests will appear by category.</div>}</div>
          <div className="priority-breakdown"><div className="priority-breakdown-title">Priority distribution</div>{data.priorities.map((item) => <div className="priority-row" key={item.name}><span>{item.name}</span><div><i className={`priority-fill priority-fill-${item.name.toLowerCase()}`} style={{ width: `${data.summary.total ? (item.count / data.summary.total) * 100 : 0}%` }} /></div><strong>{item.count}</strong></div>)}</div>
        </section>
      </div>
      <section className="panel recent-panel">
        <div className="panel-head"><div><h2>{isStudent ? 'Your recent requests' : isFaculty ? 'Recently assigned to you' : 'Recent campus requests'}</h2><p>Stay close to what’s happening</p></div><Link className="subtle-link" to="/complaints">View all <ArrowRight size={14} /></Link></div>
        {data.recentComplaints.length ? <div className="recent-list">{data.recentComplaints.map((item) => <Link className="recent-row" key={item._id} to={`/complaints/${item._id}`}><div className="recent-icon"><ComplaintIcon category={item.category} /></div><div className="recent-copy"><strong>{item.title}</strong><span>{item.complaintId} <i /> {item.category}</span></div><div className="recent-location">{item.location}</div><StatusBadge status={item.status} /><ArrowUpRight size={15} className="row-arrow" /></Link>)}</div> : <EmptyState title="A clean slate." text="There are no requests to show just yet." />}
      </section>
      {user.role === 'admin' && <section className="panel department-panel"><div className="panel-head"><div><h2>Department pulse</h2><p>Open requests by team</p></div><span className="subtle-caption">MOST ACTIVE</span></div><div className="department-list">{data.departments.map((dept, index) => <div className="department-row" key={dept.name}><span className={`department-avatar dept-${index % 4}`}>{dept.name.charAt(0)}</span><span className="department-name">{dept.name}</span><span className="dept-bar"><i style={{ width: `${Math.min(100, data.departments[0]?.count ? (dept.count / data.departments[0].count) * 100 : 0)}%` }} /></span><strong>{dept.count}</strong><small>open</small></div>)}</div></section>}
    </>}
    <div className="dashboard-note"><Sparkles size={15} /><span>Every small fix adds up to a better campus. Thanks for being part of it.</span><ArrowDownRight size={15} /></div>
  </div>;
}

function MetricCard({ label, value, icon: Icon, tone, hint }) {
  return <section className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={18} strokeWidth={1.9} /></div><span className="metric-label">{label}</span><div className="metric-value">{value ?? '—'}</div><div className="metric-hint"><span className={`metric-dot ${tone}`} />{hint}</div><ArrowUpRight className="metric-corner" size={15} /></section>;
}

export function ComplaintIcon({ category }) {
  const short = category?.split(' ').map((word) => word[0]).slice(0, 2).join('') || 'SC';
  return <span className="category-initials">{short}</span>;
}

export function EmptyState({ title, text, action }) {
  return <div className="empty-state"><div className="empty-mark"><ShieldAlert size={20} /></div><strong>{title}</strong><p>{text}</p>{action}</div>;
}

function ChevronTiny() { return <span className="tiny-chevron">⌄</span>; }

function downloadReport(data) {
  const rows = [
    ['Smart Campus monthly report', ''],
    ['Generated', new Date().toLocaleDateString()],
    [],
    ['Metric', 'Count'],
    ['Total requests', data.summary.total],
    ['Awaiting action', data.summary.pending],
    ['In progress', data.summary.inProgress],
    ['Resolved', data.summary.resolved],
    ['Rejected', data.summary.rejected],
    ['Average resolution (hours)', data.summary.avgResolutionHours ?? 'N/A'],
    [],
    ['Monthly trend', 'Requests'],
    ...data.monthly.map((item) => [item.month, item.count]),
    [],
    ['Category', 'Requests'],
    ...data.categories.map((item) => [item.name, item.count]),
    [],
    ['Department', 'Open requests'],
    ...data.departments.map((item) => [item.name, item.count]),
  ];
  const csv = rows.map((row) => row.map((cell) => {
    const value = String(cell ?? '');
    const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  }).join(',')).join('\r\n');
  const link = document.createElement('a');
  const downloadUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.href = downloadUrl;
  link.download = `smart-campus-report-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}
