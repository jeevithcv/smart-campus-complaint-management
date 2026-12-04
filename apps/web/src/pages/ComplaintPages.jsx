import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, ChevronRight, Clock3, FileImage, Filter, MapPin, MessageSquare, Paperclip, Plus, RefreshCw, Search, Send, ShieldCheck, Star, UploadCloud, UserRound, X } from 'lucide-react';
import { api, json } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ComplaintIcon, EmptyState } from './DashboardPage.jsx';
import { StatusBadge, statusList } from './shared.jsx';

export function ComplaintsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: 'All statuses', category: 'All categories' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setReload((value) => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);
  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.search.trim()) params.set('search', filters.search.trim());
    if (filters.status !== 'All statuses') params.set('status', filters.status);
    if (filters.category !== 'All categories') params.set('category', filters.category);
    return params.toString();
  }, [filters]);
  useEffect(() => {
    setLoading(true);
    setError('');
    api(`/complaints${query ? `?${query}` : ''}`).then((r) => setItems(r.complaints)).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [query, reload]);
  useEffect(() => {
    api('/categories').then((r) => setCategories(r.categories.map((category) => category.name))).catch((err) => setError(err.message));
  }, []);
  const title = user.role === 'student' ? 'My complaints' : user.role === 'faculty' ? 'Assigned to me' : 'All complaints';
  return <div>
    <div className="page-heading heading-with-action"><div><div className="eyebrow"><span className="eyebrow-dot" /> CAMPUS REQUESTS</div><h1>{title}</h1><p>{user.role === 'student' ? 'Every update, all in one place.' : 'Keep campus issues moving in the right direction.'}</p></div>{user.role === 'student' && <Link className="button button-primary" to="/complaints/new"><Plus size={16} /> New complaint</Link>}</div>
    <div className="filter-toolbar"><div className="search-field"><Search size={16} /><input placeholder="Search by title or complaint ID" value={filters.search} onChange={(e) => setFilters({...filters,search:e.target.value})} /></div><div className="filter-control"><Filter size={15} /><select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilters({...filters,status:e.target.value})}><option>All statuses</option>{statusList.map((status) => <option key={status}>{status}</option>)}</select><ChevronDown size={14} /></div><div className="filter-control category-filter"><select aria-label="Filter by category" value={filters.category} onChange={(e) => setFilters({...filters,category:e.target.value})}><option>All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><ChevronDown size={14} /></div><span className="results-count">{items.length} {items.length === 1 ? 'request' : 'requests'}</span></div>
    {error && <div className="alert-error page-alert">{error}</div>}
    {loading ? <div className="loading-panel"><span className="loader" /> Loading requests…</div> : items.length ? <div className="panel complaint-table-wrap"><table className="complaint-table"><thead><tr><th>REQUEST</th><th>CATEGORY</th><th>LOCATION</th>{user.role !== 'student' && <th>REPORTED BY</th>}<th>UPDATED</th><th>STATUS</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item._id} onClick={() => navigate(`/complaints/${item._id}`)}><td><div className="table-title"><div className="recent-icon"><ComplaintIcon category={item.category} /></div><div><strong>{item.title}</strong><span>{item.complaintId}</span></div></div></td><td>{item.category}</td><td><span className="table-location"><MapPin size={13} />{item.location}</span></td>{user.role !== 'student' && <td>{item.reporter?.name || '—'}</td>}<td>{formatDate(item.updatedAt)}</td><td><StatusBadge status={item.status} /></td><td><ChevronRight size={16} className="row-arrow" /></td></tr>)}</tbody></table></div> : <div className="panel"><EmptyState title="Nothing here yet." text={filters.search || filters.status !== 'All statuses' ? 'Try adjusting your filters.' : 'When there’s a request, it’ll show up here.'} action={user.role === 'student' && <Link className="subtle-link" to="/complaints/new">Report an issue <ArrowRight size={14} /></Link>} /></div>}
  </div>;
}

export function NewComplaintPage() {
  const [fields, setFields] = useState({ title: '', description: '', category: '', priority: 'Medium', location: '' });
  const [categories, setCategories] = useState([]);
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    api('/categories').then((r) => setCategories(r.categories)).catch((err) => setError(err.message));
  }, []);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const body = new FormData();
      Object.entries(fields).forEach(([key, value]) => body.append(key, value));
      if (image) body.append('image', image);
      const result = await api('/complaints', { method: 'POST', body });
      navigate(`/complaints/${result.complaint._id}`);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <div className="form-page">
    <Link to="/complaints" className="back-link"><ArrowLeft size={15} /> Back to my complaints</Link>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR VOICE MATTERS</div><h1>Tell us what needs care.</h1><p>Share a few details and we’ll make sure it reaches the right team.</p></div></div>
    <form className="panel complaint-form" onSubmit={submit}>
      {error && <div className="alert-error">{error}</div>}
      <div className="form-section-title"><span>01</span><div><strong>The essentials</strong><small>What’s going on?</small></div></div>
      <label className="field-label">Give it a short title<input className="plain-input" placeholder="e.g. Lights flickering in the east lecture hall" value={fields.title} onChange={(e) => setFields({...fields,title:e.target.value})} required minLength="4" maxLength="120" /></label>
      <label className="field-label">Tell us a little more<textarea className="plain-input textarea" placeholder="A few details help us understand what’s needed…" value={fields.description} onChange={(e) => setFields({...fields,description:e.target.value})} required minLength="10" maxLength="4000" rows="5" /></label>
      <div className="field-row"><label className="field-label">Category<select className="plain-input" value={fields.category} onChange={(e) => setFields({...fields,category:e.target.value})} required><option value="">Choose a category</option>{categories.map((category) => <option key={category._id} value={category.name}>{category.name}</option>)}</select></label><label className="field-label">Priority<select className="plain-input" value={fields.priority} onChange={(e) => setFields({...fields,priority:e.target.value})}><option>Low</option><option>Medium</option><option>High</option><option>Urgent</option></select></label></div>
      <label className="field-label">Where should we look?<div className="input-wrap location-input"><MapPin size={16} /><input placeholder="Building, room, or campus area" value={fields.location} onChange={(e) => setFields({...fields,location:e.target.value})} required maxLength="160" /></div></label>
      <div className="form-section-title form-section-spaced"><span>02</span><div><strong>A picture can help</strong><small>Optional · JPG, PNG, or WebP up to 5 MB</small></div></div>
      <label className={`upload-zone ${image ? 'upload-has-file' : ''}`}><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImage(e.target.files?.[0] || null)} /><span className="upload-icon">{image ? <FileImage size={20} /> : <UploadCloud size={21} />}</span><strong>{image ? image.name : 'Drop a photo here, or browse'}</strong><small>{image ? `${(image.size/1024/1024).toFixed(2)} MB · Click to change` : 'A clear photo helps the campus team get a head start.'}</small></label>
      <div className="form-actions"><Link className="button button-quiet" to="/complaints">Cancel</Link><button className="button button-primary" disabled={busy}>{busy ? 'Sending…' : 'Send to campus team'} <ArrowRight size={16} /></button></div>
    </form>
  </div>;
}

export function ComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setRefresh((value) => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    setError('');
    api(`/complaints/${id}`)
      .then((r) => {
        if (active) {
          setComplaint(r.complaint);
          setHistory(r.history);
        }
      })
      .catch((e) => { if (active) setError(e.message); });
    if (user.role === 'admin') {
      api('/users?role=faculty')
        .then((r) => { if (active) setFaculty(r.users); })
        .catch((e) => { if (active) setError(`Couldn’t load faculty: ${e.message}`); });
    }
    return () => { active = false; };
  }, [id, refresh, user.role]);
  async function run(action, payload) {
    setBusy(true); setError('');
    try {
      const result = await api(`/complaints/${id}/${action}`, json('POST', payload));
      if (result.complaint) setComplaint(result.complaint);
      setRefresh((n) => n + 1);
      setNote('');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  if (error && !complaint) return <div><Link to="/complaints" className="back-link"><ArrowLeft size={15} /> Back to complaints</Link><div className="alert-error page-alert">{error}</div></div>;
  if (!complaint) return <div className="loading-panel"><span className="loader" /> Loading request…</div>;
  const isStudent = user.role === 'student';
  const isAssignedFaculty = user.role === 'faculty';
  const isAdmin = user.role === 'admin';
  const steps = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved'];
  const currentStep = steps.indexOf(complaint.status);
  return <div className="detail-page">
    <Link to="/complaints" className="back-link"><ArrowLeft size={15} /> Back to complaints</Link>
    {error && <div className="alert-error page-alert">{error}</div>}
    <div className="detail-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> {complaint.complaintId}</div><h1>{complaint.title}</h1><div className="detail-subline"><span>{complaint.category}</span><i /><span><MapPin size={13} />{complaint.location}</span><i /><span><CalendarDays size={13} />Submitted {formatDate(complaint.createdAt)}</span></div></div><StatusBadge status={complaint.status} /></div>
    <div className="detail-grid">
      <div className="detail-main">
        <section className="panel detail-section"><div className="section-title-row"><h2>Request progress</h2><span className="detail-updated"><Clock3 size={13} /> Updated {formatDate(complaint.updatedAt)}</span></div>
          {complaint.status === 'Rejected' ? <div className="rejected-note"><span className="timeline-node rejected"><X size={14} /></span><div><strong>Request closed</strong><p>{complaint.rejectionReason || 'The campus team was unable to take this request forward.'}</p></div></div> : <div className="timeline">{steps.map((step, index) => { const complete = currentStep >= index; const active = currentStep === index; const log = history.find((entry) => entry.status === step); return <div className={`timeline-step ${complete ? 'complete' : ''} ${active ? 'current' : ''}`} key={step}><span className="timeline-node">{complete ? <Check size={12} /> : index + 1}</span><div><strong>{step}</strong><small>{log ? `${formatDate(log.createdAt)}${log.actor?.name ? ` · ${log.actor.name}` : ''}` : active ? 'In progress' : 'Up next'}</small></div></div>; })}</div>}
        </section>
        <section className="panel detail-section"><div className="section-title-row"><h2>About this request</h2><span className={`priority-chip priority-${complaint.priority?.toLowerCase()}`}>{complaint.priority} priority</span></div><p className="detail-description">{complaint.description}</p>{complaint.imageUrl && <a className="evidence-link" href={complaint.imageUrl} target="_blank" rel="noreferrer"><img src={complaint.imageUrl} alt="Complaint evidence" /><span><FileImage size={14} /> View attached photo</span></a>}</section>
        <section className="panel detail-section updates-section" id="updates-and-notes"><div className="section-title-row"><div><h2>Updates & notes</h2><p>Keep the conversation moving.</p></div></div>
          <div className="update-feed">{history.length ? history.slice().reverse().map((entry) => <div className="update-entry" key={entry._id}><span className="update-avatar">{entry.actor?.name?.slice(0,1) || 'S'}</span><div><div className="update-meta"><strong>{entry.actor?.name || 'Campus team'}</strong><span>{entry.actor?.role || 'system'} · {formatDate(entry.createdAt)}</span></div><p>{entry.note || `Status updated to ${entry.status}.`}</p></div></div>) : <p className="empty-inline">No updates yet. You’ll see every step here.</p>}</div>
          <form className="note-form" onSubmit={(e) => { e.preventDefault(); if (note.trim()) run('comments', { comment: note.trim() }); }}><input placeholder={isStudent ? 'Add a message for the campus team…' : 'Add an update for the student…'} value={note} onChange={(e) => setNote(e.target.value)} maxLength="1000" /><button className="button button-primary button-small" disabled={busy || !note.trim()}><Send size={14} /> Send update</button></form>
        </section>
      </div>
      <aside className="detail-side">
        <section className="panel side-card"><h3>Request details</h3><DetailLine icon={UserRound} label="Reported by" value={complaint.reporter?.name || 'You'} /><DetailLine icon={ShieldCheck} label="Department" value={complaint.department?.name || 'Awaiting assignment'} /><DetailLine icon={UserRound} label="Assigned to" value={complaint.assignedTo?.name || 'Not assigned yet'} /><DetailLine icon={MapPin} label="Location" value={complaint.location} /><DetailLine icon={Clock3} label="Priority" value={complaint.priority} /></section>
        {isAdmin && <AdminActions complaint={complaint} faculty={faculty} onRun={run} busy={busy} />}
        {isAssignedFaculty && complaint.status !== 'Resolved' && complaint.status !== 'Rejected' && <section className="panel side-card action-card"><h3>Move this forward</h3><p>Share an update with the student and keep the request moving.</p><button className="button button-primary full-button" disabled={busy} onClick={() => run('update', { status: complaint.status === 'Assigned' || complaint.status === 'Submitted' ? 'In Progress' : 'Resolved', note: note || (complaint.status === 'In Progress' ? 'Work has been completed.' : 'Our team is working on this request.') })}>{complaint.status === 'In Progress' ? 'Mark as resolved' : 'Start working on it'} <ArrowRight size={15} /></button></section>}
        {isStudent && complaint.status === 'Resolved' && <section className="panel side-card feedback-card">{!complaint.feedback ? <><div className="feedback-icon"><Star size={17} /></div><h3>How did we do?</h3><p>Your feedback helps us take better care of campus.</p><div className="rating-stars" role="group" aria-label="Rating">{[1,2,3,4,5].map((n) => <button type="button" aria-label={`${n} stars`} className={n <= rating ? 'selected' : ''} key={n} onClick={() => setRating(n)}><Star size={20} fill="currentColor" /></button>)}</div><textarea className="plain-input" placeholder="Anything you’d like us to know? (optional)" value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} rows="3" maxLength="1000" /><button className="button button-primary full-button" disabled={busy} onClick={() => run('feedback', { rating, comment: feedbackText })}>Send feedback <ArrowRight size={14} /></button></> : <><h3>Thanks for your feedback</h3><p>Your {complaint.feedback.rating}-star rating helps us improve campus care.</p></>}<button className="button button-secondary full-button reopen-button" disabled={busy} onClick={() => run('reopen', {})}>Still needs attention? Reopen request <RefreshCw size={13} /></button></section>}
        {isStudent && complaint.status === 'Resolved' && complaint.feedback && <section className="panel side-card"><h3>Thanks for your feedback</h3><p>Your {complaint.feedback.rating}-star rating helps us improve campus care.</p></section>}
        <div className="side-help"><MessageSquare size={15} /><span>Need help with this request?</span><a href="#updates-and-notes">Message the campus team</a></div>
      </aside>
    </div>
  </div>;
}

function AdminActions({ complaint, faculty, onRun, busy }) {
  const [assignee, setAssignee] = useState(complaint.assignedTo?._id || '');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState(complaint.priority);
  const [status, setStatus] = useState(complaint.status);
  useEffect(() => {
    setAssignee(complaint.assignedTo?._id || '');
    setPriority(complaint.priority);
    setStatus(complaint.status);
  }, [complaint]);
  return <section className="panel side-card action-card"><h3>Manage request</h3><p>Keep the right team in the loop.</p>
    <label className="field-label mini-label">Priority<select className="plain-input" value={priority} onChange={(e) => setPriority(e.target.value)}>{['Low','Medium','High','Urgent'].map((value) => <option key={value}>{value}</option>)}</select></label><button className="button button-secondary full-button" disabled={busy || priority === complaint.priority} onClick={() => onRun('update', { priority })}>Save priority <Check size={14} /></button>
    <label className="field-label mini-label">Request status<select className="plain-input" value={status} onChange={(e) => setStatus(e.target.value)}>{statusList.filter((item) => item !== 'Rejected').map((value) => <option key={value}>{value}</option>)}</select></label><button className="button button-secondary full-button" disabled={busy || status === complaint.status} onClick={() => onRun('update', { status, note: `Status updated to ${status}.` })}>Update status <Check size={14} /></button>
    <label className="field-label mini-label">Assign to faculty<select className="plain-input" value={assignee} onChange={(e) => setAssignee(e.target.value)}><option value="">Unassigned</option>{faculty.map((person) => <option value={person._id} key={person._id}>{person.name}{person.department?.name ? ` · ${person.department.name}` : ''}</option>)}</select></label><button className="button button-secondary full-button" disabled={busy} onClick={() => onRun('assign', { assignedTo: assignee || null })}>Save assignment <Check size={14} /></button><label className="field-label mini-label reason-label">Rejection reason<input className="plain-input" placeholder="Reason shown to the student" value={reason} onChange={(e) => setReason(e.target.value)} maxLength="300" /></label><button className="button button-danger full-button" disabled={busy || !reason.trim() || complaint.status === 'Rejected'} onClick={() => onRun('update', { status: 'Rejected', note: reason.trim(), rejectionReason: reason.trim() })}>Reject request <X size={14} /></button></section>;
}

function DetailLine({ icon: Icon, label, value }) { return <div className="detail-line"><span className="detail-line-icon"><Icon size={15} /></span><div><small>{label}</small><strong>{value}</strong></div></div>; }

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
