import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Plus, X, Shield, UserCheck, User, Trash2 } from 'lucide-react';

const emptyForm = { name: '', email: '', phone: '', role: 'assistant' };

export default function AdminManagement() {
  const { getUsers, saveUsers, currentUser, isSuperior } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!isSuperior()) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <div className="text-center">
          <Shield size={48} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">Access Denied</p>
          <p className="text-sm">Only Superior Admins can manage users.</p>
        </div>
      </div>
    );
  }

  const users = getUsers();

  const handleAdd = () => {
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError('All fields are required.'); return;
    }
    if (!/^\d{10}$/.test(form.phone)) { setError('Enter a valid 10-digit phone.'); return; }
    if (users.find(u => u.email === form.email)) { setError('Email already registered.'); return; }
    if (users.find(u => u.phone === form.phone)) { setError('Phone already registered.'); return; }
    const empId = `ECO${String(users.length + 1).padStart(3, '0')}`;
    const newUser = { ...form, id: Date.now(), employeeId: empId, createdAt: new Date().toISOString() };
    saveUsers([...users, newUser]);
    setSuccess(`Admin ${newUser.name} (${empId}) added!`);
    setTimeout(() => setSuccess(''), 3000);
    setShowModal(false);
    setForm(emptyForm);
  };

  const handleDelete = (id) => {
    if (String(id) === String(currentUser?.id)) { alert("You can't delete your own account."); return; }
    if (window.confirm('Remove this admin?')) saveUsers(users.filter(u => String(u.id) !== String(id)));
  };

  const toggleRole = (id) => {
    if (String(id) === String(currentUser?.id)) { alert("You can't change your own role."); return; }
    saveUsers(users.map(u => String(u.id) === String(id)
      ? { ...u, role: u.role === 'superior' ? 'assistant' : 'superior' }
      : u
    ));
  };

  return (
    <div className="fade-in space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
            Admin Management
          </h2>
          <p className="text-slate-500 text-sm">{users.length} registered admins</p>
        </div>
        <button data-testid="add-admin-button" onClick={() => { setShowModal(true); setError(''); setForm(emptyForm); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-green-700 text-white rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors">
          <Plus size={16} /> Add Admin
        </button>
      </div>

      {success && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm font-medium">
          {success}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">#</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Phone</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Emp ID</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u, i) => (
              <tr key={u.id} className={`hover:bg-slate-50 ${String(u.id) === String(currentUser?.id) ? 'bg-green-50/50' : ''}`}>
                <td className="px-4 py-3 text-sm text-slate-500">{i + 1}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                      <span className="text-green-700 text-xs font-bold">{u.name.charAt(0).toUpperCase()}</span>
                    </div>
                    <span className="font-semibold text-slate-900 text-sm">{u.name}
                      {String(u.id) === String(currentUser?.id) && <span className="ml-2 text-xs text-green-600">(You)</span>}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-slate-600">{u.email}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{u.phone}</td>
                <td className="px-4 py-3 text-sm font-mono text-green-700">{u.employeeId}</td>
                <td className="px-4 py-3 text-center">
                  <button onClick={() => toggleRole(u.id)}
                    className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${
                      u.role === 'superior'
                        ? 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                        : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                    }`}>
                    {u.role === 'superior' ? 'Superior' : 'Assistant'}
                  </button>
                </td>
                <td className="px-4 py-3 text-center">
                  {String(u.id) !== String(currentUser?.id) && (
                    <button onClick={() => handleDelete(u.id)}
                      className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Admin Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl fade-in">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg text-slate-900" style={{ fontFamily: "'Outfit', sans-serif" }}>
                Add New Admin
              </h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              {[
                { label: 'Full Name', field: 'name', type: 'text', placeholder: 'John Doe' },
                { label: 'Email', field: 'email', type: 'email', placeholder: 'email@company.com' },
                { label: 'Phone', field: 'phone', type: 'tel', placeholder: '9876543210' },
              ].map(({ label, field, type, placeholder }) => (
                <div key={field}>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">{label} *</label>
                  <input type={type} placeholder={placeholder}
                    value={form[field]} onChange={e => setForm(p => ({ ...p, [field]: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">Role *</label>
                <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-500">
                  <option value="assistant">Assistant Admin</option>
                  <option value="superior">Superior Admin</option>
                </select>
              </div>
              {error && <p className="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-700 hover:bg-slate-50 font-medium">Cancel</button>
                <button data-testid="save-admin-button" onClick={handleAdd}
                  className="flex-1 py-2.5 bg-green-700 text-white rounded-xl text-sm font-semibold hover:bg-green-800">Add Admin</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
