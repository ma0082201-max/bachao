import { useEffect, useState } from 'react';
import MapView from '../components/MapView.jsx';
import { shelterApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { DISTRICTS, DISTRICT_NAMES } from '../constants.js';

export default function Shelters() {
  const { user } = useAuth();
  const [shelters, setShelters] = useState([]);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [msg, setMsg] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [occEdit, setOccEdit] = useState({}); // id -> value
  const [form, setForm] = useState({
    name: '', district: 'Sylhet', capacity: 100, currentOccupancy: 0, facilities: 'water, food', contact: '',
  });

  const canManage = user && ['org_admin', 'admin'].includes(user.role);

  const load = () =>
    shelterApi
      .list(onlyAvailable ? { available: true } : {})
      .then((res) => setShelters(res.data))
      .catch((e) => setMsg(e.message));

  useEffect(() => {
    load();
  }, [onlyAvailable]); // eslint-disable-line

  const create = async (e) => {
    e.preventDefault();
    try {
      await shelterApi.create({
        name: form.name,
        location: { district: form.district, coords: DISTRICTS[form.district] },
        capacity: Number(form.capacity),
        currentOccupancy: Number(form.currentOccupancy),
        facilities: form.facilities.split(',').map((s) => s.trim()).filter(Boolean),
        contact: form.contact,
      });
      setMsg('Shelter added.');
      setShowForm(false);
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const updateOcc = async (id) => {
    try {
      await shelterApi.setOccupancy(id, Number(occEdit[id]));
      setMsg('Occupancy updated.');
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const points = shelters
    .filter((s) => Array.isArray(s.location?.coords))
    .map((s) => {
      const free = s.capacity - s.currentOccupancy;
      return {
        id: s._id,
        lat: s.location.coords[1],
        lng: s.location.coords[0],
        color: free > 0 ? '#198754' : '#dc3545',
        popup: (
          <div>
            <b>{s.name}</b>
            <br />
            {free > 0 ? `${free} beds free` : 'Full'} ({s.currentOccupancy}/{s.capacity})
          </div>
        ),
      };
    });

  return (
    <div className="container">
      <div className="spread">
        <div>
          <h1 className="page-title">Shelter Directory</h1>
          <p className="page-sub">Find the nearest shelter with free beds.</p>
        </div>
        <div className="row">
          <label className="row" style={{ gap: 6, margin: 0, cursor: 'pointer' }}>
            <input type="checkbox" style={{ width: 'auto' }} checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} />
            <span>Only with free beds</span>
          </label>
          {canManage && <button className="btn" onClick={() => setShowForm((s) => !s)}>{showForm ? 'Close' : '+ Add shelter'}</button>}
        </div>
      </div>
      {msg && <div className="alert alert-info" onClick={() => setMsg('')}>{msg}</div>}

      {showForm && canManage && (
        <form className="card" onSubmit={create} style={{ marginBottom: 14 }}>
          <div className="row">
            <div style={{ flex: 2 }}>
              <label>Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div style={{ flex: 1 }}>
              <label>District</label>
              <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                {DISTRICT_NAMES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="row">
            <div style={{ flex: 1 }}><label>Capacity</label><input type="number" min={0} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></div>
            <div style={{ flex: 1 }}><label>Current occupancy</label><input type="number" min={0} value={form.currentOccupancy} onChange={(e) => setForm({ ...form, currentOccupancy: e.target.value })} /></div>
            <div style={{ flex: 1 }}><label>Contact</label><input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></div>
          </div>
          <label>Facilities (comma separated)</label>
          <input value={form.facilities} onChange={(e) => setForm({ ...form, facilities: e.target.value })} />
          <button className="btn" style={{ marginTop: 12 }}>Add shelter</button>
        </form>
      )}

      <MapView points={points} className="map-wrap map-sm" />

      <div className="grid grid-2" style={{ marginTop: 16 }}>
        {shelters.map((s) => {
          const free = s.capacity - s.currentOccupancy;
          const isManager = user && (String(s.managedBy?._id || s.managedBy) === String(user._id) || user.role === 'admin');
          return (
            <div className="card" key={s._id}>
              <div className="spread">
                <b>{s.name}</b>
                <span className={`badge ${free > 0 ? 'badge-fulfilled' : 'badge-sos'}`}>{free > 0 ? `${free} free` : 'Full'}</span>
              </div>
              <div className="muted" style={{ margin: '6px 0' }}>📍 {s.location?.district} · {s.currentOccupancy}/{s.capacity} occupied {s.contact && `· ☎ ${s.contact}`}</div>
              <div className="progress"><div style={{ width: `${s.capacity ? (s.currentOccupancy / s.capacity) * 100 : 0}%`, background: free > 0 ? 'var(--warning)' : 'var(--danger)' }} /></div>
              <div style={{ marginTop: 8 }}>{s.facilities?.map((f) => <span className="tag" key={f}>{f}</span>)}</div>
              {isManager && (
                <div className="row" style={{ marginTop: 10 }}>
                  <input
                    type="number"
                    min={0}
                    placeholder="Set occupancy"
                    value={occEdit[s._id] ?? ''}
                    onChange={(e) => setOccEdit({ ...occEdit, [s._id]: e.target.value })}
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-sm" onClick={() => updateOcc(s._id)}>Update</button>
                </div>
              )}
            </div>
          );
        })}
        {!shelters.length && <div className="empty">No shelters listed.</div>}
      </div>
    </div>
  );
}
