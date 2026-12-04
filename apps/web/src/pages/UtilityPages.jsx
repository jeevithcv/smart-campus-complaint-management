import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Building2, Check, ChevronRight, Clock3, Mail, Plus, Save, Shield, UserPlus, UserRound, Users, X } from 'lucide-react';
import { api, json } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { EmptyState } from './DashboardPage.jsx';
import { formatDate } from './ComplaintPages.jsx';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setReload((value) => value + 1), 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => { api('/notifications').then((r) => setNotifications(r.notifications)).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, [reload]);
  async function markAll() {
    try { await api('/notifications/read-all', json('POST', {})); setReload((n) => n + 1); } catch (e) { setError(e.message); }
  }
  return <div><div className="page-heading heading-with-action"><div><div className="eyebrow"><span className="eyebrow-dot" /> KEEPING YOU IN THE LOOP</div><h1>Notifications</h1><p>Every update, right where you need it.</p></div><button className="button button-secondary" onClick={markAll} disabled={!notifications.some((item) => !item.read)}><Check size={15} /> Mark all as read</button></div>
    {error && <div className="alert-error page-alert">{error}</div>}
    {loading ? <div className="loading-panel"><span className="loader" /> Gathering your updates…</div> : notifications.length ? <div className="notification-list">{notifications.map((item) => <Link to={`/complaints/${item.complaint?._id}`} className={`notification-item ${item.read ? '' : 'unread'}`} key={item._id}><span className="notification-symbol"><Bell size={17} /></span><span className="notification-copy"><strong>{item.title}</strong><span>{item.message}</span><small><Clock3 size={12} />{formatDate(item.createdAt)}</small></span>{!item.read && <i className="unread-dot" />}<ChevronRight size={16} className="row-arrow" /></Link>)}</div> : <div className="panel"><EmptyState title="All caught up." text="When there’s news, we’ll let you know right here." /></div>}
  </div>;
}

export function UsersPage() {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [facultyMessage, setFacultyMessage] = useState('');
  const [facultyForm, setFacultyForm] = useState({ name: '', email: '', password: '', department: '' });
  const [reload, setReload] = useState(0);
  useEffect(() => { api(`/users${filter === 'all' ? '' : `?role=${filter}`}`).then((r) => setUsers(r.users)).catch((e) => setError(e.message)); }, [filter, reload]);
  useEffect(() => { api('/departments').then((r) => setDepartments(r.departments.filter((department) => department.active))).catch((e) => setError(e.message)); }, []);
  async function toggleActive(person) {
    try { await api(`/users/${person._id}`, json('PATCH', { active: !person.active })); setReload((n) => n + 1); }
    catch (e) { setError(e.message); }
  }
  async function addFaculty(event) {
    event.preventDefault(); setError(''); setFacultyMessage('');
    try {
      await api('/users/faculty', json('POST', facultyForm));
      setFacultyForm({ name: '', email: '', password: '', department: '' });
      setFacultyMessage('Faculty account created. Share the temporary password securely.');
      setReload((n) => n + 1);
    } catch (e) { setError(e.message); }
  }
  return <div><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> CAMPUS COMMUNITY</div><h1>People</h1><p>Manage campus accounts and keep the community connected.</p></div></div>
    {error && <div className="alert-error page-alert">{error}</div>}
    <section className="panel faculty-create-panel"><div className="panel-head"><div><h2>Add faculty member</h2><p>Create a faculty account and assign a department.</p></div><UserPlus size={18} /></div>
      {facultyMessage && <div className="alert-success">{facultyMessage}</div>}
      <form className="faculty-create-form" onSubmit={addFaculty}>
        <input className="plain-input" aria-label="Faculty name" placeholder="Full name" value={facultyForm.name} onChange={(e) => setFacultyForm({...facultyForm,name:e.target.value})} required minLength="2" maxLength="80" />
        <input className="plain-input" type="email" aria-label="Faculty email" placeholder="Campus email" value={facultyForm.email} onChange={(e) => setFacultyForm({...facultyForm,email:e.target.value})} required />
        <input className="plain-input" type="password" aria-label="Temporary password" placeholder="Temporary password (8+ characters)" value={facultyForm.password} onChange={(e) => setFacultyForm({...facultyForm,password:e.target.value})} required minLength="8" />
        <select className="plain-input" aria-label="Faculty department" value={facultyForm.department} onChange={(e) => setFacultyForm({...facultyForm,department:e.target.value})} required><option value="">Choose department</option>{departments.map((department) => <option value={department._id} key={department._id}>{department.name}</option>)}</select>
        <button className="button button-primary"><Plus size={15} /> Create account</button>
      </form>
    </section>
    <div className="filter-toolbar people-toolbar"><div className="people-tabs">{[['all','Everyone'],['student','Students'],['faculty','Faculty'],['admin','Admins']].map(([value,label]) => <button key={value} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div><span className="results-count">{users.length} people</span></div>
    <div className="panel complaint-table-wrap"><table className="complaint-table user-table"><thead><tr><th>PERSON</th><th>ROLE</th><th>DEPARTMENT</th><th>JOINED</th><th>STATUS</th><th /></tr></thead><tbody>{users.map((person) => <tr key={person._id}><td><div className="table-title"><span className="avatar person-avatar">{person.name.split(' ').map((part) => part[0]).slice(0,2).join('').toUpperCase()}</span><div><strong>{person.name}</strong><span>{person.email}</span></div></div></td><td><span className={`role-chip role-${person.role}`}>{person.role}</span></td><td>{person.department?.name || '—'}</td><td>{formatDate(person.createdAt)}</td><td><span className={`user-state ${person.active ? 'enabled' : 'disabled'}`}><i />{person.active ? 'Active' : 'Disabled'}</span></td><td><button className={`text-action ${person.active ? 'disable-action' : ''}`} onClick={() => toggleActive(person)}>{person.active ? 'Disable' : 'Enable'}</button></td></tr>)}</tbody></table>{!users.length && <EmptyState title="No people to show." text="There are no accounts in this view yet." />}</div>
    <div className="info-note"><Shield size={15} /> Students register from the public page. Administrators can provision faculty accounts here; administrator access remains seed-managed.</div>
  </div>;
}

export function CampusSettingsPage() {
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [departmentForm, setDepartmentForm] = useState({ name: '', code: '' });
  const [categoryForm, setCategoryForm] = useState({ name: '', department: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    Promise.all([
      api('/categories?includeInactive=true'),
      api('/departments'),
    ]).then(([categoryResult, departmentResult]) => {
      setCategories(categoryResult.categories);
      setDepartments(departmentResult.departments);
    }).catch((e) => setError(e.message));
  }, [reload]);

  async function createDepartment(event) {
    event.preventDefault(); setError(''); setMessage('');
    try {
      await api('/departments', json('POST', departmentForm));
      setDepartmentForm({ name: '', code: '' });
      setMessage('Department created.');
      setReload((value) => value + 1);
    } catch (e) { setError(e.message); }
  }

  async function createCategory(event) {
    event.preventDefault(); setError(''); setMessage('');
    try {
      await api('/categories', json('POST', categoryForm));
      setCategoryForm({ name: '', department: '' });
      setMessage('Category created.');
      setReload((value) => value + 1);
    } catch (e) { setError(e.message); }
  }

  async function updateResource(path, payload) {
    setError(''); setMessage('');
    try {
      await api(path, json('PATCH', payload));
      setMessage('Changes saved.');
      setReload((value) => value + 1);
    } catch (e) { setError(e.message); }
  }

  const activeDepartments = departments.filter((department) => department.active);
  return <div>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> CAMPUS CONFIGURATION</div><h1>Campus setup</h1><p>Manage the departments and categories used to route campus requests.</p></div></div>
    {error && <div className="alert-error page-alert">{error}</div>}
    {message && <div className="alert-success page-alert">{message}</div>}
    <div className="settings-grid">
      <section className="panel settings-panel">
        <div className="panel-head"><div><h2>Departments</h2><p>Active departments can receive category assignments.</p></div><Building2 size={18} /></div>
        <form className="settings-create-form" onSubmit={createDepartment}>
          <input className="plain-input" aria-label="Department name" placeholder="Department name" value={departmentForm.name} onChange={(e) => setDepartmentForm({...departmentForm,name:e.target.value})} required minLength="2" maxLength="80" />
          <input className="plain-input" aria-label="Department code" placeholder="Code (e.g. IT)" value={departmentForm.code} onChange={(e) => setDepartmentForm({...departmentForm,code:e.target.value.toUpperCase()})} required maxLength="12" />
          <button className="button button-primary button-small"><Plus size={14} /> Add</button>
        </form>
        <div className="settings-list">{departments.map((department) => <DepartmentSettingsRow key={department._id} department={department} onSave={updateResource} />)}</div>
      </section>
      <section className="panel settings-panel">
        <div className="panel-head"><div><h2>Complaint categories</h2><p>Each active category can route to a department.</p></div><Shield size={18} /></div>
        <form className="settings-create-form category-create-form" onSubmit={createCategory}>
          <input className="plain-input" aria-label="Category name" placeholder="Category name" value={categoryForm.name} onChange={(e) => setCategoryForm({...categoryForm,name:e.target.value})} required minLength="2" maxLength="80" />
          <select className="plain-input" aria-label="Route to department" value={categoryForm.department} onChange={(e) => setCategoryForm({...categoryForm,department:e.target.value})}><option value="">No department yet</option>{activeDepartments.map((department) => <option value={department._id} key={department._id}>{department.name}</option>)}</select>
          <button className="button button-primary button-small"><Plus size={14} /> Add</button>
        </form>
        <div className="settings-list">{categories.map((category) => <CategorySettingsRow key={category._id} category={category} departments={departments} onSave={updateResource} />)}</div>
      </section>
    </div>
    <div className="info-note"><Shield size={15} /> Deactivated categories stop appearing in new complaint forms. Historical complaints keep their original category and department records.</div>
  </div>;
}

function DepartmentSettingsRow({ department, onSave }) {
  const [name, setName] = useState(department.name);
  const [code, setCode] = useState(department.code);
  const [active, setActive] = useState(department.active);
  useEffect(() => { setName(department.name); setCode(department.code); setActive(department.active); }, [department]);
  return <form className="settings-row department-settings-row" onSubmit={(event) => { event.preventDefault(); onSave(`/departments/${department._id}`, { name, code, active }); }}>
    <input className="plain-input" aria-label="Department name" value={name} onChange={(e) => setName(e.target.value)} required minLength="2" maxLength="80" />
    <input className="plain-input code-field" aria-label="Department code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required maxLength="12" />
    <label className="active-toggle"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active</label>
    <button className="button button-secondary button-small"><Save size={13} /> Save</button>
  </form>;
}

function CategorySettingsRow({ category, departments, onSave }) {
  const [name, setName] = useState(category.name);
  const [department, setDepartment] = useState(category.department?._id || '');
  const [active, setActive] = useState(category.active);
  useEffect(() => {
    setName(category.name);
    setDepartment(category.department?._id || '');
    setActive(category.active);
  }, [category]);
  return <form className="settings-row category-settings-row" onSubmit={(event) => { event.preventDefault(); onSave(`/categories/${category._id}`, { name, department, active }); }}>
    <div className="category-settings-fields">
      <input className="plain-input" aria-label="Category name" value={name} onChange={(e) => setName(e.target.value)} required minLength="2" maxLength="80" />
      <select className="plain-input" aria-label={`Department for ${category.name}`} value={department} onChange={(e) => setDepartment(e.target.value)}><option value="">No department</option>{departments.map((item) => <option value={item._id} key={item._id}>{item.name}{item.active ? '' : ' (inactive)'}</option>)}</select>
    </div>
    <label className="active-toggle"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active</label>
    <button className="button button-secondary button-small"><Save size={13} /> Save</button>
  </form>;
}

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const [name, setName] = useState(user.name);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try { await updateProfile(name); setMessage('Your profile was updated.'); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <div><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> YOUR SPACE</div><h1>Profile & settings</h1><p>A little about you and your Smart Campus account.</p></div></div>
    <div className="profile-layout"><section className="panel profile-form-panel"><div className="profile-avatar-large">{user.name.split(' ').map((part) => part[0]).slice(0,2).join('').toUpperCase()}</div><h2>{user.name}</h2><span className={`role-chip role-${user.role}`}>{user.role}</span>
      <form className="profile-form" onSubmit={save}>{error && <div className="alert-error">{error}</div>}{message && <div className="alert-success">{message}</div>}
        <label className="field-label">Display name<input className="plain-input" value={name} onChange={(e) => setName(e.target.value)} required minLength="2" maxLength="80" /></label>
        <label className="field-label">Email address<div className="input-wrap"><Mail size={15} /><input value={user.email} disabled /></div></label>
        <label className="field-label">Campus role<div className="input-wrap"><UserRound size={15} /><input value={user.role} disabled /></div></label>
        {user.department && <label className="field-label">Department<div className="input-wrap"><Users size={15} /><input value={user.department.name} disabled /></div></label>}
        <button className="button button-primary" disabled={busy}><Save size={15} />{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
    </section>
    <section className="profile-side"><div className="panel profile-info-card"><span className="profile-info-icon"><Shield size={17} /></span><h3>Your account is protected</h3><p>Your information is secured and only used to support your campus experience.</p><div className="security-points"><span><Check size={13} /> Password protected</span><span><Check size={13} /> Role-based access</span><span><Check size={13} /> Private by design</span></div></div><div className="panel signout-card"><h3>Need a break?</h3><p>You can safely sign out of your account on this device.</p><button className="button button-danger" onClick={logout}><X size={15} /> Sign out</button></div></section></div>
  </div>;
}
