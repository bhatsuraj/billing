import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export const DEFAULT_COMPANY = {
  name: 'ECO PEST SOLUTIONS',
  gstNumber: '29DYSPM4565D2ZS',
  sacCode: '998531',
  cgst: 9,
  sgst: 9,
  address: 'No. 281, Ground floor, 4th cross 3rd main, B-Block,\nVijayanandanagar, Nandini Layout Post, Bangalore - 560096',
  phone1: '9731066971',
  phone2: '9481566971',
  phone3: '9663996594',
  email: 'mge.ecopestsolutions@gmail.com',
  website: 'www.ecopestsolutions.org',
  bankHolder: 'ECO PEST SOLUTIONS',
  bankName: '',
  bankAccount: '',
  ifscCode: '',
  micrCode: '',
  logoUrl: 'https://customer-assets.emergentagent.com/job_pest-bill-pro/artifacts/6rlfc41s_Eco_logo.png',
};

// Location options for the description dropdown — used in BillGenerate
export const LOCATION_OPTIONS = [
  'Apartment', 'Home', 'Industry', 'Factory', 'College', 'Office', 'Hotel', 'Restaurant', 'Other',
];

// Default services with {LOCATION} placeholder support — when picked, description is
// auto-rendered using the row's selected location, and the location word is highlighted on the invoice.
const DEFAULT_SERVICES = [
  { id: '1', name: 'Fumigation Treatment for Wooden Pallets', description: 'Fumigation Treatment for Wooden Pallets carried out at your {LOCATION} premises.', descriptionTemplate: 'Fumigation Treatment for Wooden Pallets carried out at your {LOCATION} premises.' },
  { id: '2', name: 'General Disinfestation Service for Bedbug Control', description: 'General Disinfestation Service carried out at your entire {LOCATION} premises for Bedbug control.', descriptionTemplate: 'General Disinfestation Service carried out at your entire {LOCATION} premises for Bedbug control.' },
  { id: '3', name: 'Smoke Fumigation Treatment for Cockroaches Control', description: 'Smoke Fumigation Treatment carried out at your entire {LOCATION} premises for Cockroaches Control.', descriptionTemplate: 'Smoke Fumigation Treatment carried out at your entire {LOCATION} premises for Cockroaches Control.' },
  { id: '4', name: 'General Disinfestation Service and Herbal Jell Treatment for Cockroaches', description: 'General disinfestation service and Herbal Jell Treatment carried out at your entire {LOCATION} premises for Cockroaches Control.', descriptionTemplate: 'General disinfestation service and Herbal Jell Treatment carried out at your entire {LOCATION} premises for Cockroaches Control.' },
  { id: '5', name: 'General Disinfestation Service for Mosquitoes, Flies and Rodent Control', description: 'General disinfestation service carried out at your {LOCATION} premises for Mosquitoes, Flies and Rodent Control service.', descriptionTemplate: 'General disinfestation service carried out at your {LOCATION} premises for Mosquitoes, Flies and Rodent Control service.' },
  { id: '6', name: 'General Disinfestation Service and Rodent Control Service', description: 'General disinfestation service and Rodent Control Service carried out at your entire {LOCATION} premises.', descriptionTemplate: 'General disinfestation service and Rodent Control Service carried out at your entire {LOCATION} premises.' },
  { id: '7', name: 'General Disinfestation Service for Mosquitoes and Cockroaches', description: 'General disinfestation service carried out at your {LOCATION} premises for Mosquitoes and Cockroaches.', descriptionTemplate: 'General disinfestation service carried out at your {LOCATION} premises for Mosquitoes and Cockroaches.' },
  { id: '8', name: 'Herbal Jell Treatment', description: 'Herbal Jell Treatment, Anti-Termite Treatment & Rat Glue Board for Rat Control carried out at your {LOCATION} premises.', descriptionTemplate: 'Herbal Jell Treatment, Anti-Termite Treatment & Rat Glue Board for Rat Control carried out at your {LOCATION} premises.' },
  { id: '9', name: 'General Disinfestation Service for Bedbug, Flies and Mosquitoes', description: 'General disinfestation service carried out at your entire {LOCATION} premises for Bedbug control, Flies Control and Mosquitoes.', descriptionTemplate: 'General disinfestation service carried out at your entire {LOCATION} premises for Bedbug control, Flies Control and Mosquitoes.' },
  { id: '10', name: 'Rodent Control Service', description: 'Rodent Control Service carried out at your {LOCATION} Premises by Using Spot Traps and Glue Boards.', descriptionTemplate: 'Rodent Control Service carried out at your {LOCATION} Premises by Using Spot Traps and Glue Boards.' },
  { id: '11', name: 'General Disinfestation Service for Mosquitoes, Cockroaches, Ants and Rodent', description: 'General disinfestation service carried out at your {LOCATION} premises for Mosquitoes, Cockroaches, Ants Control and Rodent Control service.', descriptionTemplate: 'General disinfestation service carried out at your {LOCATION} premises for Mosquitoes, Cockroaches, Ants Control and Rodent Control service.' },
  { id: '12', name: 'Pest Control (Post-construction)', description: 'Anti-Cockroach Gel Treatment, Bed Bug Control, General Disinfection Treatment, Termite Control Treatment carried out at your {LOCATION} premises.', descriptionTemplate: 'Anti-Cockroach Gel Treatment, Bed Bug Control, General Disinfection Treatment, Termite Control Treatment carried out at your {LOCATION} premises.' },
  { id: '13', name: 'Snake Control Service', description: 'Snake Control Service carried out at your {LOCATION} premises.', descriptionTemplate: 'Snake Control Service carried out at your {LOCATION} premises.' },
  { id: '14', name: 'Honey Bee Hive Removed', description: 'Honey Bee Hive Removed safely from your {LOCATION} premises.', descriptionTemplate: 'Honey Bee Hive Removed safely from your {LOCATION} premises.' },
  { id: '15', name: 'Anti-Termite Treatment By Drilling And Chemical Filling', description: 'Anti-Termite Treatment by Drilling and Chemical Filling carried out at your {LOCATION} premises.', descriptionTemplate: 'Anti-Termite Treatment by Drilling and Chemical Filling carried out at your {LOCATION} premises.' },
  { id: '16', name: 'General Disinfestation Service for Ants Control', description: 'General Disinfestation service carried out for Ants Control at your {LOCATION} premises.', descriptionTemplate: 'General Disinfestation service carried out for Ants Control at your {LOCATION} premises.' },
  { id: '17', name: 'Fogging Treatment', description: 'Fogging Treatment carried out at your {LOCATION} premises for pest control.', descriptionTemplate: 'Fogging Treatment carried out at your {LOCATION} premises for pest control.' },
  { id: '18', name: 'Fogging Machine Issued', description: 'Fogging Machine Issued for pest control use.', descriptionTemplate: 'Fogging Machine Issued for pest control use.' },
  { id: '19', name: 'Fogging Gas Can Issued', description: 'Fogging Gas Can Issued for fogging treatment.', descriptionTemplate: 'Fogging Gas Can Issued for fogging treatment.' },
  { id: '20', name: 'Fogging Chemical Issued', description: 'Fogging Chemical Issued for treatment.', descriptionTemplate: 'Fogging Chemical Issued for treatment.' },
  { id: '21', name: 'Cockroaches Chemical (Propoxer 20% EC)', description: 'Cockroaches Chemical (Propoxer 20% EC) supplied.', descriptionTemplate: 'Cockroaches Chemical (Propoxer 20% EC) supplied.' },
  { id: '22', name: 'Rat Traps', description: 'Rat Traps supplied for rodent control.', descriptionTemplate: 'Rat Traps supplied for rodent control.' },
];

const AppContext = createContext(null);

const SEED_USERS = [
  { id: 1701000000001, name: 'Superior Admin', email: 'test@ecopest.com', phone: '9876543210',
    role: 'superior', employeeId: 'ECO001', createdAt: '2026-02-01T00:00:00.000Z' },
];

// Browser Notification API helper — best effort, never blocks app
const pushBrowserNotif = (title, body) => {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      // Avoid noisy duplicates: tag by title to replace previous
      new Notification(title, { body, tag: title, icon: '/favicon.ico' });
    }
  } catch (e) { /* swallow */ }
};

export const AppProvider = ({ children }) => {
  // Seed: ensure ONLY the Superior exists on a fresh app.
  useEffect(() => {
    const SEED_VERSION = 'v3-eps-numbering';
    const currentVersion = localStorage.getItem('eco_seed_version');
    let users = [];
    try { users = JSON.parse(localStorage.getItem('eco_users') || '[]'); } catch { users = []; }

    if (currentVersion !== SEED_VERSION) {
      const cleaned = users.filter(u => u.email !== 'assistant@ecopest.com' && u.id !== 1701000000002);
      const hasSuperior = cleaned.find(u => u.email === 'test@ecopest.com');
      if (!hasSuperior) cleaned.push(SEED_USERS[0]);
      localStorage.setItem('eco_users', JSON.stringify(cleaned));
      localStorage.setItem('eco_seed_version', SEED_VERSION);
      // Also force services refresh to pick up new {LOCATION} templates
      try {
        const old = JSON.parse(localStorage.getItem('eco_services') || '[]');
        const hasTemplates = old.length > 0 && old.some(s => s.descriptionTemplate);
        if (!hasTemplates) localStorage.removeItem('eco_services');
      } catch { /* ignore */ }
    } else {
      const hasSuperior = users.find(u => u.email === 'test@ecopest.com');
      if (!hasSuperior) {
        users.push(SEED_USERS[0]);
        localStorage.setItem('eco_users', JSON.stringify(users));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('eco_current_user')); } catch { return null; }
  });
  const [language, setLanguage] = useState(() => localStorage.getItem('eco_language') || 'en');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('eco_dark') === 'true');
  // Global tick that bumps whenever bills/users/customers/notifications change
  const [tick, setTick] = useState(0);
  const bumpTick = useCallback(() => setTick(t => t + 1), []);

  // ── LocalStorage helpers ──────────────────────────────────────────────
  const getUsers     = () => { try { return JSON.parse(localStorage.getItem('eco_users') || '[]'); }     catch { return []; } };
  const saveUsers    = (u) => { localStorage.setItem('eco_users', JSON.stringify(u)); bumpTick(); };

  const getCustomers = () => { try { return JSON.parse(localStorage.getItem('eco_customers') || '[]'); } catch { return []; } };
  const saveCustomers= (c) => { localStorage.setItem('eco_customers', JSON.stringify(c)); bumpTick(); };

  const getBills     = () => { try { return JSON.parse(localStorage.getItem('eco_bills') || '[]'); }     catch { return []; } };
  const saveBills    = (b) => { localStorage.setItem('eco_bills', JSON.stringify(b)); bumpTick(); };

  const getRequests  = () => { try { return JSON.parse(localStorage.getItem('eco_requests') || '[]'); }  catch { return []; } };
  const saveRequests = (r) => { localStorage.setItem('eco_requests', JSON.stringify(r)); bumpTick(); };

  const getServices  = () => {
    try { const s = localStorage.getItem('eco_services'); return s ? JSON.parse(s) : DEFAULT_SERVICES; }
    catch { return DEFAULT_SERVICES; }
  };
  const saveServices = (s) => { localStorage.setItem('eco_services', JSON.stringify(s)); bumpTick(); };

  const getCompanyProfile = () => {
    try { const c = localStorage.getItem('eco_company'); return c ? { ...DEFAULT_COMPANY, ...JSON.parse(c) } : DEFAULT_COMPANY; }
    catch { return DEFAULT_COMPANY; }
  };
  const saveCompanyProfile = (c) => { localStorage.setItem('eco_company', JSON.stringify(c)); bumpTick(); };

  // ── Notifications ─────────────────────────────────────────────────────
  // Stored as { [userId]: [ { id, type, title, message, billNumber, link, read, createdAt } ] }
  const getAllNotifications = () => {
    try { return JSON.parse(localStorage.getItem('eco_notifications') || '{}'); } catch { return {}; }
  };
  const saveAllNotifications = (all) => { localStorage.setItem('eco_notifications', JSON.stringify(all)); bumpTick(); };

  const getNotifications = (userId) => {
    if (!userId) return [];
    const all = getAllNotifications();
    return (all[String(userId)] || []).slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  };

  const getUnreadCount = (userId) => getNotifications(userId).filter(n => !n.read).length;

  const addNotificationFor = (userIds, notif) => {
    const ids = (Array.isArray(userIds) ? userIds : [userIds]).map(String).filter(Boolean);
    if (!ids.length) return;
    const all = getAllNotifications();
    const ts = new Date().toISOString();
    const base = { id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, read: false, createdAt: ts, ...notif };
    ids.forEach(uid => {
      const list = all[uid] || [];
      list.unshift({ ...base, id: `${base.id}_${uid}` });
      all[uid] = list.slice(0, 100);  // cap at 100 per user
    });
    saveAllNotifications(all);
    // Push browser notification IF current user is one of the recipients
    if (currentUser && ids.includes(String(currentUser.id))) {
      pushBrowserNotif(base.title || 'Notification', base.message || '');
    }
  };

  const markAllRead = (userId) => {
    const all = getAllNotifications();
    const list = all[String(userId)] || [];
    all[String(userId)] = list.map(n => ({ ...n, read: true }));
    saveAllNotifications(all);
  };

  const clearNotifications = (userId) => {
    const all = getAllNotifications();
    delete all[String(userId)];
    saveAllNotifications(all);
  };

  // ── Auth ──────────────────────────────────────────────────────────────
  const login  = (user) => {
    setCurrentUser(user);
    localStorage.setItem('eco_current_user', JSON.stringify(user));
    // Ask for browser notification permission on login (best-effort, non-blocking)
    try {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    } catch { /* ignore */ }
  };
  const logout = ()     => { setCurrentUser(null); localStorage.removeItem('eco_current_user'); };

  const updateCurrentUser = (updates) => {
    const updated = { ...currentUser, ...updates };
    setCurrentUser(updated);
    localStorage.setItem('eco_current_user', JSON.stringify(updated));
    const users = getUsers();
    saveUsers(users.map(u => String(u.id) === String(updated.id) ? updated : u));
  };

  // ── Role helpers ──────────────────────────────────────────────────────
  const isSuperior  = () => currentUser?.role === 'superior';
  const isAssistant = () => currentUser?.role === 'assistant';
  const isFirstUser = () => getUsers().length === 0;
  const getAssistants = () => getUsers().filter(u => u.role === 'assistant');

  // ── Bill numbering — EPS000001 format ────────────────────────────────
  const generateBillNumber = () => {
    const bills = getBills();
    const nums = bills
      .map(b => parseInt(String(b.billNumber || '').replace(/\D/g, ''), 10))
      .filter(n => !isNaN(n));
    const next = nums.length ? Math.max(...nums) + 1 : 1;
    return `EPS${String(next).padStart(6, '0')}`;
  };

  const getBillByNumber = (billNumber) => {
    return getBills().find(b => b.billNumber === billNumber) || null;
  };

  // ── Verification helpers ──────────────────────────────────────────────
  // Bills where the given user is listed as a verifier (received the request)
  const getVerificationRequestsFor = (userId) => {
    if (!userId) return [];
    const uid = String(userId);
    return getBills().filter(b => (b.verificationRequestedTo || []).map(String).includes(uid));
  };
  // Bills the given user sent out for verification (as requester)
  const getVerificationRequestsSentBy = (userId) => {
    if (!userId) return [];
    return getBills().filter(b => String(b.verificationRequestedById) === String(userId));
  };
  // Count of *pending* verifications for a user (both sent + received) — used for Sidebar badge
  const getPendingVerificationsCount = (userId) => {
    if (!userId) return 0;
    const uid = String(userId);
    return getBills().filter(b => {
      const status = b.status || 'pending';
      if (status !== 'pending') return false;
      const requestedTo = (b.verificationRequestedTo || []).map(String);
      const requestedBy = String(b.verificationRequestedById || '');
      return requestedTo.includes(uid) || requestedBy === uid;
    }).length;
  };

  // ── Approval helpers (with notifications) ───────────────────────────
  const getPendingBillsCount = () => getBills().filter(b => b.status === 'pending').length;

  const approveBill = (billNumber) => {
    const bills = getBills();
    const target = bills.find(b => b.billNumber === billNumber);
    saveBills(bills.map(b => b.billNumber === billNumber
      ? { ...b, status: 'approved', approvedBy: currentUser?.name, approvedById: currentUser?.id, approvedAt: new Date().toISOString() }
      : b
    ));
    // Notify the bill creator (Superior)
    if (target?.createdById) {
      addNotificationFor([target.createdById], {
        type: 'bill_approved',
        title: `Bill ${billNumber} approved`,
        message: `${currentUser?.name || 'Assistant'} approved invoice ${billNumber}.`,
        billNumber,
        link: '/dashboard/bill-summary',
      });
    }
  };

  const rejectBill = (billNumber, reason = '') => {
    const bills = getBills();
    const target = bills.find(b => b.billNumber === billNumber);
    saveBills(bills.map(b => b.billNumber === billNumber
      ? { ...b, status: 'rejected', rejectedBy: currentUser?.name, rejectedById: currentUser?.id, rejectedAt: new Date().toISOString(), rejectReason: reason }
      : b
    ));
    if (target?.createdById) {
      addNotificationFor([target.createdById], {
        type: 'bill_rejected',
        title: `Bill ${billNumber} rejected`,
        message: `${currentUser?.name || 'Assistant'} rejected invoice ${billNumber}.${reason ? ' Reason: ' + reason : ''}`,
        billNumber,
        link: '/dashboard/bill-summary',
      });
    }
  };

  // ── Verification request: superior asks specific assistants to verify ────
  // Returns the updated bill. `reason` is an optional free-text note shown to recipients.
  const requestVerification = (billNumber, assistantUserIds, reason = '') => {
    const bills = getBills();
    const target = bills.find(b => b.billNumber === billNumber);
    if (!target) return null;
    const ids = (assistantUserIds || []).map(String);
    const updated = {
      ...target,
      verificationRequestedTo: ids,
      verificationRequestedAt: new Date().toISOString(),
      verificationRequestedBy: currentUser?.name || '',
      verificationRequestedById: currentUser?.id || null,
      verificationReason: (reason || '').trim(),
    };
    saveBills(bills.map(b => b.billNumber === billNumber ? updated : b));
    const reasonLine = updated.verificationReason ? ` Reason: "${updated.verificationReason}".` : '';
    addNotificationFor(ids, {
      type: 'verification_request',
      title: `Verification requested for ${billNumber}`,
      message: `${currentUser?.name || 'Sender'} has requested your verification on invoice ${billNumber} (₹${(updated.grandTotal || updated.total || 0).toLocaleString('en-IN')}).${reasonLine}`,
      billNumber,
      link: '/dashboard/verification-requests',
    });
    return updated;
  };

  // ── Notify on edit-after-verification ──────────────────────────────────
  // Notifies BOTH the assistants who were asked to verify AND the Superior who sent the request,
  // except the current user (the one performing the edit). This way "the one who sent it" always gets
  // an update, and the assistants who were reviewing get re-alerted to re-review.
  const notifyEditAfterVerification = (bill) => {
    if (!bill) return;
    const currentId = currentUser?.id ? String(currentUser.id) : '';
    const toIds     = (bill.verificationRequestedTo || []).map(String);
    const senderId  = bill.verificationRequestedById ? String(bill.verificationRequestedById) : '';
    // Dedupe + drop self
    const recipients = Array.from(new Set([...toIds, senderId].filter(Boolean)))
      .filter(id => id !== currentId);
    if (recipients.length === 0) return;
    addNotificationFor(recipients, {
      type: 'edit_after_verification',
      title: `Bill ${bill.billNumber} updated`,
      message: `${currentUser?.name || 'A user'} edited ${bill.billNumber}. Please review the updated invoice.`,
      billNumber: bill.billNumber,
      link: '/dashboard/verification-requests',
    });
  };

  // Notify on new bill creation (assistants) — used for real-time approval queue
  const notifyNewBillPending = (bill) => {
    const assistantIds = getAssistants().map(a => a.id);
    if (assistantIds.length === 0) return;
    addNotificationFor(assistantIds, {
      type: 'new_bill_pending',
      title: `New bill awaiting approval`,
      message: `${currentUser?.name || 'Superior'} created ${bill.billNumber} for ${bill.customerName}. Awaiting approval.`,
      billNumber: bill.billNumber,
      link: '/dashboard/bill-approvals',
    });
  };

  // ── Cross-tab real-time sync via storage event ────────────────────────
  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key) return;
      // Re-render on any of our keys changing in another tab
      if (e.key.startsWith('eco_')) {
        bumpTick();
        // If notifications updated, push a desktop notif for the latest one (this user only)
        if (e.key === 'eco_notifications' && currentUser) {
          try {
            const before = JSON.parse(e.oldValue || '{}');
            const after  = JSON.parse(e.newValue || '{}');
            const beforeList = before[String(currentUser.id)] || [];
            const afterList  = after[String(currentUser.id)]  || [];
            if (afterList.length > beforeList.length) {
              const latest = afterList[0];
              if (latest && !latest.read) pushBrowserNotif(latest.title || 'Notification', latest.message || '');
            }
          } catch { /* ignore parse errors */ }
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [currentUser, bumpTick]);

  // ── Effects ───────────────────────────────────────────────────────────
  useEffect(() => { localStorage.setItem('eco_language', language); }, [language]);
  useEffect(() => {
    localStorage.setItem('eco_dark', darkMode);
    if (darkMode) document.documentElement.classList.add('dark');
    else          document.documentElement.classList.remove('dark');
  }, [darkMode]);

  return (
    <AppContext.Provider value={{
      currentUser, login, logout, updateCurrentUser,
      language, setLanguage,
      darkMode, setDarkMode,
      tick,
      getUsers, saveUsers,
      getCustomers, saveCustomers,
      getBills, saveBills,
      getRequests, saveRequests,
      getServices, saveServices,
      getCompanyProfile, saveCompanyProfile,
      generateBillNumber, getBillByNumber,
      getVerificationRequestsFor, getVerificationRequestsSentBy, getPendingVerificationsCount,
      isSuperior, isAssistant, isFirstUser, getAssistants,
      getPendingBillsCount,
      approveBill, rejectBill,
      // notifications
      getNotifications, getUnreadCount, addNotificationFor, markAllRead, clearNotifications,
      // verification
      requestVerification, notifyEditAfterVerification, notifyNewBillPending,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
