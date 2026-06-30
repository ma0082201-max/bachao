import { useEffect, useState } from 'react';
import { adminApi, reportApi } from '../services/api.js';

const TABS = ['Reports', 'Organizations', 'Volunteers', 'Requests'];

export default function AdminDashboard() {
  const [tab, setTab] = useState('Reports');
  const [reports, setReports] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    try {
      const [r, o, u, q] = await Promise.all([
        reportApi.list(),
        adminApi.orgs(),
        adminApi.users({ role: 'volunteer' }),
        adminApi.requests(),
      ]);
      setReports(r.data);
      setOrgs(o.data);
      setUsers(u.data);
      setRequests(q.data);
    } catch (err) {
      setMsg(err.message);
    }
  };
  useEffect(() => {
    load();
  }, []);

  const act = async (fn, ok) => {
    try {
      await fn();
      setMsg(ok);
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const pendingReports = reports.filter((r) => r.status === 'pending').length;
  const pendingOrgs = orgs.filter((o) => !o.isVerified).length;

  return (
    <div className="container">
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="page-sub">Verify organizations & volunteers, and act on flagged content.</p>
      {msg && <div className="alert alert-info" onClick={() => setMsg('')}>{msg}</div>}

      <div className="row" style={{ marginBottom: 14 }}>
        {TABS.map((tb) => (
          <button
            key={tb}
            className={`btn btn-sm ${tab === tb ? '' : 'btn-ghost'}`}
            onClick={() => setTab(tb)}
          >
            {tb}
            {tb === 'Reports' && pendingReports > 0 && <span className="notif-dot">{pendingReports}</span>}
            {tb === 'Organizations' && pendingOrgs > 0 && <span className="notif-dot">{pendingOrgs}</span>}
          </button>
        ))}
      </div>

      {tab === 'Reports' && (
        <div className="card" style={{ padding: 0 }}>
          <table className="table">
            <thead><tr><th>Target</th><th>Reason</th><th>By</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r._id}>
                  <td>{r.targetType}</td>
                  <td>{r.reason}</td>
                  <td>{r.reportedBy?.name}</td>
                  <td><span className={`badge ${r.status === 'pending' ? 'badge-claimed' : 'badge-closed'}`}>{r.status}</span></td>
                  <td>
                    {r.status === 'pending' && (
                      <div className="row" style={{ gap: 4 }}>
                        <button className="btn btn-sm btn-ghost" onClick={() => act(() => reportApi.resolve(r._id, 'dismiss'), 'Report dismissed.')}>Dismiss</button>
                        <button className="btn btn-sm btn-danger" onClick={() => act(() => reportApi.resolve(r._id, 'remove'), 'Target removed.')}>Remove target</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {!reports.length && <tr><td colSpan={5} className="muted center">No reports.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Organizations' && (
        <div className="card" style={{ padding: 0 }}>
          <table className="table">
            <thead><tr><th>Name</th><th>Owner</th><th>Areas</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {orgs.map((o) => (
                <tr key={o._id}>
                  <td>{o.name}</td>
                  <td>{o.owner?.name}</td>
                  <td>{o.areasServed?.join(', ')}</td>
                  <td>{o.isVerified ? <span className="badge badge-verified">Verified</span> : <span className="badge badge-closed">Pending</span>}</td>
                  <td>
                    {o.isVerified
                      ? <button className="btn btn-sm btn-ghost" onClick={() => act(() => adminApi.verifyOrg(o._id, false), 'Verification revoked.')}>Revoke</button>
                      : <button className="btn btn-sm btn-success" onClick={() => act(() => adminApi.verifyOrg(o._id, true), 'Organization verified.')}>Verify</button>}
                  </td>
                </tr>
              ))}
              {!orgs.length && <tr><td colSpan={5} className="muted center">No organizations.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Volunteers' && (
        <div className="card" style={{ padding: 0 }}>
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Rating</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.ratingCount ? `★ ${u.ratingAvg} (${u.ratingCount})` : '—'}</td>
                  <td>{u.isVerified ? <span className="badge badge-verified">Verified</span> : <span className="badge badge-closed">Unverified</span>}</td>
                  <td>
                    {u.isVerified
                      ? <button className="btn btn-sm btn-ghost" onClick={() => act(() => adminApi.verifyUser(u._id, false), 'Revoked.')}>Revoke</button>
                      : <button className="btn btn-sm btn-success" onClick={() => act(() => adminApi.verifyUser(u._id, true), 'Volunteer verified.')}>Verify</button>}
                  </td>
                </tr>
              ))}
              {!users.length && <tr><td colSpan={5} className="muted center">No volunteers.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Requests' && (
        <div className="card" style={{ padding: 0 }}>
          <table className="table">
            <thead><tr><th>Need</th><th>District</th><th>By</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r._id}>
                  <td style={{ textTransform: 'capitalize' }}>{r.needType} {r.urgency === 'sos' && <span className="badge badge-sos">SOS</span>}</td>
                  <td>{r.location?.district}</td>
                  <td>{r.createdBy?.name}</td>
                  <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => act(() => adminApi.removeRequest(r._id), 'Request removed.')}>Remove</button></td>
                </tr>
              ))}
              {!requests.length && <tr><td colSpan={5} className="muted center">No requests.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
