/* ==========================================================================
   GrowthSpace — Complete Client-Side Student Platform (Vanilla JS)
   Persistence:
     - localStorage: demo accounts, session metadata, structured student records
     - IndexedDB:    uploaded file binary blobs (GrowthSpaceVaultDB)
   Privacy-by-default:
     - All user records default to private and never appear on public views
       unless explicitly published by the student.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Constants & Configuration
     ------------------------------------------------------------------------ */
  const STORAGE_KEYS = {
    USERS: 'gs_users_v1',
    WORKSPACES: 'gs_workspaces_v1',
    SESSION: 'gs_session_v1',
    SEEDED: 'gs_seeded_v1',
    SOCIAL: 'gs_social_v1',
    SEEDED_V2: 'gs_seeded_v2'
  };

  const LIMITS = {
    MAX_FILE_BYTES: 25 * 1024 * 1024,      // 25 MB per file
    MAX_BATCH_FILES: 20,                   // 20 files per batch
    MAX_TOTAL_BYTES: 500 * 1024 * 1024     // 500 MB demo storage quota
  };

  const PUBLIC_ROUTES = new Set([
    'landing',
    'features',
    'explore',
    'about',
    'login',
    'register',
    'public-profile'
  ]);

  const STUDENT_ROUTES = new Set([
    'dashboard',
    'activity',
    'vault',
    'documents',
    'achievements',
    'resources',
    'projects',
    'growth-journey',
    'portfolio',
    'profile',
    'shared-resources',
    'people',
    'communities',
    'planner',
    'share-studio',
    'feedback',
    'settings'
  ]);

  const RECRUITER_ROUTES = new Set([
    'recruiter-dashboard',
    'recruiter-discover',
    'recruiter-search',
    'recruiter-saved',
    'recruiter-portfolios',
    'recruiter-notifications',
    'settings'
  ]);

  const PRIVATE_ROUTES = new Set([...STUDENT_ROUTES, ...RECRUITER_ROUTES]);

  const VISIBILITY_OPTIONS = [
    { value: 'only_me', label: 'Only Me', badge: 'badge-private', desc: 'Visible only to you' },
    { value: 'followers', label: 'Followers', badge: 'badge-learning', desc: 'Visible to people following you & connections' },
    { value: 'connections', label: 'Connections', badge: 'badge-violet', desc: 'Visible only to accepted connections' },
    { value: 'everyone', label: 'Everyone', badge: 'badge-public', desc: 'Publicly visible on Explore & Portfolios' }
  ];

  const ACHIEVEMENT_CATEGORIES = [
    'Academic',
    'Competition',
    'Certification',
    'Award',
    'Workshop',
    'Internship',
    'Volunteering',
    'Hackathon',
    'Technical Event',
    'Personal Milestone'
  ];

  const RESOURCE_TYPES = [
    'Study Note',
    'Learning Resource',
    'Useful Link',
    'Reference Material'
  ];

  const DOCUMENT_CATEGORIES = [
    'Academic',
    'Certificate',
    'Project',
    'Notes',
    'Personal',
    'Other'
  ];

  const PROJECT_CATEGORIES = [
    'Software',
    'Research',
    'Design',
    'Engineering',
    'Creative',
    'Community'
  ];

  const THEMES = [
    {
      id: 'classic',
      name: 'GrowthSpace Classic',
      desc: 'Warm Ivory & Electric Violet',
      swatches: ['#F7F5F0', '#211C3A', '#7957E8']
    },
    {
      id: 'midnight',
      name: 'Midnight Indigo',
      desc: 'Cosmic dark mode matching logo',
      swatches: ['#121024', '#1A1733', '#8D6FF7']
    },
    {
      id: 'aurora',
      name: 'Aurora Slate',
      desc: 'Crisp slate & cobalt indigo',
      swatches: ['#F1F5F9', '#0F172A', '#4F46E5']
    },
    {
      id: 'sage',
      name: 'Sage Botanical',
      desc: 'Calm forest & emerald mint',
      swatches: ['#F2F6F3', '#172A24', '#2C8A68']
    },
    {
      id: 'sunset',
      name: 'Sunset Ember',
      desc: 'Warm sand & terracotta plum',
      swatches: ['#FAF4F0', '#2B1824', '#D15B47']
    }
  ];

  const ICONS = {
    dashboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    activity: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    vault: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    documents: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    achievements: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
    resources: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    projects: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    journey: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>',
    portfolio: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    profile: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    shared: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
    explore: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    people: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    communities: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    planner: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    shareStudio: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    feedback: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    settings: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>'
  };

  /* ------------------------------------------------------------------------
     Application View State (ephemeral UI filters)
     ------------------------------------------------------------------------ */
  const uiState = {
    currentRoute: 'landing',
    routeParam: null,
    vaultFolderId: 'all',
    vaultTab: 'folders',
    docViewMode: 'grid',
    docSearch: '',
    docCategory: 'all',
    docSort: 'date-desc',
    docFavOnly: false,
    achSearch: '',
    achCategory: 'all',
    achViewMode: 'cards',
    resSearch: '',
    resSubject: 'all',
    resType: 'all',
    projSearch: '',
    projStatus: 'all',
    projCategory: 'all',
    exploreSearch: '',
    exploreTab: 'all',
    exploreMainTab: 'work',
    exploreCategory: 'all',
    oppType: 'all',
    oppSearch: '',
    activityFilter: 'all',
    activityMainTab: 'notifications',
    publicProfileTab: 'overview',
    journeyTab: 'timeline',
    compareSemA: '',
    compareSemB: '',
    portfolioTab: 'portfolio',
    peopleTab: 'discover',
    peopleSearch: '',
    peopleCollege: 'all',
    peopleDept: 'all',
    peopleSkill: 'all',
    commTab: 'circles',
    commSearch: '',
    activeCircleId: null,
    plannerFilter: 'all',
    feedbackTab: 'studio',
    settingsTab: 'account',
    privacyPreviewAs: 'everyone',
    recruiterSearch: '',
    recruiterCollege: 'all',
    recruiterDept: 'all',
    recruiterSkill: 'all'
  };

  /* ------------------------------------------------------------------------
     IndexedDB Wrapper for Binary File Storage
     ------------------------------------------------------------------------ */
  const VaultDB = {
    dbPromise: null,

    open() {
      if (this.dbPromise) return this.dbPromise;
      this.dbPromise = new Promise((resolve) => {
        if (!('indexedDB' in window)) {
          resolve(null);
          return;
        }
        try {
          const req = indexedDB.open('GrowthSpaceVaultDB', 1);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('files')) {
              db.createObjectStore('files', { keyPath: 'id' });
            }
          };
          req.onsuccess = (e) => resolve(e.target.result);
          req.onerror = () => resolve(null);
        } catch (err) {
          resolve(null);
        }
      });
      return this.dbPromise;
    },

    async putFile(id, blob, meta = {}) {
      const db = await this.open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction('files', 'readwrite');
          tx.objectStore('files').put({ id, blob, name: meta.name || '', mimeType: meta.mimeType || '' });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    },

    async getFile(id) {
      const db = await this.open();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction('files', 'readonly');
          const req = tx.objectStore('files').get(id);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    },

    async deleteFile(id) {
      const db = await this.open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction('files', 'readwrite');
          tx.objectStore('files').delete(id);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    }
  };

  /* ------------------------------------------------------------------------
     Utility Functions
     ------------------------------------------------------------------------ */
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    const val = bytes / Math.pow(1024, i);
    return `${val < 10 && i > 0 ? val.toFixed(2) : val.toFixed(1)} ${units[i]}`;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function getInitials(name) {
    const parts = (name || 'ST').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getFileExt(name) {
    const idx = (name || '').lastIndexOf('.');
    return idx > -1 ? name.slice(idx + 1).toLowerCase() : 'file';
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function bindLogoFallbacks() {
    document.querySelectorAll('img.brand-logo').forEach((img) => {
      if (img.dataset.boundFallback) return;
      img.dataset.boundFallback = '1';
      img.addEventListener('error', () => {
        img.classList.add('is-broken');
      });
      if (img.complete && img.naturalWidth === 0) {
        img.classList.add('is-broken');
      }
    });
  }

  /* ------------------------------------------------------------------------
     Modal Helper
     ------------------------------------------------------------------------ */
  const Modal = {
    open({ title, subtitle = '', bodyHtml = '', footerHtml = '', large = false, onOpen = null }) {
      const backdrop = document.getElementById('modal-backdrop');
      const dialog = document.getElementById('modal-dialog');
      const titleEl = document.getElementById('modal-title');
      const subEl = document.getElementById('modal-subtitle');
      const bodyEl = document.getElementById('modal-body');
      const footerEl = document.getElementById('modal-footer');

      dialog.className = large ? 'modal-dialog modal-lg' : 'modal-dialog';
      titleEl.textContent = title;
      if (subtitle) {
        subEl.textContent = subtitle;
        subEl.classList.remove('hidden');
      } else {
        subEl.classList.add('hidden');
      }

      bodyEl.innerHTML = bodyHtml;
      if (footerHtml) {
        footerEl.innerHTML = footerHtml;
        footerEl.classList.remove('hidden');
      } else {
        footerEl.innerHTML = '';
        footerEl.classList.add('hidden');
      }

      backdrop.classList.remove('hidden');
      if (typeof onOpen === 'function') onOpen(bodyEl, footerEl);
    },

    close() {
      const backdrop = document.getElementById('modal-backdrop');
      if (backdrop) backdrop.classList.add('hidden');
      const bodyEl = document.getElementById('modal-body');
      if (bodyEl) bodyEl.innerHTML = '';
    },

    confirm({ title, message, confirmLabel = 'Confirm', danger = true, onConfirm }) {
      this.open({
        title,
        bodyHtml: `<p style="margin:0;">${escapeHtml(message)}</p>`,
        footerHtml: `
          <button type="button" class="btn btn-outline" id="modal-cancel-action">Cancel</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modal-confirm-action">${escapeHtml(confirmLabel)}</button>
        `,
        onOpen: () => {
          document.getElementById('modal-cancel-action').addEventListener('click', () => Modal.close());
          document.getElementById('modal-confirm-action').addEventListener('click', () => {
            Modal.close();
            if (typeof onConfirm === 'function') onConfirm();
          });
        }
      });
    }
  };

  /* ------------------------------------------------------------------------
     Storage Helpers & Sample Seed Data
     ------------------------------------------------------------------------ */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      showToast('Browser storage quota reached. Consider removing unused items.', 'error');
      return false;
    }
  }

  function getUsers() {
    const raw = readJSON(STORAGE_KEYS.USERS, []);
    return raw.map(hydrateUserRecord);
  }

  function hydrateUserRecord(u) {
    if (!u) return u;
    const accountType = u.accountType === 'recruiter' ? 'recruiter' : 'student';
    const baseHandle = (u.fullName || 'user').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'student';
    return {
      ...u,
      accountType,
      username: u.username || `${baseHandle}_${String(u.id || '').slice(-4)}`
    };
  }

  function saveUsers(users) {
    writeJSON(STORAGE_KEYS.USERS, users);
  }

  function getWorkspaces() {
    return readJSON(STORAGE_KEYS.WORKSPACES, {});
  }

  function saveWorkspaces(map) {
    writeJSON(STORAGE_KEYS.WORKSPACES, map);
  }

  function normalizeVisibility(v, fallback = 'only_me') {
    if (v === 'public') return 'everyone';
    if (v === 'private') return 'only_me';
    if (v === 'only_me' || v === 'followers' || v === 'connections' || v === 'everyone') return v;
    return fallback;
  }

  function visibilityMeta(v) {
    const norm = normalizeVisibility(v);
    return VISIBILITY_OPTIONS.find((o) => o.value === norm) || VISIBILITY_OPTIONS[0];
  }

  function hydrateWorkspaceRecord(ws, user = null) {
    if (!ws) return null;
    const prof = ws.profile || {};
    // Preserve explicit legacy isPublic: true -> everyone; otherwise default account visibility is 'everyone' (Update 1)
    let profVis = prof.visibility ? normalizeVisibility(prof.visibility, 'only_me') : (prof.isPublic === true ? 'everyone' : 'only_me');
    const next = {
      ...ws,
      profile: {
        fullName: prof.fullName || (user ? user.fullName : 'Student'),
        username: prof.username || (user ? user.username : ''),
        headline: prof.headline || '',
        bio: prof.bio || '',
        institution: prof.institution || '',
        major: prof.major || '',
        academicYear: prof.academicYear || '',
        graduationYear: prof.graduationYear || '',
        location: prof.location || '',
        company: prof.company || '',
        recruiterRole: prof.recruiterRole || '',
        collegeVerified: Boolean(prof.collegeVerified),
        skills: Array.isArray(prof.skills) ? prof.skills : [],
        interests: Array.isArray(prof.interests) ? prof.interests : [],
        avatarDataUrl: prof.avatarDataUrl || '',
        visibility: profVis,
        isPublic: profVis !== 'only_me',
        portfolioVisibility: normalizeVisibility(prof.portfolioVisibility || profVis, 'everyone')
      },
      folders: Array.isArray(ws.folders) ? ws.folders : [],
      documents: Array.isArray(ws.documents) ? ws.documents : [],
      collections: Array.isArray(ws.collections) ? ws.collections : [],
      savedResources: Array.isArray(ws.savedResources) ? ws.savedResources : [],
      achievements: (ws.achievements || []).map((a) => ({ ...a, visibility: normalizeVisibility(a.visibility, 'only_me') })),
      resources: (ws.resources || []).map((r) => ({ ...r, visibility: normalizeVisibility(r.visibility, 'only_me') })),
      projects: (ws.projects || []).map((p) => ({
        ...p,
        visibility: normalizeVisibility(p.visibility, 'only_me'),
        techStack: Array.isArray(p.techStack) ? p.techStack : [],
        teamMembers: Array.isArray(p.teamMembers) ? p.teamMembers : [],
        contributions: Array.isArray(p.contributions) ? p.contributions : []
      })),
      milestones: Array.isArray(ws.milestones) ? ws.milestones : [],
      semesters: Array.isArray(ws.semesters) ? ws.semesters : [],
      skillEvidence: Array.isArray(ws.skillEvidence) ? ws.skillEvidence : [],
      plannerTasks: Array.isArray(ws.plannerTasks) ? ws.plannerTasks : [],
      bookmarks: Array.isArray(ws.bookmarks) ? ws.bookmarks : [],
      activities: Array.isArray(ws.activities) ? ws.activities : [],
      recruiterSaved: Array.isArray(ws.recruiterSaved) ? ws.recruiterSaved : [],
      recruiterNotes: ws.recruiterNotes && typeof ws.recruiterNotes === 'object' ? ws.recruiterNotes : {},
      resumeDraft: ws.resumeDraft || null,
      settings: {
        theme: 'classic',
        density: 'comfortable',
        reducedMotion: false,
        defaultDocView: 'grid',
        defaultContentVisibility: 'only_me',
        language: 'English',
        discoveryVisible: true,
        // Notification preferences (Part 9.3)
        notifyUploads: true,
        notifyAchievements: true,
        notifyProjects: true,
        notifyLikes: true,
        notifyComments: true,
        notifyFollowers: true,
        notifyConnections: true,
        notifyCollab: true,
        notifyCircles: true,
        notifyQuestions: true,
        notifyFeedback: true,
        notifyAcademicReminders: true,
        // Engagement preferences (Part 9.4)
        showLikeCounts: true,
        showCommentCounts: true,
        showReactionDetails: true,
        allowComments: true,
        allowReactions: true,
        ...(ws.settings || {})
      }
    };
    return next;
  }

  function getSession() {
    const sess = readJSON(STORAGE_KEYS.SESSION, null);
    if (!sess || !sess.userId) return null;
    const users = getUsers();
    const exists = users.some((u) => u.id === sess.userId);
    if (!exists) {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      return null;
    }
    return sess;
  }

  function getCurrentUser() {
    const sess = getSession();
    if (!sess) return null;
    return getUsers().find((u) => u.id === sess.userId) || null;
  }

  function getWorkspace(userId) {
    const all = getWorkspaces();
    const user = getUsers().find((u) => u.id === userId) || null;
    return all[userId] ? hydrateWorkspaceRecord(all[userId], user) : null;
  }

  function updateWorkspace(userId, updater) {
    const all = getWorkspaces();
    const user = getUsers().find((u) => u.id === userId) || null;
    const ws = all[userId] ? hydrateWorkspaceRecord(all[userId], user) : createEmptyWorkspace({ fullName: user ? user.fullName : 'Student' });
    const next = updater(ws) || ws;
    all[userId] = hydrateWorkspaceRecord(next, user);
    saveWorkspaces(all);
    return all[userId];
  }

  function createEmptyWorkspace({ fullName, username = '', accountType = 'student', institution = '', major = '', academicYear = 'Year 1', company = '', recruiterRole = '', includeSample = false }) {
    const sem1Id = uid('sem');
    const sem2Id = uid('sem');
    const f1 = uid('fld');
    const f2 = uid('fld');
    const f3 = uid('fld');

    const base = hydrateWorkspaceRecord({
      profile: {
        fullName: fullName || (accountType === 'recruiter' ? 'Recruiter' : 'Student'),
        username,
        headline: accountType === 'recruiter'
          ? (recruiterRole || 'Campus Talent Recruiter')
          : (major ? `${major} Student` : 'Lifelong Learner'),
        bio: '',
        institution,
        major,
        academicYear,
        graduationYear: '2027',
        location: '',
        company,
        recruiterRole,
        collegeVerified: false,
        skills: [],
        interests: [],
        avatarDataUrl: '',
        visibility: accountType === 'recruiter' ? 'only_me' : 'everyone',
        isPublic: accountType !== 'recruiter',
        portfolioVisibility: 'everyone'
      },
      folders: [
        { id: f1, name: 'Academic Documents', createdAt: new Date().toISOString() },
        { id: f2, name: 'Certificates & Awards', createdAt: new Date().toISOString() },
        { id: f3, name: 'Project Files', createdAt: new Date().toISOString() }
      ],
      documents: [],
      collections: [],
      savedResources: [],
      achievements: [],
      resources: [],
      projects: [],
      milestones: [],
      skillEvidence: [],
      plannerTasks: [],
      semesters: [
        { id: sem1Id, name: 'Fall 2025', period: 'Sep 2025 – Dec 2025', startDate: '2025-09-01', endDate: '2025-12-31' },
        { id: sem2Id, name: 'Spring 2026', period: 'Jan 2026 – May 2026', startDate: '2026-01-01', endDate: '2026-05-31' }
      ],
      bookmarks: [],
      recruiterSaved: [],
      recruiterNotes: {},
      activities: [
        {
          id: uid('act'),
          type: 'account',
          dimension: 'Learning',
          message: accountType === 'recruiter'
            ? 'Created Recruiter talent discovery account.'
            : 'Created GrowthSpace workspace (personal Vault & documents are private by default).',
          timestamp: new Date().toISOString(),
          read: false
        }
      ],
      settings: {
        theme: 'classic',
        notifyUploads: true,
        notifyAchievements: true,
        notifyProjects: true,
        density: 'comfortable',
        reducedMotion: false,
        defaultDocView: 'grid'
      }
    });

    if (!includeSample) return base;

    const doc1Id = 'sample_doc_syllabus_' + uid('d');
    const doc2Id = 'sample_doc_cert_' + uid('d');
    const ach1Id = uid('ach');
    const ach2Id = uid('ach');

    base.documents = [
      {
        id: doc1Id,
        name: 'Data_Structures_Study_Guide.txt',
        originalName: 'Data_Structures_Study_Guide.txt',
        size: 1840,
        mimeType: 'text/plain',
        ext: 'txt',
        category: 'Academic',
        folderId: f1,
        uploadedAt: '2026-02-14T10:30:00.000Z',
        isFavourite: true,
        isSample: true,
        hasBlob: true
      },
      {
        id: doc2Id,
        name: 'Hackathon_Participation_Summary.txt',
        originalName: 'Hackathon_Participation_Summary.txt',
        size: 1260,
        mimeType: 'text/plain',
        ext: 'txt',
        category: 'Certificate',
        folderId: f2,
        uploadedAt: '2026-03-04T15:15:00.000Z',
        isFavourite: false,
        isSample: true,
        hasBlob: true
      }
    ];

    base.achievements = [
      {
        id: ach1Id,
        title: 'Dean’s Academic Merit List (Sample)',
        description: 'Recognised for maintaining strong academic standing across core computer science modules.',
        category: 'Academic',
        date: '2025-12-18',
        organisation: institution || 'University Faculty of Engineering',
        documentId: '',
        semesterId: sem1Id,
        visibility: 'private',
        inPortfolio: true,
        isSample: true,
        createdAt: '2025-12-20T09:00:00.000Z'
      },
      {
        id: ach2Id,
        title: 'Campus Sustainability Hackathon Finalist (Sample)',
        description: 'Collaborated in a 3-student team to design a campus energy tracking prototype.',
        category: 'Competition',
        date: '2026-03-03',
        organisation: 'Student Innovation Hub',
        documentId: doc2Id,
        semesterId: sem2Id,
        visibility: 'private',
        inPortfolio: true,
        isSample: true,
        createdAt: '2026-03-04T16:00:00.000Z'
      }
    ];

    base.resources = [
      {
        id: uid('res'),
        title: 'Graph Algorithms Quick Reference (Sample)',
        type: 'Study Note',
        subject: 'Computer Science',
        content: 'BFS uses a queue for shortest unweighted paths. DFS uses recursion or a stack for cycle detection and topological sorting.',
        url: '',
        tags: ['algorithms', 'graphs', 'exam-prep'],
        visibility: 'private',
        isSample: true,
        createdAt: '2026-02-18T11:00:00.000Z',
        updatedAt: '2026-02-18T11:00:00.000Z'
      },
      {
        id: uid('res'),
        title: 'Visualising Linear Algebra — Interactive Guide (Sample)',
        type: 'Learning Resource',
        subject: 'Mathematics',
        content: 'Helpful visual intuition for eigenvalues, linear transformations, and vector spaces.',
        url: 'https://www.3blue1brown.com/topics/linear-algebra',
        tags: ['linear-algebra', 'visual'],
        visibility: 'private',
        isSample: true,
        createdAt: '2026-03-11T14:20:00.000Z',
        updatedAt: '2026-03-11T14:20:00.000Z'
      }
    ];

    base.projects = [
      {
        id: uid('prj'),
        title: 'Campus Study Room Finder (Sample)',
        description: 'Web interface helping students locate quiet study spaces with live occupancy filters.',
        category: 'Software',
        startDate: '2026-01-20',
        completionDate: '2026-04-02',
        status: 'Completed',
        documentIds: [doc1Id],
        achievementIds: [ach2Id],
        collaborators: ['Maya Lin', 'Samir Patel'],
        semesterId: sem2Id,
        visibility: 'private',
        inPortfolio: true,
        isSample: true,
        createdAt: '2026-01-20T09:30:00.000Z'
      },
      {
        id: uid('prj'),
        title: 'Accessible Lecture Transcript Summariser (Sample)',
        description: 'Designing structured study flashcards from seminar notes.',
        category: 'Research',
        startDate: '2026-04-10',
        completionDate: '',
        status: 'In Progress',
        documentIds: [],
        achievementIds: [],
        collaborators: [],
        semesterId: sem2Id,
        visibility: 'private',
        inPortfolio: false,
        isSample: true,
        createdAt: '2026-04-10T10:00:00.000Z'
      }
    ];

    base.profile.bio = 'Undergraduate student exploring human-centred software, visual note-taking, and collaborative campus projects.';
    base.profile.skills = ['JavaScript', 'Data Structures', 'UI Design', 'Technical Writing'];
    base.profile.interests = ['EdTech', 'Open Knowledge', 'Research'];
    base.profile.location = 'Boston, MA';

    return base;
  }

  async function seedSampleBlobsForDocuments(docs) {
    for (const doc of docs) {
      if (!doc.isSample) continue;
      const existing = await VaultDB.getFile(doc.id);
      if (!existing) {
        const text = `GrowthSpace Sample Document\n===========================\nFile: ${doc.name}\nCategory: ${doc.category}\nNote: This is a sample demonstration file stored in your browser's IndexedDB.\nYou can preview, download, rename, move, or delete it anytime.\n`;
        const blob = new Blob([text], { type: 'text/plain' });
        await VaultDB.putFile(doc.id, blob, { name: doc.name, mimeType: 'text/plain' });
      }
    }
  }

  function ensureDemoSeedData() {
    if (localStorage.getItem(STORAGE_KEYS.SEEDED)) return;

    const users = getUsers();
    const workspaces = getWorkspaces();

    // Primary interactive demo student (records private by default!)
    const mayaId = 'demo-maya';
    if (!users.some((u) => u.id === mayaId)) {
      users.push({
        id: mayaId,
        fullName: 'Maya Lin',
        email: 'maya.lin@university.edu',
        password: 'growth2026',
        createdAt: '2025-09-01T08:00:00.000Z',
        isDemoAccount: true
      });
      workspaces[mayaId] = createEmptyWorkspace({
        fullName: 'Maya Lin',
        institution: 'Northbridge University',
        major: 'B.S. Computer Science',
        academicYear: 'Junior (Year 3)',
        includeSample: true
      });
    }

    // Two clearly-labeled Community Sample Profiles (explicitly public for Explore!)
    const aaravId = 'demo-student-1';
    if (!users.some((u) => u.id === aaravId)) {
      users.push({
        id: aaravId,
        fullName: 'Aarav Nair',
        email: 'aarav.sample@growthspace.demo',
        password: 'sample-only-locked',
        createdAt: '2025-09-05T08:00:00.000Z',
        isDemoAccount: true,
        isCommunityShowcase: true
      });
      const ws1 = createEmptyWorkspace({
        fullName: 'Aarav Nair',
        institution: 'Metro Institute of Technology',
        major: 'B.S. Data Science',
        academicYear: 'Senior (Year 4)',
        includeSample: false
      });
      ws1.profile.isPublic = true;
      ws1.profile.headline = 'Data Science Senior • Climate & Civic Analytics';
      ws1.profile.bio = 'Sample public student profile demonstrating how GrowthSpace shares curated achievements, open study notes, and completed projects.';
      ws1.profile.skills = ['Python', 'Statistics', 'Data Visualisation', 'SQL'];
      ws1.profile.interests = ['Civic Data', 'Climate Modelling'];
      ws1.profile.location = 'Chicago, IL';

      ws1.achievements.push({
        id: 'pub_ach_1',
        title: 'Undergraduate Data Ethics Fellowship (Sample)',
        description: 'Selected for a 10-week faculty-mentored fellowship examining transparent municipal datasets.',
        category: 'Award',
        date: '2026-02-10',
        organisation: 'Civic Data Lab',
        documentId: '',
        semesterId: ws1.semesters[1].id,
        visibility: 'public',
        inPortfolio: true,
        isSample: true,
        createdAt: '2026-02-12T10:00:00.000Z'
      });

      ws1.projects.push({
        id: 'pub_prj_1',
        title: 'Transit Delay Pattern Explorer (Sample)',
        description: 'Open-source visual notebook analysing peak-hour bus reliability across 14 campus corridors.',
        category: 'Research',
        startDate: '2025-10-01',
        completionDate: '2026-01-15',
        status: 'Completed',
        documentIds: [],
        achievementIds: ['pub_ach_1'],
        collaborators: ['Aarav Nair'],
        semesterId: ws1.semesters[0].id,
        visibility: 'public',
        inPortfolio: true,
        isSample: true,
        createdAt: '2025-10-01T10:00:00.000Z'
      });

      ws1.resources.push({
        id: 'pub_res_1',
        title: 'Probability Distributions Cheat Sheet (Sample)',
        type: 'Study Note',
        subject: 'Statistics',
        content: 'Concise comparison of Binomial, Poisson, Normal, and Exponential distributions with real-world intuition.',
        url: '',
        tags: ['statistics', 'probability'],
        visibility: 'public',
        isSample: true,
        createdAt: '2026-01-25T10:00:00.000Z',
        updatedAt: '2026-01-25T10:00:00.000Z'
      });

      workspaces[aaravId] = ws1;
    }

    const elenaId = 'demo-student-2';
    if (!users.some((u) => u.id === elenaId)) {
      users.push({
        id: elenaId,
        fullName: 'Elena Rostova',
        email: 'elena.sample@growthspace.demo',
        password: 'sample-only-locked',
        createdAt: '2025-09-08T08:00:00.000Z',
        isDemoAccount: true,
        isCommunityShowcase: true
      });
      const ws2 = createEmptyWorkspace({
        fullName: 'Elena Rostova',
        institution: 'Pacific College of Art & Design',
        major: 'B.Des Interaction Design',
        academicYear: 'Junior (Year 3)',
        includeSample: false
      });
      ws2.profile.isPublic = true;
      ws2.profile.headline = 'Interaction Design • Accessibility & Design Systems';
      ws2.profile.bio = 'Sample public portfolio showcasing student design projects and inclusive typography resources.';
      ws2.profile.skills = ['Figma', 'Design Systems', 'WCAG Accessibility', 'Prototyping'];
      ws2.profile.interests = ['Accessible UI', 'Editorial Design'];
      ws2.profile.location = 'Seattle, WA';

      ws2.achievements.push({
        id: 'pub_ach_2',
        title: 'Accessible Web Design Certification (Sample)',
        description: 'Completed practical audit coursework on keyboard navigation, colour contrast, and semantic landmarks.',
        category: 'Certification',
        date: '2026-03-19',
        organisation: 'Open Design Guild',
        documentId: '',
        semesterId: ws2.semesters[1].id,
        visibility: 'public',
        inPortfolio: true,
        isSample: true,
        createdAt: '2026-03-20T10:00:00.000Z'
      });

      ws2.projects.push({
        id: 'pub_prj_2',
        title: 'CalmNote — Low-Distraction Reading Kit (Sample)',
        description: 'Modular typography and spacing system tailored for neurodivergent university learners.',
        category: 'Design',
        startDate: '2026-01-12',
        completionDate: '2026-03-28',
        status: 'Completed',
        documentIds: [],
        achievementIds: ['pub_ach_2'],
        collaborators: ['Elena Rostova', 'Leo Park'],
        semesterId: ws2.semesters[1].id,
        visibility: 'public',
        inPortfolio: true,
        isSample: true,
        createdAt: '2026-01-12T10:00:00.000Z'
      });

      ws2.resources.push({
        id: 'pub_res_2',
        title: 'Readable Colour Contrast Pairings for Students (Sample)',
        type: 'Learning Resource',
        subject: 'Design',
        content: 'Practical guidelines for keeping WCAG AA contrast ratios above 4.5:1 while maintaining warm editorial palettes.',
        url: 'https://webaim.org/resources/contrastchecker/',
        tags: ['accessibility', 'ui', 'contrast'],
        visibility: 'public',
        isSample: true,
        createdAt: '2026-02-28T10:00:00.000Z',
        updatedAt: '2026-02-28T10:00:00.000Z'
      });

      workspaces[elenaId] = ws2;
    }

    saveUsers(users);
    saveWorkspaces(workspaces);
    localStorage.setItem(STORAGE_KEYS.SEEDED, '1');
  }

  /* ------------------------------------------------------------------------
     Growth Calculations (Authentic, strictly derived from real saved records)
     ------------------------------------------------------------------------ */
  /* ------------------------------------------------------------------------
     Shared Social Graph, Permissions & Notifications Store (gs_social_v1)
     ------------------------------------------------------------------------ */
  function getSocialStore() {
    const base = {
      follows: [],
      connectionRequests: [],
      reactions: {},
      comments: [],
      questions: [],
      collabInvites: [],
      feedbackRequests: [],
      feedbackItems: [],
      studyCircles: [],
      opportunities: [],
      notifications: [],
      blocks: [],
      reports: [],
      supportTickets: [],
      insights: {}
    };
    const raw = readJSON(STORAGE_KEYS.SOCIAL, null);
    if (!raw) return base;
    return { ...base, ...raw };
  }

  function saveSocialStore(store) {
    writeJSON(STORAGE_KEYS.SOCIAL, store);
  }

  function isUserBlocked(userA, userB) {
    if (!userA || !userB) return false;
    const s = getSocialStore();
    return (s.blocks || []).some((b) => (b.blockerId === userA && b.blockedId === userB) || (b.blockerId === userB && b.blockedId === userA));
  }

  function isFollowing(followerId, followingId) {
    if (!followerId || !followingId) return false;
    const s = getSocialStore();
    return (s.follows || []).some((f) => f.followerId === followerId && f.followingId === followingId);
  }

  function areConnected(userA, userB) {
    if (!userA || !userB || userA === userB) return false;
    const s = getSocialStore();
    return (s.connectionRequests || []).some(
      (r) => r.status === 'accepted' && ((r.fromId === userA && r.toId === userB) || (r.fromId === userB && r.toId === userA))
    );
  }

  function getConnectionStatus(viewerId, targetId) {
    if (!viewerId || !targetId || viewerId === targetId) return 'none';
    const s = getSocialStore();
    const req = (s.connectionRequests || []).find(
      (r) => r.status !== 'rejected' && ((r.fromId === viewerId && r.toId === targetId) || (r.fromId === targetId && r.toId === viewerId))
    );
    if (!req) return 'none';
    if (req.status === 'accepted') return 'connected';
    return req.fromId === viewerId ? 'pending_sent' : 'pending_received';
  }

  function getConnectedUserIds(userId) {
    const s = getSocialStore();
    const ids = new Set();
    (s.connectionRequests || []).forEach((r) => {
      if (r.status === 'accepted') {
        if (r.fromId === userId) ids.add(r.toId);
        if (r.toId === userId) ids.add(r.fromId);
      }
    });
    return Array.from(ids);
  }

  function getMutualConnections(userA, userB) {
    if (!userA || !userB || userA === userB) return [];
    const setA = new Set(getConnectedUserIds(userA));
    return getConnectedUserIds(userB).filter((id) => setA.has(id));
  }

  function canViewerAccess(ownerId, rawVisibility, viewerUser = null, simulatedRole = null) {
    const vis = normalizeVisibility(rawVisibility, 'only_me');
    // Privacy Preview simulation mode
    if (simulatedRole) {
      if (simulatedRole === 'self') return true;
      if (vis === 'only_me') return false;
      if (simulatedRole === 'everyone') return vis === 'everyone';
      if (simulatedRole === 'followers') return vis === 'everyone' || vis === 'followers';
      if (simulatedRole === 'connections') return vis === 'everyone' || vis === 'followers' || vis === 'connections';
      return false;
    }

    const viewerId = viewerUser ? viewerUser.id : null;
    if (viewerId && viewerId === ownerId) return true;
    if (viewerId && isUserBlocked(ownerId, viewerId)) return false;

    if (vis === 'only_me') return false;
    if (vis === 'everyone') return true;
    if (!viewerId) return false;
    // Recruiters only access 'everyone' content unless explicitly connected
    if (vis === 'followers') return isFollowing(viewerId, ownerId) || areConnected(viewerId, ownerId);
    if (vis === 'connections') return areConnected(viewerId, ownerId);
    return false;
  }

  function pushNotification({ recipientId, actorId, type, title, message, targetRoute = 'activity', targetKey = '', targetOwnerId = '', prefKey = '' }) {
    if (!recipientId || recipientId === actorId) return;
    if (actorId && isUserBlocked(recipientId, actorId)) return;

    const recipientWs = getWorkspace(recipientId);
    if (recipientWs && recipientWs.settings && prefKey && recipientWs.settings[prefKey] === false) {
      return;
    }

    const s = getSocialStore();
    // Deduplicate identical recent unread notification (e.g. repeated like toggle)
    const dup = (s.notifications || []).some(
      (n) => !n.read && n.recipientId === recipientId && n.actorId === actorId && n.type === type && n.targetKey === targetKey
    );
    if (dup) return;

    s.notifications.unshift({
      id: uid('notif'),
      recipientId,
      actorId: actorId || '',
      type,
      title,
      message,
      targetRoute,
      targetKey,
      targetOwnerId,
      read: false,
      createdAt: new Date().toISOString()
    });
    if (s.notifications.length > 250) s.notifications = s.notifications.slice(0, 250);
    saveSocialStore(s);
  }

  function getUserNotifications(userId) {
    const s = getSocialStore();
    return (s.notifications || []).filter((n) => n.recipientId === userId);
  }

  function getUnreadNotificationCount(userId) {
    return getUserNotifications(userId).filter((n) => !n.read).length;
  }

  function recordInsightView(ownerId, viewerId, kind) {
    if (!ownerId || ownerId === viewerId) return;
    const s = getSocialStore();
    s.insights = s.insights || {};
    const entry = s.insights[ownerId] || { profileViews: 0, projectViews: 0, resourceViews: 0 };
    if (kind === 'profile') entry.profileViews += 1;
    if (kind === 'project') entry.projectViews += 1;
    if (kind === 'resource') entry.resourceViews += 1;
    s.insights[ownerId] = entry;
    saveSocialStore(s);
  }

  // Ensure the interactive recruiter demo account exists on every startup.
  // This is separate from optional showcase seeding so existing browser data
  // or an earlier seed-version flag cannot leave the advertised demo login missing.
  function ensureDemoRecruiterAccount() {
    const users = getUsers();
    const workspaces = getWorkspaces();
    const demoEmail = 'recruiter.alex@techcorp.demo';
    let recruiter = users.find((u) => u.id === 'demo-recruiter' || String(u.email || '').toLowerCase() === demoEmail);
    let usersChanged = false;
    let workspacesChanged = false;

    if (!recruiter) {
      recruiter = {
        id: 'demo-recruiter',
        fullName: 'Alex Rivera',
        username: 'alex_rivera_talent',
        email: demoEmail,
        password: 'recruit2026',
        accountType: 'recruiter',
        createdAt: '2025-10-01T09:00:00.000Z',
        isDemoAccount: true
      };
      users.push(recruiter);
      usersChanged = true;
    }

    // Keep an existing account's password and profile untouched. Only repair
    // the account type if this exact built-in demo account was seeded incorrectly.
    if (recruiter.id === 'demo-recruiter' && recruiter.accountType !== 'recruiter') {
      recruiter.accountType = 'recruiter';
      usersChanged = true;
    }

    if (!workspaces[recruiter.id]) {
      workspaces[recruiter.id] = createEmptyWorkspace({
        fullName: recruiter.fullName || 'Alex Rivera',
        accountType: 'recruiter',
        company: 'TechCorp Campus Talent',
        recruiterRole: 'Early-Career Technical Recruiter',
        includeSample: false
      });
      workspaces[recruiter.id].recruiterSaved = ['demo-student-1'];
      workspaces[recruiter.id].recruiterNotes = {
        'demo-student-1': 'Strong civic data analytics portfolio and clean research documentation.'
      };
      workspacesChanged = true;
    }

    if (usersChanged) saveUsers(users);
    if (workspacesChanged) saveWorkspaces(workspaces);
  }

  function ensureEnhancedDemoSeedData() {
    if (localStorage.getItem(STORAGE_KEYS.SEEDED_V2)) return;

    const users = getUsers();
    const workspaces = getWorkspaces();

    // Add Demo Recruiter account non-destructively
    const recId = 'demo-recruiter';
    if (!users.some((u) => u.id === recId)) {
      users.push({
        id: recId,
        fullName: 'Alex Rivera',
        username: 'alex_rivera_talent',
        email: 'recruiter.alex@techcorp.demo',
        password: 'recruit2026',
        accountType: 'recruiter',
        createdAt: '2025-10-01T09:00:00.000Z',
        isDemoAccount: true
      });
      workspaces[recId] = createEmptyWorkspace({
        fullName: 'Alex Rivera',
        accountType: 'recruiter',
        company: 'TechCorp Campus Talent',
        recruiterRole: 'Early-Career Technical Recruiter',
        includeSample: false
      });
      workspaces[recId].recruiterSaved = ['demo-student-1'];
      workspaces[recId].recruiterNotes = {
        'demo-student-1': 'Strong civic data analytics portfolio and clean research documentation.'
      };
    }

    // Enrich showcase profiles (demo-student-1, demo-student-2) with techStack & skillEvidence without touching Maya's user edits
    if (workspaces['demo-student-1']) {
      const ws1 = hydrateWorkspaceRecord(workspaces['demo-student-1']);
      ws1.profile.username = 'aarav_nair';
      ws1.profile.visibility = 'everyone';
      ws1.profile.isPublic = true;
      if (ws1.projects[0]) {
        ws1.projects[0].techStack = ['Python', 'Pandas', 'SQL', 'Chart.js'];
        ws1.projects[0].githubUrl = 'https://github.com/example/transit-delay-explorer';
        ws1.projects[0].documentation = 'Includes data cleaning pipeline, GTFS schedule parser, and corridor latency charts.';
      }
      if (!ws1.skillEvidence.length) {
        ws1.skillEvidence.push(
          { id: uid('ske'), skill: 'Python', evidenceType: 'project', evidenceId: 'pub_prj_1', note: 'Built GTFS analysis pipeline' },
          { id: uid('ske'), skill: 'Statistics', evidenceType: 'resource', evidenceId: 'pub_res_1', note: 'Authored distribution reference guide' }
        );
      }
      workspaces['demo-student-1'] = ws1;
    }

    if (workspaces['demo-student-2']) {
      const ws2 = hydrateWorkspaceRecord(workspaces['demo-student-2']);
      ws2.profile.username = 'elena_rostova';
      ws2.profile.visibility = 'everyone';
      ws2.profile.isPublic = true;
      if (ws2.projects[0]) {
        ws2.projects[0].techStack = ['Figma', 'HTML5', 'CSS3', 'WCAG 2.2'];
        ws2.projects[0].demoUrl = 'https://example.com/calmnote-preview';
        ws2.projects[0].documentation = 'Typography scale, contrast-checked colour tokens, and keyboard focus patterns.';
      }
      if (!ws2.skillEvidence.length) {
        ws2.skillEvidence.push(
          { id: uid('ske'), skill: 'WCAG Accessibility', evidenceType: 'achievement', evidenceId: 'pub_ach_2', note: 'Verified through accessibility audit coursework' },
          { id: uid('ske'), skill: 'Design Systems', evidenceType: 'project', evidenceId: 'pub_prj_2', note: 'Created CalmNote UI token kit' }
        );
      }
      workspaces['demo-student-2'] = ws2;
    }

    saveUsers(users);
    saveWorkspaces(workspaces);

    // Seed sample Study Circles & Opportunity Hub items if empty
    const social = getSocialStore();
    if (!social.studyCircles.length) {
      social.studyCircles = [
        {
          id: 'circle_algo',
          name: 'Algorithms & Problem Solving Circle (Sample)',
          subject: 'Computer Science',
          description: 'Collaborative study group for data structures, graph algorithms, and coding interview intuition.',
          creatorId: 'demo-student-1',
          memberIds: ['demo-student-1', 'demo-maya'],
          posts: [
            {
              id: uid('cp'),
              authorId: 'demo-student-1',
              text: 'Welcome! Share your clean study sheets on BFS/DFS, dynamic programming, or time-complexity notes.',
              resourceTitle: 'Probability Distributions Cheat Sheet (Sample)',
              createdAt: '2026-03-10T12:00:00.000Z'
            }
          ],
          isSample: true
        },
        {
          id: 'circle_design',
          name: 'Accessible UI & Product Design Lab (Sample)',
          subject: 'Design & HCI',
          description: 'Peer critiques on readable typography, inclusive colour contrast, and student portfolio storytelling.',
          creatorId: 'demo-student-2',
          memberIds: ['demo-student-2'],
          posts: [
            {
              id: uid('cp'),
              authorId: 'demo-student-2',
              text: 'Drop your portfolio layouts or design system tokens if you want constructive accessibility feedback!',
              resourceTitle: '',
              createdAt: '2026-03-18T15:30:00.000Z'
            }
          ],
          isSample: true
        }
      ];
    }

    if (!social.opportunities.length) {
      social.opportunities = [
        {
          id: 'opp_1',
          title: 'Campus Civic Tech Summer Fellowship (Illustrative Sample)',
          type: 'Internship',
          organisation: 'Civic Data Initiative',
          deadline: '2026-05-15',
          status: 'Open (Sample)',
          source: 'Sample Demo Listing',
          sourceUrl: 'https://example.org/civic-fellowship',
          lastUpdated: '2026-04-01',
          description: 'Illustrative sample opportunity entry demonstrating how GrowthSpace tracks deadlines, status, and source attribution.',
          createdBy: 'demo-student-1',
          isSample: true
        },
        {
          id: 'opp_2',
          title: 'Student Sustainability Designathon (Illustrative Sample)',
          type: 'Hackathon',
          organisation: 'University Innovation Network',
          deadline: '2026-04-28',
          status: 'Open (Sample)',
          source: 'Sample Demo Listing',
          sourceUrl: 'https://example.org/designathon',
          lastUpdated: '2026-04-03',
          description: '48-hour student build challenge focused on campus energy efficiency and accessible mobile interfaces.',
          createdBy: 'demo-student-2',
          isSample: true
        },
        {
          id: 'opp_3',
          title: 'Undergraduate Open-Source Documentation Grant (Illustrative Sample)',
          type: 'Scholarship',
          organisation: 'Open Knowledge Guild',
          deadline: '2026-06-01',
          status: 'Upcoming (Sample)',
          source: 'Sample Demo Listing',
          sourceUrl: 'https://example.org/docs-grant',
          lastUpdated: '2026-04-05',
          description: 'Micro-grant supporting students writing clear tutorials and study guides for open educational tools.',
          createdBy: 'demo-student-1',
          isSample: true
        }
      ];
    }

    saveSocialStore(social);
    localStorage.setItem(STORAGE_KEYS.SEEDED_V2, '1');
  }

  function isSharedVisibility(v) {
    const norm = normalizeVisibility(v, 'only_me');
    return norm !== 'only_me';
  }

  function computeGrowthMetrics(ws) {
    const docs = ws.documents || [];
    const achievements = ws.achievements || [];
    const resources = ws.resources || [];
    const projects = ws.projects || [];
    const milestones = ws.milestones || [];

    const completedProjects = projects.filter((p) => p.status === 'Completed');
    const activeProjects = projects.filter((p) => p.status === 'In Progress');
    const planningProjects = projects.filter((p) => p.status === 'Planning');

    const publicCount =
      (isSharedVisibility(ws.profile.visibility) ? 1 : 0) +
      achievements.filter((a) => isSharedVisibility(a.visibility)).length +
      resources.filter((r) => isSharedVisibility(r.visibility)).length +
      projects.filter((p) => isSharedVisibility(p.visibility)).length +
      milestones.filter((m) => isSharedVisibility(m.visibility)).length;

    const learningPoints = docs.length * 5 + resources.length * 10;
    const achievementPoints = achievements.length * 25 + milestones.length * 10;
    const creationPoints = completedProjects.length * 35 + (activeProjects.length + planningProjects.length) * 15;
    const sharingPoints = publicCount * 10;

    const totalPoints = learningPoints + achievementPoints + creationPoints + sharingPoints;

    const levels = [
      { level: 1, name: 'Seed', min: 0, next: 50 },
      { level: 2, name: 'Explorer', min: 50, next: 125 },
      { level: 3, name: 'Builder', min: 125, next: 250 },
      { level: 4, name: 'Scholar', min: 250, next: 450 },
      { level: 5, name: 'Luminary', min: 450, next: 800 }
    ];

    let currentLevel = levels[0];
    for (const lvl of levels) {
      if (totalPoints >= lvl.min) currentLevel = lvl;
    }

    const span = Math.max(1, currentLevel.next - currentLevel.min);
    const levelProgress = currentLevel.level === 5 && totalPoints >= currentLevel.next
      ? 100
      : Math.min(100, Math.round(((totalPoints - currentLevel.min) / span) * 100));

    const badges = [
      {
        id: 'first-doc',
        title: 'First File Vaulted',
        dimension: 'Learning',
        desc: 'Upload at least 1 document to your Vault.',
        unlocked: docs.length >= 1,
        progress: `${Math.min(docs.length, 1)}/1 document`
      },
      {
        id: 'knowledge-keeper',
        title: 'Knowledge Keeper',
        dimension: 'Learning',
        desc: 'Create 3 or more study notes or learning resources.',
        unlocked: resources.length >= 3,
        progress: `${Math.min(resources.length, 3)}/3 resources`
      },
      {
        id: 'milestone-maker',
        title: 'Milestone Maker',
        dimension: 'Achievements',
        desc: 'Record 2 or more achievements or certifications.',
        unlocked: achievements.length >= 2,
        progress: `${Math.min(achievements.length, 2)}/2 achievements`
      },
      {
        id: 'project-finisher',
        title: 'Project Finisher',
        dimension: 'Creation',
        desc: 'Complete at least 1 project.',
        unlocked: completedProjects.length >= 1,
        progress: `${Math.min(completedProjects.length, 1)}/1 completed`
      },
      {
        id: 'open-contributor',
        title: 'Open Contributor',
        dimension: 'Sharing',
        desc: 'Explicitly publish at least 1 resource, project, achievement, or profile.',
        unlocked: publicCount >= 1,
        progress: `${Math.min(publicCount, 1)}/1 published`
      },
      {
        id: 'balanced-grower',
        title: 'Balanced Grower',
        dimension: 'Sharing',
        desc: 'Record activity across all 4 dimensions (Learning, Achievements, Creation, Sharing).',
        unlocked: learningPoints > 0 && achievementPoints > 0 && creationPoints > 0 && sharingPoints > 0,
        progress: `${[learningPoints, achievementPoints, creationPoints, sharingPoints].filter((x) => x > 0).length}/4 active`
      }
    ];

    const usedBytes = docs.reduce((sum, d) => sum + (Number(d.size) || 0), 0);
    const storagePct = Math.min(100, (usedBytes / LIMITS.MAX_TOTAL_BYTES) * 100);

    return {
      totalPoints,
      learningPoints,
      achievementPoints,
      creationPoints,
      sharingPoints,
      currentLevel,
      levelProgress,
      badges,
      unlockedBadgesCount: badges.filter((b) => b.unlocked).length,
      usedBytes,
      storagePct,
      counts: {
        docs: docs.length,
        resources: resources.length,
        achievements: achievements.length,
        projects: projects.length,
        completedProjects: completedProjects.length,
        activeProjects: activeProjects.length,
        publicItems: publicCount
      }
    };
  }

  function logActivity(ws, type, dimension, message) {
    if (!ws.activities) ws.activities = [];
    ws.activities.unshift({
      id: uid('act'),
      type,
      dimension,
      message,
      timestamp: new Date().toISOString(),
      read: false
    });
    if (ws.activities.length > 150) {
      ws.activities = ws.activities.slice(0, 150);
    }
  }

  /* ------------------------------------------------------------------------
     Authentication & Strict Sign-Out
     ------------------------------------------------------------------------ */
  function signOutAndReload() {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    try {
      window.history.replaceState(null, '', '#landing');
    } catch (e) {
      window.location.hash = '#landing';
    }
    window.location.reload();
  }

  function applyUserPreferences(ws) {
    if (!ws || !ws.settings) {
      // Logged-out/public pages use GrowthSpace Midnight by default.
      // A signed-in workspace can still select its own saved appearance below.
      document.body.setAttribute('data-theme', 'midnight');
      document.body.classList.remove('density-compact', 'reduced-motion');
      return;
    }
    const themeId = ws.settings.theme || 'classic';
    if (themeId === 'classic') {
      document.body.removeAttribute('data-theme');
    } else {
      document.body.setAttribute('data-theme', themeId);
    }
    document.body.classList.toggle('density-compact', ws.settings.density === 'compact');
    document.body.classList.toggle('reduced-motion', Boolean(ws.settings.reducedMotion));
  }

  /* ------------------------------------------------------------------------
     Router
     ------------------------------------------------------------------------ */
  function parseHash() {
    const raw = (window.location.hash || '#landing').replace(/^#/, '');
    const [route, param] = raw.split('/');
    return {
      route: route || 'landing',
      param: param || null
    };
  }

  function navigate(route, param = null) {
    const target = param ? `#${route}/${param}` : `#${route}`;
    if (window.location.hash === target) {
      renderCurrentRoute();
    } else {
      window.location.hash = target;
    }
  }

  function defaultHomeRouteForUser(user) {
    return user && user.accountType === 'recruiter' ? 'recruiter-dashboard' : 'dashboard';
  }

  function bindScrollReveals() {
    const els = document.querySelectorAll('.reveal-on-scroll');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || document.body.classList.contains('reduced-motion')) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach((el) => obs.observe(el));
  }

  function renderCurrentRoute() {
    const { route, param } = parseHash();
    const user = getCurrentUser();

    // Guard private routes strictly
    if (PRIVATE_ROUTES.has(route) && !user) {
      document.getElementById('workspace-shell').classList.add('hidden');
      document.getElementById('workspace-content').innerHTML = '';
      document.getElementById('public-shell').classList.remove('hidden');
      uiState.currentRoute = 'login';
      uiState.routeParam = null;
      try {
        window.history.replaceState(null, '', '#login');
      } catch (e) {
        window.location.hash = '#login';
      }
      applyUserPreferences(null);
      renderPublicShell('login', null, 'Please sign in to access your private GrowthSpace workspace.');
      return;
    }

    // Redirect signed-in user away from login/register to role dashboard
    if ((route === 'login' || route === 'register') && user) {
      navigate(defaultHomeRouteForUser(user));
      return;
    }

    // Strict role separation (Part 5 & Part 8)
    if (user && user.accountType === 'recruiter' && STUDENT_ROUTES.has(route) && route !== 'settings') {
      showToast('Recruiter accounts cannot access student workspace pages.', 'warning');
      navigate('recruiter-dashboard');
      return;
    }
    if (user && user.accountType !== 'recruiter' && RECRUITER_ROUTES.has(route) && route !== 'settings') {
      navigate('dashboard');
      return;
    }

    uiState.currentRoute = route;
    uiState.routeParam = param;

    if (PRIVATE_ROUTES.has(route) && user) {
      renderWorkspaceShell(route, user);
    } else if (route === 'explore' && user) {
      if (user.accountType === 'recruiter') {
        renderWorkspaceShell('recruiter-discover', user);
      } else {
        renderWorkspaceShell('explore', user);
      }
    } else if (PUBLIC_ROUTES.has(route)) {
      renderPublicShell(route, param);
    } else {
      renderPublicShell('landing', null);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ------------------------------------------------------------------------
     Public Shell & Pages
     ------------------------------------------------------------------------ */
  function renderPublicShell(route, param = null, authNotice = '') {
    const publicShell = document.getElementById('public-shell');
    const workspaceShell = document.getElementById('workspace-shell');
    workspaceShell.classList.add('hidden');
    document.getElementById('workspace-content').innerHTML = '';
    publicShell.classList.remove('hidden');

    // Login and registration are focused screens, separate from public Explore/footer content.
    document.body.classList.toggle('auth-route', route === 'login' || route === 'register');

    const user = getCurrentUser();
    applyUserPreferences(user ? getWorkspace(user.id) : null);
    const headerActions = document.getElementById('public-header-actions');
    const mobileActions = document.getElementById('mobile-auth-actions');

    if (user) {
      const homeRoute = defaultHomeRouteForUser(user);
      headerActions.innerHTML = `
        <a href="#${homeRoute}" class="btn btn-primary" data-route="${homeRoute}">Open Workspace</a>
        <button type="button" class="btn btn-outline sign-out-trigger">Sign Out</button>
      `;
      mobileActions.innerHTML = `
        <a href="#${homeRoute}" class="btn btn-primary btn-full" data-route="${homeRoute}">Open Workspace</a>
        <button type="button" class="btn btn-outline btn-full sign-out-trigger">Sign Out</button>
      `;
    } else {
      headerActions.innerHTML = `
        <a href="#login" class="btn btn-ghost" data-route="login">Login</a>
        <a href="#register" class="btn btn-primary" data-route="register">Get Started</a>
      `;
      mobileActions.innerHTML = `
        <a href="#login" class="btn btn-outline btn-full" data-route="login">Login</a>
        <a href="#register" class="btn btn-primary btn-full" data-route="register">Get Started</a>
      `;
    }

    document.querySelectorAll('.pub-nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.route === route);
    });

    // Close mobile drawer on route change
    document.getElementById('public-mobile-menu').classList.add('hidden');

    const main = document.getElementById('public-main');
    if (route === 'landing') renderLandingPage(main);
    else if (route === 'features') renderFeaturesPage(main);
    else if (route === 'explore') renderExplorePage(main, false);
    else if (route === 'about') renderAboutPage(main);
    else if (route === 'login') renderLoginPage(main, authNotice);
    else if (route === 'register') renderRegisterPage(main);
    else if (route === 'public-profile') renderPublicProfilePage(main, param || 'demo-student-1');
    else renderLandingPage(main);

    bindLogoFallbacks();
  }

  function renderLandingPage(container) {
    container.innerHTML = `
      <section class="hero-section">
        <div class="container hero-grid">
          <div>
            <div class="hero-pill">
              <span class="dot dot-sharing" style="margin:0;"></span>
              <span>Unified Digital Growth Platform for College Students</span>
            </div>
            <h1 class="hero-title">Everything You've Learned. Everything You've Achieved. <span>One Space to Grow.</span></h1>
            <p class="hero-tagline">Your Digital World, Beautifully Organised.</p>
            <p class="hero-desc">
              GrowthSpace brings together your personal Vault, study notes, achievements, collaborative projects, semester-wise Growth Journey, and curated Portfolio—helping you turn everyday learning into meaningful progress.
            </p>
            <div class="hero-cta">
              <a href="#register" class="btn btn-primary btn-lg">Create Your GrowthSpace</a>
              <a href="#explore" class="btn btn-outline btn-lg">Explore GrowthSpace</a>
              <a href="#login" class="btn btn-ghost btn-lg">Login</a>
            </div>
            <div class="hero-trust">
              <span><strong style="color:var(--indigo);">Granular Privacy Controls</strong> &bull; Only Me, Followers, Connections, Everyone</span>
              <span><strong style="color:var(--indigo);">Student &amp; Recruiter Accounts</strong> &bull; Role-based discovery</span>
            </div>
          </div>

          <div class="dashboard-preview-frame" aria-label="Student Dashboard Preview">
            <div class="preview-topbar">
              <div class="preview-dots"><span></span><span></span><span></span></div>
              <span>GrowthSpace &bull; Student Growth Journey</span>
              <span class="badge" style="background:rgba(255,255,255,0.16); color:#fff;">Semester-Wise Timeline</span>
            </div>
            <div class="preview-body">
              <div class="preview-stats">
                <div class="preview-stat-box">
                  <div class="preview-stat-label">Vault &amp; Collections</div>
                  <div class="preview-stat-val">IndexedDB Ready</div>
                </div>
                <div class="preview-stat-box">
                  <div class="preview-stat-label">Skill Evidence</div>
                  <div class="preview-stat-val">Linked Records</div>
                </div>
                <div class="preview-stat-box">
                  <div class="preview-stat-label">Team Projects</div>
                  <div class="preview-stat-val">Collaborative</div>
                </div>
                <div class="preview-stat-box">
                  <div class="preview-stat-label">Portfolio &amp; Resume</div>
                  <div class="preview-stat-val" style="color:var(--dim-creation);">Exportable</div>
                </div>
              </div>
              <div class="preview-dims">
                <div class="preview-dim-row">
                  <span><span class="dot dot-learning"></span>Learning</span>
                  <div class="progress-track progress-track-sm"><div class="progress-fill" style="width:78%; background:var(--dim-learning);"></div></div>
                  <span>78%</span>
                </div>
                <div class="preview-dim-row">
                  <span><span class="dot dot-achievements"></span>Achievements</span>
                  <div class="progress-track progress-track-sm"><div class="progress-fill" style="width:66%; background:var(--dim-achievements);"></div></div>
                  <span>66%</span>
                </div>
                <div class="preview-dim-row">
                  <span><span class="dot dot-creation"></span>Creation</span>
                  <div class="progress-track progress-track-sm"><div class="progress-fill" style="width:84%; background:var(--dim-creation);"></div></div>
                  <span>84%</span>
                </div>
                <div class="preview-dim-row">
                  <span><span class="dot dot-sharing"></span>Sharing</span>
                  <div class="progress-track progress-track-sm"><div class="progress-fill" style="width:52%; background:var(--dim-sharing);"></div></div>
                  <span>52%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section-block section-surface reveal-on-scroll">
        <div class="container">
          <div class="section-heading">
            <span class="section-kicker">Four Dimensions Storytelling</span>
            <h2>Every Stage of Student Growth, Connected</h2>
            <p>More than a file folder or social feed—GrowthSpace connects four permanent dimensions across every semester.</p>
          </div>
          <div class="dimensions-grid">
            <div class="card card-hover dimension-card dim-learning">
              <div class="dim-icon-box">${ICONS.resources}</div>
              <h3>Learning</h3>
              <p>Store private academic files in your Vault, write study notes, join Study Circles, and save community resources with full attribution.</p>
            </div>
            <div class="card card-hover dimension-card dim-achievements">
              <div class="dim-icon-box">${ICONS.achievements}</div>
              <h3>Achievements</h3>
              <p>Preserve academic honours, hackathons, certifications, and internships with evidence—and generate Share Studio cards.</p>
            </div>
            <div class="card card-hover dimension-card dim-creation">
              <div class="dim-icon-box">${ICONS.projects}</div>
              <h3>Creation</h3>
              <p>Build solo or collaborative team projects, invite peers, track individual contributions, and request constructive feedback.</p>
            </div>
            <div class="card card-hover dimension-card dim-sharing">
              <div class="dim-icon-box">${ICONS.shared}</div>
              <h3>Sharing</h3>
              <p>Choose Only Me, Followers, Connections, or Everyone per item—and present a curated Portfolio &amp; Resume built from real records.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section-block reveal-on-scroll">
        <div class="container">
          <div class="section-heading">
            <span class="section-kicker">One Connected Experience</span>
            <h2>Six Core Pillars Working Together</h2>
            <p>Each update flows seamlessly into the next—nothing sits isolated.</p>
          </div>
          <div class="connected-flow">
            <div class="card card-hover">
              <span class="badge badge-learning mb-1">1. Vault</span>
              <h3>Private Document Vault</h3>
              <p>Keep PDFs, lab reports, certificates, and personal collections safe and private by default.</p>
            </div>
            <div class="card card-hover">
              <span class="badge badge-learning mb-1">2. Notes &amp; Resources</span>
              <h3>Structured Knowledge</h3>
              <p>Organise study notes by subject, publish guides selectively, and save peer resources with attribution.</p>
            </div>
            <div class="card card-hover">
              <span class="badge badge-achievements mb-1">3. Achievements</span>
              <h3>Verified Milestones</h3>
              <p>Record competitions, workshops, and awards linked directly to supporting Vault evidence.</p>
            </div>
            <div class="card card-hover">
              <span class="badge badge-creation mb-1">4. Projects</span>
              <h3>Collaborative Builds</h3>
              <p>Track tech stacks, GitHub/demo links, team roles, contributions, and peer feedback.</p>
            </div>
            <div class="card card-hover">
              <span class="badge badge-violet mb-1">5. Growth Journey</span>
              <h3>Semester-Wise Timeline</h3>
              <p>Visualise personal growth reports and compare semesters over time without competitive leaderboards.</p>
            </div>
            <div class="card card-hover">
              <span class="badge badge-sharing mb-1">6. Portfolio</span>
              <h3>Curated Portfolio &amp; Resume</h3>
              <p>Curate your best work, map Skill Evidence, preview privacy levels, and export a tailored resume.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section-block section-surface reveal-on-scroll">
        <div class="container">
          <div class="section-heading">
            <span class="section-kicker">Illustrative Student Portfolio Showcase</span>
            <h2>See How Students Present Real Growth</h2>
            <p>These illustrative sample profiles demonstrate how GrowthSpace turns saved projects, notes, and milestones into a clear portfolio.</p>
          </div>
          <div class="cards-grid-2">
            <div class="card card-hover">
              <div class="flex-between mb-1">
                <div>
                  <h3 style="margin-bottom:0.15rem;">Aarav Nair</h3>
                  <div class="text-muted text-sm">B.S. Data Science &bull; Metro Institute of Technology</div>
                </div>
                <span class="badge badge-sample">Illustrative Sample</span>
              </div>
              <p class="text-sm">Focuses on civic analytics, probability study guides, and documented Python/SQL research projects.</p>
              <div class="flex-center mb-2">
                <span class="badge badge-creation">Transit Delay Pattern Explorer</span>
                <span class="badge badge-achievements">Data Ethics Fellowship</span>
              </div>
              <a href="#public-profile/demo-student-1" class="btn btn-outline btn-sm">View Sample Portfolio</a>
            </div>
            <div class="card card-hover">
              <div class="flex-between mb-1">
                <div>
                  <h3 style="margin-bottom:0.15rem;">Elena Rostova</h3>
                  <div class="text-muted text-sm">B.Des Interaction Design &bull; Pacific College of Art &amp; Design</div>
                </div>
                <span class="badge badge-sample">Illustrative Sample</span>
              </div>
              <p class="text-sm">Documents WCAG accessibility systems, inclusive typography kits, and design critiques.</p>
              <div class="flex-center mb-2">
                <span class="badge badge-creation">CalmNote Reading Kit</span>
                <span class="badge badge-achievements">Accessible Design Cert</span>
              </div>
              <a href="#public-profile/demo-student-2" class="btn btn-outline btn-sm">View Sample Portfolio</a>
            </div>
          </div>
        </div>
      </section>

      <section class="section-block reveal-on-scroll">
        <div class="container">
          <div class="card card-lavender" style="padding:2.2rem;">
            <div class="cards-grid-2" style="align-items:center;">
              <div>
                <span class="section-kicker">About GrowthSpace</span>
                <h2>Authentic Progress Over Vanity Metrics</h2>
                <p>College growth happens gradually across courses, side projects, internships, and study circles. GrowthSpace gives students one structured space to preserve that work privately, reflect semester by semester, and share thoughtfully with peers or recruiters.</p>
                <a href="#about" class="btn btn-outline">Read More About GrowthSpace</a>
              </div>
              <div class="cards-grid-2">
                <div class="card">
                  <h4 style="margin-bottom:0.35rem;">Your Privacy, Your Rules</h4>
                  <p class="text-sm" style="margin:0;">Vault files remain private by default. Individual items choose Only Me, Followers, Connections, or Everyone.</p>
                </div>
                <div class="card">
                  <h4 style="margin-bottom:0.35rem;">Evidence-Backed</h4>
                  <p class="text-sm" style="margin:0;">Skill Evidence, Growth Reports, and Resumes pull strictly from your actual saved records.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section-block section-surface reveal-on-scroll">
        <div class="container" style="text-align:center; max-width:700px;">
          <span class="section-kicker">Ready to Begin</span>
          <h2 style="font-size:clamp(1.7rem, 3vw, 2.3rem); margin-bottom:0.75rem;">Your growth deserves a space of its own.</h2>
          <p class="mb-2">Start organising your academic documents, building collaborative projects, and mapping your semester-wise journey today.</p>
          <div class="flex-center" style="justify-content:center;">
            <a href="#register" class="btn btn-primary btn-lg">Create Your GrowthSpace</a>
            <a href="#explore" class="btn btn-outline btn-lg">Explore GrowthSpace</a>
          </div>
        </div>
      </section>
    `;
    bindScrollReveals();
  }

  function renderFeaturesPage(container) {
    container.innerHTML = `
      <section class="section-block">
        <div class="container">
          <div class="section-heading">
            <span class="section-kicker">Platform Capabilities</span>
            <h2>Every Tool You Need in One Cohesive Workspace</h2>
            <p>GrowthSpace eliminates scattered folders, forgotten certificates, and disconnected note apps.</p>
          </div>
          <div class="features-grid">
            <div class="card">
              <h3>Unified Vault &amp; Documents</h3>
              <p>Vault and Documents read from the exact same IndexedDB-backed document store. Create folders, rename, move, filter, sort, preview, and download smoothly.</p>
            </div>
            <div class="card">
              <h3>Authentic Growth Levels</h3>
              <p>No fabricated metrics. Every statistic on your dashboard, badge requirement, and My Story paragraph derives strictly from saved records.</p>
            </div>
            <div class="card">
              <h3>Privacy by Default</h3>
              <p>Every newly created achievement, note, project, and student profile starts as <strong>Private</strong>. Only explicitly published records appear publicly.</p>
            </div>
            <div class="card">
              <h3>Curated Portfolio</h3>
              <p>Choose which achievements and projects appear in your portfolio layout, with print-ready formatting and instant public preview.</p>
            </div>
            <div class="card">
              <h3>Activity Timeline</h3>
              <p>Automatic activity logging across uploads, edits, project milestones, and profile updates keeps a clear chronological audit trail.</p>
            </div>
            <div class="card">
              <h3>Public Explore &amp; Profiles</h3>
              <p>Browse publicly shared student resources, projects, and portfolios—and immediately remove any item by switching it back to Private.</p>
            </div>
          </div>
          <div class="mt-3" style="text-align:center;">
            <a href="#register" class="btn btn-primary btn-lg">Create Demo Account</a>
            <a href="#login" class="btn btn-outline btn-lg" style="margin-left:0.5rem;">Sign In</a>
          </div>
        </div>
      </section>
    `;
  }

  function renderAboutPage(container) {
    container.innerHTML = `
      <section class="section-block">
        <div class="container" style="max-width:860px;">
          <div class="section-heading">
            <span class="section-kicker">About GrowthSpace</span>
            <h2>Your Digital World, Beautifully Organised.</h2>
            <p>Designed around the principle that a student's growth deserves more than a generic cloud folder.</p>
          </div>
          <div class="card mb-2">
            <h3>Our Philosophy</h3>
            <p>Students collect valuable work across dozens of places—PDFs on laptops, certificates in emails, notes in notebooks, and code in repositories. GrowthSpace unifies these into four permanent dimensions: <strong>Learning</strong>, <strong>Achievements</strong>, <strong>Creation</strong>, and <strong>Sharing</strong>.</p>
            <p style="margin-bottom:0;">Instead of chasing vanity metrics, GrowthSpace encourages intentional reflection: organising real evidence, connecting milestones to semesters, and sharing thoughtfully.</p>
          </div>
          <div class="cards-grid-2">
            <div class="card">
              <h3>Privacy First</h3>
              <p style="margin-bottom:0;">All records and profiles are private by default. Nothing is exposed on Explore or Public Profiles unless you explicitly switch its visibility to Public—and switching back to Private removes it immediately.</p>
            </div>
            <div class="card">
              <h3>Browser Demonstration Architecture</h3>
              <p style="margin-bottom:0;">This web application runs entirely in your browser using <code>localStorage</code> for structured records and <code>IndexedDB</code> for binary files (up to 500 MB demo quota). It does not sync to a remote server and is built as a complete front-end demonstration.</p>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderLoginPage(container, notice = '') {
    container.innerHTML = `
      <section class="auth-section">
        <div class="container">
          <div class="card auth-card">
            <div class="auth-brand-top">
              <img src="assets/logo.png" alt="GrowthSpace Logo" class="brand-logo" />
              <span class="brand-fallback" aria-hidden="true"><span class="brand-mark">GS</span></span>
              <h2 class="mt-2">Welcome Back to GrowthSpace</h2>
              <p class="text-muted" style="margin:0;">Sign in as a College Student or Recruiter</p>
            </div>

            ${notice ? `<div class="badge badge-coral mb-2" style="width:100%; justify-content:center; padding:0.6rem;">${escapeHtml(notice)}</div>` : ''}

            <div class="auth-demo-box">
              <strong>Front-End Demo Mode:</strong> Authentication &amp; data persist locally in your browser (not a production backend).
              <div class="mt-1 flex-between">
                <span>Student: <code>maya.lin@university.edu</code> / <code>growth2026</code></span>
                <button type="button" id="fill-demo-login" class="btn btn-outline btn-sm">Demo Student</button>
              </div>
              <div class="mt-1 flex-between">
                <span>Recruiter: <code>recruiter.alex@techcorp.demo</code> / <code>recruit2026</code></span>
                <button type="button" id="fill-recruiter-login" class="btn btn-outline btn-sm">Demo Recruiter</button>
              </div>
            </div>

            <form id="login-form" novalidate>
              <div class="form-group">
                <label class="form-label" for="login-email">Email Address</label>
                <input id="login-email" type="email" class="form-control" required placeholder="student@university.edu" autocomplete="email" />
              </div>
              <div class="form-group">
                <label class="form-label" for="login-password">Password</label>
                <input id="login-password" type="password" class="form-control" required placeholder="Enter your password" autocomplete="current-password" />
              </div>
              <div id="login-error" class="text-sm mb-2 hidden" style="color:#B9382C; font-weight:600;"></div>
              <button type="submit" class="btn btn-primary btn-full btn-lg">Sign In</button>
            </form>

            <p class="text-sm mt-2" style="text-align:center; margin-bottom:0;">
              New to GrowthSpace? <a href="#register" class="fw-600">Create a demo account</a>
            </p>
          </div>
        </div>
      </section>
    `;

    document.getElementById('fill-demo-login').addEventListener('click', () => {
      document.getElementById('login-email').value = 'maya.lin@university.edu';
      document.getElementById('login-password').value = 'growth2026';
    });

    document.getElementById('fill-recruiter-login').addEventListener('click', () => {
      document.getElementById('login-email').value = 'recruiter.alex@techcorp.demo';
      document.getElementById('login-password').value = 'recruit2026';
    });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value.trim().toLowerCase();
      const password = document.getElementById('login-password').value;
      const errEl = document.getElementById('login-error');

      const users = getUsers();
      const match = users.find((u) => u.email.toLowerCase() === email && u.password === password && !u.isCommunityShowcase);
      if (!match) {
        errEl.textContent = 'Invalid email or password. Try a demo account or register a new profile.';
        errEl.classList.remove('hidden');
        return;
      }

      errEl.classList.add('hidden');
      writeJSON(STORAGE_KEYS.SESSION, {
        userId: match.id,
        email: match.email,
        loggedInAt: new Date().toISOString()
      });

      const ws = getWorkspace(match.id);
      if (ws && ws.documents) {
        await seedSampleBlobsForDocuments(ws.documents);
      }

      showToast(`Welcome back, ${match.fullName}!`, 'success');
      navigate(defaultHomeRouteForUser(match));
    });
  }

  function renderRegisterPage(container) {
    container.innerHTML = `
      <section class="auth-section">
        <div class="container">
          <div class="card auth-card" style="max-width:580px;">
            <div class="auth-brand-top">
              <img src="assets/logo.png" alt="GrowthSpace Logo" class="brand-logo" />
              <span class="brand-fallback" aria-hidden="true"><span class="brand-mark">GS</span></span>
              <h2 class="mt-2">Create Your GrowthSpace</h2>
              <p class="text-muted" style="margin:0;">Choose your account type &bull; Browser demo persistence</p>
            </div>

            <form id="register-form" novalidate>
              <div class="form-group">
                <label class="form-label">Account Type *</label>
                <div class="role-picker" role="radiogroup" aria-label="Account Type">
                  <button type="button" class="role-option active" data-role-pick="student" aria-pressed="true">
                    <div class="role-option-title">College Student</div>
                    <div class="role-option-desc">Vault, notes, projects, Growth Journey, portfolio &amp; communities</div>
                  </button>
                  <button type="button" class="role-option" data-role-pick="recruiter" aria-pressed="false">
                    <div class="role-option-title">Recruiter</div>
                    <div class="role-option-desc">Discover students, search skills, view public portfolios &amp; save candidates</div>
                  </button>
                </div>
                <input type="hidden" id="reg-account-type" value="student" />
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="reg-name">Full Name *</label>
                  <input id="reg-name" type="text" class="form-control" required placeholder="e.g., Jordan Alvarez" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-username">Username</label>
                  <input id="reg-username" type="text" class="form-control" placeholder="e.g., jordan_alvarez" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="reg-email">Email Address *</label>
                  <input id="reg-email" type="email" class="form-control" required placeholder="jordan@university.edu" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-password">Password *</label>
                  <input id="reg-password" type="password" class="form-control" required minlength="6" placeholder="Min. 6 characters" />
                </div>
              </div>

              <div id="reg-student-fields">
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="reg-institution">College / University</label>
                    <input id="reg-institution" type="text" class="form-control" placeholder="e.g., State University" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-major">Department / Major</label>
                    <input id="reg-major" type="text" class="form-control" placeholder="e.g., Computer Engineering" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-year">Academic Level / Year</label>
                  <select id="reg-year" class="form-control">
                    <option value="Freshman (Year 1)" selected>Freshman (Year 1)</option>
                    <option value="Sophomore (Year 2)">Sophomore (Year 2)</option>
                    <option value="Junior (Year 3)">Junior (Year 3)</option>
                    <option value="Senior (Year 4)">Senior (Year 4)</option>
                    <option value="Graduate / Postgraduate">Graduate / Postgraduate</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="checkbox-inline">
                    <input type="checkbox" id="reg-sample-data" />
                    <span>Include clearly-labeled sample starter records to explore features</span>
                  </label>
                </div>
              </div>

              <div id="reg-recruiter-fields" class="hidden">
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="reg-company">Company / Organisation *</label>
                    <input id="reg-company" type="text" class="form-control" placeholder="e.g., Acme Labs" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-recruiter-role">Hiring Role / Title</label>
                    <input id="reg-recruiter-role" type="text" class="form-control" placeholder="e.g., Campus Recruiter" />
                  </div>
                </div>
              </div>

              <div id="register-error" class="text-sm mb-2 hidden" style="color:#B9382C; font-weight:600;"></div>
              <button type="submit" class="btn btn-primary btn-full btn-lg">Create Account</button>
            </form>

            <p class="text-sm mt-2" style="text-align:center; margin-bottom:0;">
              Already have an account? <a href="#login" class="fw-600">Sign in</a>
            </p>
          </div>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-role-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const role = btn.dataset.rolePick;
        document.getElementById('reg-account-type').value = role;
        container.querySelectorAll('[data-role-pick]').forEach((b) => {
          const active = b.dataset.rolePick === role;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        document.getElementById('reg-student-fields').classList.toggle('hidden', role !== 'student');
        document.getElementById('reg-recruiter-fields').classList.toggle('hidden', role !== 'recruiter');
      });
    });

    document.getElementById('register-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const accountType = document.getElementById('reg-account-type').value === 'recruiter' ? 'recruiter' : 'student';
      const fullName = document.getElementById('reg-name').value.trim();
      const rawUsername = document.getElementById('reg-username').value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      const email = document.getElementById('reg-email').value.trim().toLowerCase();
      const password = document.getElementById('reg-password').value;
      const institution = document.getElementById('reg-institution').value.trim();
      const major = document.getElementById('reg-major').value.trim();
      const academicYear = document.getElementById('reg-year').value;
      const company = document.getElementById('reg-company').value.trim();
      const recruiterRole = document.getElementById('reg-recruiter-role').value.trim();
      const includeSample = accountType === 'student' && document.getElementById('reg-sample-data').checked;
      const errEl = document.getElementById('register-error');

      if (!fullName || !email || password.length < 6) {
        errEl.textContent = 'Please enter your full name, a valid email address, and a password of at least 6 characters.';
        errEl.classList.remove('hidden');
        return;
      }
      if (accountType === 'recruiter' && !company) {
        errEl.textContent = 'Please enter your company or organisation name for a Recruiter account.';
        errEl.classList.remove('hidden');
        return;
      }

      const users = getUsers();
      if (users.some((u) => u.email.toLowerCase() === email)) {
        errEl.textContent = 'An account with this email already exists. Please sign in instead.';
        errEl.classList.remove('hidden');
        return;
      }

      const newId = uid(accountType === 'recruiter' ? 'rec' : 'stu');
      const username = rawUsername || `${fullName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${newId.slice(-4)}`;

      const newUser = {
        id: newId,
        fullName,
        username,
        email,
        password,
        accountType,
        createdAt: new Date().toISOString(),
        isDemoAccount: true
      };

      const newWs = createEmptyWorkspace({
        fullName,
        username,
        accountType,
        institution,
        major,
        academicYear,
        company,
        recruiterRole,
        includeSample
      });

      users.push(newUser);
      saveUsers(users);
      const workspaces = getWorkspaces();
      workspaces[newUser.id] = newWs;
      saveWorkspaces(workspaces);

      if (includeSample && newWs.documents.length) {
        await seedSampleBlobsForDocuments(newWs.documents);
      }

      writeJSON(STORAGE_KEYS.SESSION, {
        userId: newUser.id,
        email: newUser.email,
        loggedInAt: new Date().toISOString()
      });

      showToast(
        accountType === 'recruiter'
          ? 'Recruiter account created! Discover public student portfolios.'
          : 'Workspace created! Your Vault remains private by default.',
        'success'
      );
      navigate(defaultHomeRouteForUser(newUser));
    });
  }

  /* ------------------------------------------------------------------------
     Public Data Aggregator (Enforces strict privacy-by-default)
     ------------------------------------------------------------------------ */
  function collectPublicDirectory() {
    const users = getUsers();
    const workspaces = getWorkspaces();
    const publicProfiles = [];
    const publicItems = [];

    for (const u of users) {
      const ws = workspaces[u.id];
      if (!ws || !ws.profile) continue;

      const pubAchievements = (ws.achievements || []).filter((a) => normalizeVisibility(a.visibility, 'only_me') === 'everyone');
      const pubProjects = (ws.projects || []).filter((p) => normalizeVisibility(p.visibility, 'only_me') === 'everyone');
      const pubResources = (ws.resources || []).filter((r) => normalizeVisibility(r.visibility, 'only_me') === 'everyone');
      const pubPortfolioCount =
        pubAchievements.filter((a) => a.inPortfolio).length +
        pubProjects.filter((p) => p.inPortfolio).length;

      if (ws.profile.isPublic === true && normalizeVisibility(ws.profile.visibility, 'everyone') === 'everyone') {
        publicProfiles.push({
          userId: u.id,
          profile: ws.profile,
          isSample: Boolean(u.isCommunityShowcase),
          pubCounts: {
            achievements: pubAchievements.length,
            projects: pubProjects.length,
            resources: pubResources.length,
            portfolio: pubPortfolioCount
          }
        });
      }

      for (const r of pubResources) {
        publicItems.push({
          kind: 'resource',
          key: `${u.id}:res:${r.id}`,
          ownerId: u.id,
          ownerName: ws.profile.fullName,
          ownerPublic: ws.profile.isPublic === true,
          title: r.title,
          subtitle: `${r.type} • ${r.subject}`,
          description: r.content,
          url: r.url || '',
          category: r.subject || r.type,
          date: r.createdAt,
          tags: r.tags || [],
          isSample: Boolean(r.isSample)
        });
      }

      for (const p of pubProjects) {
        publicItems.push({
          kind: 'project',
          key: `${u.id}:prj:${p.id}`,
          ownerId: u.id,
          ownerName: ws.profile.fullName,
          ownerPublic: ws.profile.isPublic === true,
          title: p.title,
          subtitle: `${p.category} • ${p.status}`,
          description: p.description,
          category: p.category,
          date: p.completionDate || p.startDate || p.createdAt,
          inPortfolio: Boolean(p.inPortfolio),
          isSample: Boolean(p.isSample)
        });
      }

      for (const a of pubAchievements) {
        publicItems.push({
          kind: 'achievement',
          key: `${u.id}:ach:${a.id}`,
          ownerId: u.id,
          ownerName: ws.profile.fullName,
          ownerPublic: ws.profile.isPublic === true,
          title: a.title,
          subtitle: `${a.category} • ${a.organisation}`,
          description: a.description,
          category: a.category,
          date: a.date || a.createdAt,
          inPortfolio: Boolean(a.inPortfolio),
          isSample: Boolean(a.isSample)
        });
      }
    }

    return { publicProfiles, publicItems };
  }

  /* ------------------------------------------------------------------------
     Explore Page (Public & Workspace Unified)
     ------------------------------------------------------------------------ */
  function renderExplorePage(container, insideWorkspace = false) {
    const { publicProfiles, publicItems } = collectPublicDirectory();
    const currentUser = getCurrentUser();
    const currentWs = currentUser ? getWorkspace(currentUser.id) : null;
    const bookmarks = new Set(currentWs ? (currentWs.bookmarks || []) : []);

    const categories = Array.from(new Set(publicItems.map((i) => i.category).filter(Boolean))).sort();

    const q = uiState.exploreSearch.trim().toLowerCase();
    const tab = uiState.exploreTab;
    const cat = uiState.exploreCategory;

    const filteredItems = publicItems.filter((item) => {
      if (tab === 'resources' && item.kind !== 'resource') return false;
      if (tab === 'projects' && item.kind !== 'project') return false;
      if (tab === 'achievements' && item.kind !== 'achievement') return false;
      if (tab === 'portfolios' && !item.inPortfolio) return false;
      if (tab === 'profiles') return false;
      if (cat !== 'all' && item.category !== cat) return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${item.subtitle} ${item.ownerName} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const filteredProfiles = publicProfiles.filter((entry) => {
      if (tab !== 'all' && tab !== 'profiles' && tab !== 'portfolios') return false;
      if (!q) return true;
      const p = entry.profile;
      const hay = `${p.fullName} ${p.headline} ${p.institution} ${p.major} ${(p.skills || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });

    const wrapStart = insideWorkspace ? '' : '<section class="section-block"><div class="container">';
    const wrapEnd = insideWorkspace ? '' : '</div></section>';

    container.innerHTML = `
      ${wrapStart}
        <div class="${insideWorkspace ? '' : 'section-heading'}" style="${insideWorkspace ? 'margin-bottom:1.35rem;' : ''}">
          ${insideWorkspace ? '' : '<span class="section-kicker">Community &amp; Open Knowledge</span>'}
          <h2>Explore Public Student Work</h2>
          <p class="text-muted">Only items and profiles explicitly published by students appear here. Private records are never shown.</p>
        </div>

        <div class="page-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              ${ICONS.search}
              <input type="search" id="explore-search-input" class="form-control" placeholder="Search public resources, projects, students..." value="${escapeHtml(uiState.exploreSearch)}" />
            </div>
            <select id="explore-category-select" class="form-control">
              <option value="all">All Categories / Subjects</option>
              ${categories.map((c) => `<option value="${escapeHtml(c)}" ${cat === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>

          <div class="pill-tabs" role="tablist">
            ${[
              ['all', 'All'],
              ['resources', 'Resources'],
              ['projects', 'Projects'],
              ['achievements', 'Achievements'],
              ['portfolios', 'Portfolios'],
              ['profiles', 'Profiles']
            ].map(([val, label]) => `<button type="button" class="pill-tab ${tab === val ? 'active' : ''}" data-explore-tab="${val}">${label}</button>`).join('')}
          </div>
        </div>

        ${filteredProfiles.length ? `
          <h3 class="mb-1" style="font-size:1.05rem;">Public Student Profiles &amp; Portfolios (${filteredProfiles.length})</h3>
          <div class="cards-grid-3 mb-3">
            ${filteredProfiles.map(({ userId, profile, isSample, pubCounts }) => `
              <div class="card card-hover">
                <div class="flex-between mb-1">
                  <div class="flex-center">
                    <div class="avatar">${profile.avatarDataUrl ? `<img src="${escapeHtml(profile.avatarDataUrl)}" alt="${escapeHtml(profile.fullName)}" />` : escapeHtml(getInitials(profile.fullName))}</div>
                    <div>
                      <div class="fw-600" style="color:var(--indigo);">${escapeHtml(profile.fullName)}</div>
                      <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(profile.major || profile.institution || 'Student')}</div>
                    </div>
                  </div>
                  ${isSample ? '<span class="badge badge-sample">Sample</span>' : '<span class="badge badge-public">Public</span>'}
                </div>
                <p class="text-sm" style="margin-bottom:0.75rem;">${escapeHtml(profile.bio || profile.headline || 'Public GrowthSpace profile')}</p>
                <div class="flex-center mb-2">
                  <span class="badge badge-learning">${pubCounts.resources} Resources</span>
                  <span class="badge badge-creation">${pubCounts.projects} Projects</span>
                  <span class="badge badge-achievements">${pubCounts.achievements} Achievements</span>
                </div>
                <a href="#public-profile/${escapeHtml(userId)}" class="btn btn-outline btn-sm btn-full">View Public Profile</a>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${tab !== 'profiles' ? `
          <h3 class="mb-1" style="font-size:1.05rem;">Published Work &amp; Resources (${filteredItems.length})</h3>
          ${filteredItems.length ? `
            <div class="cards-grid-3">
              ${filteredItems.map((item) => {
                const badgeCls = item.kind === 'resource' ? 'badge-learning' : item.kind === 'project' ? 'badge-creation' : 'badge-achievements';
                const isSaved = bookmarks.has(item.key);
                return `
                  <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.7rem;">
                    <div>
                      <div class="flex-between mb-1">
                        <span class="badge ${badgeCls}">${escapeHtml(item.kind.toUpperCase())}</span>
                        <div class="flex-center">
                          ${item.inPortfolio ? '<span class="badge badge-violet">Portfolio</span>' : ''}
                          ${item.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                        </div>
                      </div>
                      <h4 style="margin-bottom:0.25rem;">${escapeHtml(item.title)}</h4>
                      <div class="text-muted mb-1" style="font-size:0.78rem;">${escapeHtml(item.subtitle)} &bull; ${formatDate(item.date)}</div>
                      <p class="text-sm" style="margin-bottom:0.6rem;">${escapeHtml(item.description)}</p>
                      ${item.url ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="text-sm fw-600">Open Reference Link &rarr;</a>` : ''}
                    </div>
                    <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
                      <span class="text-muted" style="font-size:0.78rem;">
                        By ${item.ownerPublic
                          ? `<a href="#public-profile/${escapeHtml(item.ownerId)}" class="fw-600">${escapeHtml(item.ownerName)}</a>`
                          : escapeHtml(item.ownerName)}
                      </span>
                      ${currentUser ? `
                        <button type="button" class="btn btn-sm ${isSaved ? 'btn-secondary' : 'btn-outline'} explore-bookmark-btn" data-key="${escapeHtml(item.key)}">
                          ${isSaved ? 'Saved' : 'Save'}
                        </button>
                      ` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="empty-state">
              <div class="empty-state-icon">${ICONS.explore}</div>
              <h3>No matching public items</h3>
              <p class="text-muted">Try clearing your search or category filter.</p>
            </div>
          `}
        ` : ''}
      ${wrapEnd}
    `;

    const searchInput = document.getElementById('explore-search-input');
    searchInput.addEventListener('input', (e) => {
      uiState.exploreSearch = e.target.value;
      renderExplorePage(container, insideWorkspace);
      const nextInput = document.getElementById('explore-search-input');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });

    document.getElementById('explore-category-select').addEventListener('change', (e) => {
      uiState.exploreCategory = e.target.value;
      renderExplorePage(container, insideWorkspace);
    });

    container.querySelectorAll('[data-explore-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.exploreTab = btn.dataset.exploreTab;
        renderExplorePage(container, insideWorkspace);
      });
    });

    container.querySelectorAll('.explore-bookmark-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!currentUser) return;
        const key = btn.dataset.key;
        updateWorkspace(currentUser.id, (ws) => {
          ws.bookmarks = ws.bookmarks || [];
          const idx = ws.bookmarks.indexOf(key);
          if (idx >= 0) {
            ws.bookmarks.splice(idx, 1);
            showToast('Removed from Saved Shared Resources.');
          } else {
            ws.bookmarks.push(key);
            logActivity(ws, 'bookmark', 'Sharing', 'Saved a community resource from Explore.');
            showToast('Saved to your Shared Resources!', 'success');
          }
          return ws;
        });
        renderExplorePage(container, insideWorkspace);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Public Student Profile Page (Strict Privacy Enforcement)
     ------------------------------------------------------------------------ */
  function renderPublicProfilePage(container, targetUserId) {
    const users = getUsers();
    const user = users.find((u) => u.id === targetUserId);
    const ws = user ? getWorkspace(user.id) : null;

    if (!user || !ws || !ws.profile || ws.profile.isPublic !== true || normalizeVisibility(ws.profile.visibility, 'everyone') !== 'everyone') {
      container.innerHTML = `
        <section class="section-block">
          <div class="container" style="max-width:640px;">
            <div class="empty-state">
              <div class="empty-state-icon">${ICONS.profile}</div>
              <h2>Profile Is Private or Unavailable</h2>
              <p>GrowthSpace protects student privacy by default. This profile has not been published publicly.</p>
              <a href="#explore" class="btn btn-primary">Back to Explore</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const p = ws.profile;
    // Strictly filter ONLY public records
    const pubAchievements = (ws.achievements || []).filter((a) => normalizeVisibility(a.visibility, 'only_me') === 'everyone');
    const pubProjects = (ws.projects || []).filter((pr) => normalizeVisibility(pr.visibility, 'only_me') === 'everyone');
    const pubResources = (ws.resources || []).filter((r) => normalizeVisibility(r.visibility, 'only_me') === 'everyone');
    const portfolioAchievements = pubAchievements.filter((a) => a.inPortfolio);
    const portfolioProjects = pubProjects.filter((pr) => pr.inPortfolio);

    container.innerHTML = `
      <section class="section-block">
        <div class="container" style="max-width:1040px;">
          <div class="mb-2 flex-between">
            <a href="#explore" class="btn btn-ghost btn-sm">&larr; Back to Explore</a>
            <div class="flex-center">
              ${user.isCommunityShowcase ? '<span class="badge badge-sample">Sample Community Profile</span>' : ''}
              <span class="badge badge-public">Public Profile</span>
            </div>
          </div>

          <div class="card mb-3">
            <div class="flex-between" style="align-items:flex-start;">
              <div class="flex-center" style="gap:1.25rem; align-items:flex-start;">
                <div class="avatar avatar-xl">${p.avatarDataUrl ? `<img src="${escapeHtml(p.avatarDataUrl)}" alt="${escapeHtml(p.fullName)}" />` : escapeHtml(getInitials(p.fullName))}</div>
                <div>
                  <h1 style="font-size:1.75rem; margin-bottom:0.25rem;">${escapeHtml(p.fullName)}</h1>
                  <p class="fw-600" style="color:var(--violet); margin-bottom:0.35rem;">${escapeHtml(p.headline || p.major || 'Student')}</p>
                  <p class="text-sm text-muted" style="margin-bottom:0.65rem;">
                    ${[p.institution, p.academicYear, p.location].filter(Boolean).map(escapeHtml).join(' • ')}
                  </p>
                  <p style="max-width:680px; margin-bottom:0.75rem;">${escapeHtml(p.bio || '')}</p>
                  <div class="flex-center">
                    ${(p.skills || []).map((s) => `<span class="badge badge-violet">${escapeHtml(s)}</span>`).join('')}
                    ${(p.interests || []).map((i) => `<span class="badge badge-neutral">${escapeHtml(i)}</span>`).join('')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="pill-tabs mb-2">
            <button type="button" class="pill-tab ${uiState.publicProfileTab === 'overview' ? 'active' : ''}" data-pub-tab="overview">Public Portfolio (${portfolioAchievements.length + portfolioProjects.length})</button>
            <button type="button" class="pill-tab ${uiState.publicProfileTab === 'achievements' ? 'active' : ''}" data-pub-tab="achievements">Achievements (${pubAchievements.length})</button>
            <button type="button" class="pill-tab ${uiState.publicProfileTab === 'projects' ? 'active' : ''}" data-pub-tab="projects">Projects (${pubProjects.length})</button>
            <button type="button" class="pill-tab ${uiState.publicProfileTab === 'resources' ? 'active' : ''}" data-pub-tab="resources">Shared Resources (${pubResources.length})</button>
          </div>

          <div id="public-profile-tab-content"></div>
        </div>
      </section>
    `;

    const tabBox = document.getElementById('public-profile-tab-content');
    const tab = uiState.publicProfileTab;

    if (tab === 'overview') {
      if (!portfolioAchievements.length && !portfolioProjects.length) {
        tabBox.innerHTML = `<div class="empty-state"><h3>No Public Portfolio Items Yet</h3><p class="text-muted">This student has not published any curated portfolio items.</p></div>`;
      } else {
        tabBox.innerHTML = `
          ${portfolioProjects.length ? `
            <h3 class="mb-1">Featured Public Projects</h3>
            <div class="cards-grid-2 mb-3">
              ${portfolioProjects.map((pr) => `
                <div class="card">
                  <div class="flex-between mb-1">
                    <span class="badge badge-creation">${escapeHtml(pr.category)}</span>
                    <span class="badge badge-teal">${escapeHtml(pr.status)}</span>
                  </div>
                  <h4>${escapeHtml(pr.title)}</h4>
                  <p class="text-sm">${escapeHtml(pr.description)}</p>
                  <div class="text-muted" style="font-size:0.78rem;">${formatDate(pr.startDate)} ${pr.completionDate ? `→ ${formatDate(pr.completionDate)}` : ''}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${portfolioAchievements.length ? `
            <h3 class="mb-1">Featured Public Achievements</h3>
            <div class="cards-grid-2">
              ${portfolioAchievements.map((a) => `
                <div class="card">
                  <div class="flex-between mb-1">
                    <span class="badge badge-achievements">${escapeHtml(a.category)}</span>
                    <span class="text-muted" style="font-size:0.78rem;">${formatDate(a.date)}</span>
                  </div>
                  <h4>${escapeHtml(a.title)}</h4>
                  <p class="text-sm">${escapeHtml(a.description)}</p>
                  <div class="text-muted" style="font-size:0.78rem;">Issued by ${escapeHtml(a.organisation || '—')}</div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        `;
      }
    } else if (tab === 'achievements') {
      tabBox.innerHTML = pubAchievements.length
        ? `<div class="cards-grid-2">${pubAchievements.map((a) => `
            <div class="card">
              <div class="flex-between mb-1"><span class="badge badge-achievements">${escapeHtml(a.category)}</span><span class="text-muted">${formatDate(a.date)}</span></div>
              <h4>${escapeHtml(a.title)}</h4>
              <p class="text-sm">${escapeHtml(a.description)}</p>
              <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(a.organisation || '')}</div>
            </div>
          `).join('')}</div>`
        : `<div class="empty-state"><h3>No Public Achievements</h3></div>`;
    } else if (tab === 'projects') {
      tabBox.innerHTML = pubProjects.length
        ? `<div class="cards-grid-2">${pubProjects.map((pr) => `
            <div class="card">
              <div class="flex-between mb-1"><span class="badge badge-creation">${escapeHtml(pr.category)}</span><span class="badge badge-neutral">${escapeHtml(pr.status)}</span></div>
              <h4>${escapeHtml(pr.title)}</h4>
              <p class="text-sm">${escapeHtml(pr.description)}</p>
            </div>
          `).join('')}</div>`
        : `<div class="empty-state"><h3>No Public Projects</h3></div>`;
    } else if (tab === 'resources') {
      tabBox.innerHTML = pubResources.length
        ? `<div class="cards-grid-2">${pubResources.map((r) => `
            <div class="card">
              <div class="flex-between mb-1"><span class="badge badge-learning">${escapeHtml(r.type)}</span><span class="text-muted">${escapeHtml(r.subject)}</span></div>
              <h4>${escapeHtml(r.title)}</h4>
              <p class="text-sm">${escapeHtml(r.content)}</p>
              ${r.url ? `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" class="text-sm fw-600">Open Link &rarr;</a>` : ''}
            </div>
          `).join('')}</div>`
        : `<div class="empty-state"><h3>No Public Resources</h3></div>`;
    }

    container.querySelectorAll('[data-pub-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.publicProfileTab = btn.dataset.pubTab;
        renderPublicProfilePage(container, targetUserId);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Private Workspace Shell
     ------------------------------------------------------------------------ */
  const ROUTE_TITLES = {
    dashboard: ['Dashboard', 'Your GrowthSpace overview & quick actions'],
    activity: ['Activity', 'Chronological log of your real actions'],
    vault: ['Vault', 'Folder-organised digital document storage'],
    documents: ['Documents', 'Unified library of all your uploaded files'],
    achievements: ['Achievements', 'Academic honours, certifications, awards & milestones'],
    resources: ['Resources & Notes', 'Study materials, notes & helpful links'],
    projects: ['Projects', 'Manage creative, research & technical work'],
    'growth-journey': ['Growth Journey', 'Semester-by-semester progress, levels & badges'],
    portfolio: ['Portfolio', 'Curate your strongest work for presentation'],
    profile: ['Profile & My Story', 'Personal identity & story generated from saved records'],
    'shared-resources': ['Shared Resources', 'Published items & community bookmarks'],
    explore: ['Explore', 'Discover publicly shared student resources & portfolios'],
    settings: ['Settings', 'Account, privacy, storage & appearance preferences'],
    'recruiter-dashboard': ['Recruiter Dashboard', 'Discover talent and manage your candidate pipeline'],
    'recruiter-discover': ['Discover Students', 'Explore students who have chosen to make their profiles public'],
    'recruiter-search': ['Search & Filters', 'Find candidates by skills, course and institution'],
    'recruiter-saved': ['Saved Candidates', 'Your private shortlist of promising students'],
    'recruiter-portfolios': ['Public Portfolios', 'Explore published student work and portfolios'],
    'recruiter-notifications': ['Notifications', 'Updates from your recruiter workspace']
  };

  function renderWorkspaceShell(route, user) {
    const publicShell = document.getElementById('public-shell');
    const workspaceShell = document.getElementById('workspace-shell');
    publicShell.classList.add('hidden');
    document.getElementById('public-main').innerHTML = '';
    workspaceShell.classList.remove('hidden');

    const ws = getWorkspace(user.id);
    if (user.accountType === 'recruiter' && (!ws.settings.theme || ws.settings.theme === 'classic')) {
      ws.settings.theme = 'midnight';
      updateWorkspace(user.id, (current) => { current.settings.theme = 'midnight'; return current; });
    }
    applyUserPreferences(ws);

    const isRecruiter = user.accountType === 'recruiter';
    document.getElementById('student-sidebar-nav').classList.toggle('hidden', isRecruiter);
    document.getElementById('recruiter-sidebar-nav').classList.toggle('hidden', !isRecruiter);
    document.getElementById('sidebar-storage-mini').classList.toggle('hidden', isRecruiter);

    document.querySelectorAll('.nav-icon[data-icon]').forEach((el) => {
      if (!el.innerHTML) el.innerHTML = ICONS[el.dataset.icon] || '';
    });
    document.querySelectorAll('.sidebar-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.route === route);
    });

    const [title, subtitle] = ROUTE_TITLES[route] || ['Workspace', ''];
    document.getElementById('topbar-page-title').textContent = title;
    document.getElementById('topbar-page-subtitle').textContent = subtitle;

    const metrics = computeGrowthMetrics(ws);
    const avatarEl = document.getElementById('sidebar-user-avatar');
    avatarEl.innerHTML = ws.profile.avatarDataUrl
      ? `<img src="${escapeHtml(ws.profile.avatarDataUrl)}" alt="${escapeHtml(ws.profile.fullName)}" />`
      : escapeHtml(getInitials(ws.profile.fullName));
    document.getElementById('sidebar-user-name').textContent = ws.profile.fullName;
    document.getElementById('sidebar-user-level').textContent = isRecruiter
      ? `${ws.profile.company || 'Recruiter Account'}`
      : `Level ${metrics.currentLevel.level} • ${metrics.currentLevel.name}`;
    document.getElementById('sidebar-storage-text').textContent = `${formatBytes(metrics.usedBytes)} / 500 MB`;
    document.getElementById('sidebar-storage-bar').style.width = `${metrics.storagePct.toFixed(1)}%`;

    const unreadCount = (ws.activities || []).filter((a) => !a.read).length;
    const badgeEl = document.getElementById(isRecruiter ? 'recruiter-notif-badge' : 'sidebar-activity-badge');
    const dotEl = document.getElementById('topbar-notif-dot');
    if (unreadCount > 0) {
      badgeEl.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      badgeEl.classList.remove('hidden');
      dotEl.classList.remove('hidden');
    } else {
      badgeEl.classList.add('hidden');
      dotEl.classList.add('hidden');
    }

    const notifLink = document.querySelector('.topbar-notif-btn');
    if (notifLink) {
      notifLink.href = isRecruiter ? '#recruiter-notifications' : '#activity';
      notifLink.dataset.route = isRecruiter ? 'recruiter-notifications' : 'activity';
    }
    const quickAdd = document.getElementById('topbar-quick-add-btn');
    if (quickAdd && isRecruiter) quickAdd.innerHTML = `${ICONS.search}<span>Find Students</span>`;

    closeMobileSidebar();
    const content = document.getElementById('workspace-content');
    if (isRecruiter) {
      renderRecruiterWorkspaceRoute(route, content, user, ws);
    } else {
      if (route === 'dashboard') renderDashboardView(content, user, ws, metrics);
      else if (route === 'activity') renderActivityView(content, user, ws);
      else if (route === 'vault') renderVaultOrDocumentsView(content, user, ws, 'vault');
      else if (route === 'documents') renderVaultOrDocumentsView(content, user, ws, 'documents');
      else if (route === 'achievements') renderAchievementsView(content, user, ws);
      else if (route === 'resources') renderResourcesView(content, user, ws);
      else if (route === 'projects') renderProjectsView(content, user, ws);
      else if (route === 'growth-journey') renderGrowthJourneyView(content, user, ws, metrics);
      else if (route === 'portfolio') renderPortfolioView(content, user, ws);
      else if (route === 'profile') renderProfileView(content, user, ws, metrics);
      else if (route === 'shared-resources') renderSharedResourcesView(content, user, ws);
      else if (route === 'explore') renderExplorePage(content, true);
      else if (route === 'settings') renderSettingsView(content, user, ws, metrics);
    }
    bindLogoFallbacks();
  }

  function recruiterDirectory() {
    const directory = collectPublicDirectory();
    return directory.publicProfiles.filter((entry) => entry.profile && entry.profile.isPublic === true && normalizeVisibility(entry.profile.visibility, 'everyone') === 'everyone');
  }

  function recruiterCandidateCard(entry, savedIds = []) {
    const p = entry.profile;
    const saved = savedIds.includes(entry.userId);
    const skills = (p.skills || []).slice(0, 5);
    return `
      <article class="card card-hover recruiter-candidate-card">
        <div class="flex-between mb-1">
          <div class="flex-center">
            <div class="avatar">${p.avatarDataUrl ? `<img src="${escapeHtml(p.avatarDataUrl)}" alt="${escapeHtml(p.fullName)}" />` : escapeHtml(getInitials(p.fullName))}</div>
            <div><h3 style="margin:0;font-size:1rem;">${escapeHtml(p.fullName)}</h3><p class="text-muted" style="font-size:.78rem;margin:0;">${escapeHtml(p.headline || p.major || 'Student')}</p></div>
          </div>
          <span class="badge badge-public">Public profile</span>
        </div>
        <p class="text-sm text-muted mb-1">${escapeHtml([p.major, p.institution, p.academicYear].filter(Boolean).join(' • ') || 'Student profile')}</p>
        <p class="text-sm">${escapeHtml(p.bio || 'This student has chosen to share their GrowthSpace profile.')}</p>
        ${skills.length ? `<div class="flex-center mb-2">${skills.map((skill) => `<span class="badge badge-learning">${escapeHtml(skill)}</span>`).join('')}</div>` : ''}
        <div class="flex-center" style="justify-content:space-between;border-top:1px solid var(--border);padding-top:.8rem;">
          <a class="btn btn-outline btn-sm" href="#public-profile/${encodeURIComponent(entry.userId)}">View Public Profile</a>
          <button type="button" class="btn ${saved ? 'btn-secondary' : 'btn-primary'} btn-sm recruiter-save-btn" data-candidate-id="${escapeHtml(entry.userId)}">${saved ? 'Saved' : 'Save Candidate'}</button>
        </div>
      </article>`;
  }

  function renderRecruiterWorkspaceRoute(route, container, user, ws) {
    const candidates = recruiterDirectory();
    const savedIds = ws.recruiterSaved || [];
    if (route === 'recruiter-dashboard') {
      const savedCandidates = candidates.filter((c) => savedIds.includes(c.userId));
      const recent = candidates.slice(0, 3);
      container.innerHTML = `
        <section class="recruiter-welcome card">
          <div><span class="section-kicker">${escapeHtml(ws.profile.company || 'Recruiter Workspace')}</span><h2>Welcome, ${escapeHtml(ws.profile.fullName)}.</h2><p class="text-muted">Discover student talent through work they have chosen to share publicly.</p></div>
          <a href="#recruiter-discover" class="btn btn-primary">Discover Students</a>
        </section>
        <div class="cards-grid-3 recruiter-stats-grid">
          <div class="card"><span class="text-muted">Discoverable students</span><div class="stat-number">${candidates.length}</div><p class="text-sm text-muted">Public profiles available</p></div>
          <div class="card"><span class="text-muted">Saved candidates</span><div class="stat-number">${savedCandidates.length}</div><p class="text-sm text-muted">In your private shortlist</p></div>
          <div class="card"><span class="text-muted">Company</span><div class="stat-number" style="font-size:1.25rem;">${escapeHtml(ws.profile.company || 'Not set')}</div><p class="text-sm text-muted">Recruiter account</p></div>
        </div>
        <div class="flex-between mb-1"><div><h2>Recently discoverable students</h2><p class="text-muted text-sm">Only student profiles set to public are shown.</p></div><a href="#recruiter-discover" class="btn btn-ghost btn-sm">View all →</a></div>
        ${recent.length ? `<div class="cards-grid-3">${recent.map((entry) => recruiterCandidateCard(entry, savedIds)).join('')}</div>` : recruiterEmptyState('No public student profiles are available yet','When students choose to make their profiles discoverable, they will appear here.')}`;
      bindRecruiterSaveButtons(container, user);
      return;
    }
    if (route === 'recruiter-discover' || route === 'recruiter-search') {
      const query = uiState.recruiterSearch.trim().toLowerCase();
      const filtered = candidates.filter(({ profile: p }) => {
        const hay = [p.fullName,p.headline,p.major,p.institution,p.bio,...(p.skills||[]),...(p.interests||[])].join(' ').toLowerCase();
        return !query || hay.includes(query);
      });
      container.innerHTML = `
        <div class="section-heading"><span class="section-kicker">Talent discovery</span><h2>${route === 'recruiter-search' ? 'Search students' : 'Discover students'}</h2><p class="text-muted">Search public student profiles by name, skills, course, university or interests. Private profiles and records are excluded.</p></div>
        <div class="page-toolbar"><div class="toolbar-filters"><div class="search-input-wrap">${ICONS.search}<input id="recruiter-search-input" class="form-control" type="search" placeholder="Search name, skills, course, university..." value="${escapeHtml(uiState.recruiterSearch)}"></div></div><span class="text-muted text-sm">${filtered.length} public ${filtered.length === 1 ? 'profile' : 'profiles'}</span></div>
        ${filtered.length ? `<div class="cards-grid-3">${filtered.map((entry) => recruiterCandidateCard(entry, savedIds)).join('')}</div>` : recruiterEmptyState('No matching public students','Try another skill, course or university. Students who keep their profiles private will not appear here.')}`;
      const input = document.getElementById('recruiter-search-input');
      input.addEventListener('input', () => { uiState.recruiterSearch = input.value; const pos=input.selectionStart; renderRecruiterWorkspaceRoute(route,container,user,getWorkspace(user.id)); const next=document.getElementById('recruiter-search-input'); next.focus(); next.setSelectionRange(pos,pos); });
      bindRecruiterSaveButtons(container, user);
      return;
    }
    if (route === 'recruiter-saved') {
      const saved = candidates.filter((c) => savedIds.includes(c.userId));
      container.innerHTML = `<div class="section-heading"><span class="section-kicker">Your shortlist</span><h2>Saved Candidates</h2><p class="text-muted">Your shortlist is private to this recruiter account. Students are included only while their profiles remain public.</p></div>${saved.length ? `<div class="cards-grid-3">${saved.map((entry) => recruiterCandidateCard(entry,savedIds)).join('')}</div>` : recruiterEmptyState('No saved candidates yet','Visit Discover Students and save profiles you would like to review later.')}`;
      bindRecruiterSaveButtons(container,user);
      return;
    }
    if (route === 'recruiter-portfolios') {
      const portfolioCandidates = candidates.filter((entry) => {
        const target = getWorkspace(entry.userId);
        return target && ((target.projects||[]).some((x) => normalizeVisibility(x.visibility, 'only_me') === 'everyone' && x.inPortfolio) || (target.achievements||[]).some((x) => normalizeVisibility(x.visibility, 'only_me') === 'everyone' && x.inPortfolio));
      });
      container.innerHTML = `<div class="section-heading"><span class="section-kicker">Student work showcase</span><h2>Public Portfolios</h2><p class="text-muted">Browse student profiles with work they have explicitly published to their portfolio.</p></div>${portfolioCandidates.length ? `<div class="cards-grid-3">${portfolioCandidates.map((entry) => recruiterCandidateCard(entry,savedIds)).join('')}</div>` : recruiterEmptyState('No public portfolios yet','Published student portfolios will appear here when students add work to their public showcase.')}`;
      bindRecruiterSaveButtons(container,user);
      return;
    }
    if (route === 'recruiter-notifications') {
      const activities = ws.activities || [];
      container.innerHTML = `<div class="section-heading"><span class="section-kicker">Workspace updates</span><h2>Notifications</h2><p class="text-muted">Updates related to your recruiter account and saved candidate activity.</p></div>${activities.length ? `<div class="card">${activities.map((a) => `<div class="activity-row"><div><strong>${escapeHtml(a.message || 'Workspace update')}</strong><p class="text-muted text-sm">${formatDate(a.timestamp || a.createdAt)}</p></div><span class="badge ${a.read ? 'badge-neutral' : 'badge-violet'}">${a.read ? 'Read' : 'New'}</span></div>`).join('')}</div><button id="recruiter-mark-read" class="btn btn-outline btn-sm mt-2" type="button">Mark all as read</button>` : recruiterEmptyState('You are all caught up','Recruiter workspace updates will appear here.')}`;
      const mark = document.getElementById('recruiter-mark-read');
      if (mark) mark.addEventListener('click', () => { updateWorkspace(user.id,(current) => { current.activities.forEach((a) => { a.read=true; }); return current; }); renderWorkspaceShell('recruiter-notifications',user); });
      return;
    }
    if (route === 'settings') {
      renderRecruiterSettings(container,user,ws);
      return;
    }
    renderRecruiterWorkspaceRoute('recruiter-dashboard',container,user,ws);
  }

  function recruiterEmptyState(title, description) {
    return `<div class="empty-state"><div class="empty-state-icon">${ICONS.people}</div><h3>${escapeHtml(title)}</h3><p class="text-muted">${escapeHtml(description)}</p></div>`;
  }

  function bindRecruiterSaveButtons(container, user) {
    container.querySelectorAll('.recruiter-save-btn').forEach((button) => button.addEventListener('click', () => {
      const candidateId = button.dataset.candidateId;
      updateWorkspace(user.id,(ws) => {
        ws.recruiterSaved = ws.recruiterSaved || [];
        if (ws.recruiterSaved.includes(candidateId)) ws.recruiterSaved = ws.recruiterSaved.filter((id) => id !== candidateId);
        else ws.recruiterSaved.push(candidateId);
        return ws;
      });
      const route = parseHash().route;
      renderWorkspaceShell(route,user);
      showToast(button.textContent.trim() === 'Saved' ? 'Candidate removed from shortlist.' : 'Candidate saved to your private shortlist.','success');
    }));
  }

  function renderRecruiterSettings(container,user,ws) {
    const settings = ws.settings || {};
    container.innerHTML = `
      <div class="section-heading"><span class="section-kicker">Recruiter account</span><h2>Workspace Settings</h2><p class="text-muted">Manage your company identity, account preferences and recruiter workspace appearance.</p></div>
      <div class="cards-grid-2">
        <section class="card"><h3>Company &amp; Account</h3><form id="recruiter-settings-form"><div class="form-group"><label class="form-label" for="rec-name">Full Name</label><input class="form-control" id="rec-name" value="${escapeHtml(ws.profile.fullName)}" required></div><div class="form-group"><label class="form-label" for="rec-company">Company / Organisation</label><input class="form-control" id="rec-company" value="${escapeHtml(ws.profile.company || '')}" required></div><div class="form-group"><label class="form-label" for="rec-role">Hiring Role / Title</label><input class="form-control" id="rec-role" value="${escapeHtml(ws.profile.recruiterRole || '')}"></div><div class="form-group"><label class="form-label" for="rec-email">Email Address</label><input class="form-control" id="rec-email" type="email" value="${escapeHtml(user.email)}" required></div><div class="form-group"><label class="form-label" for="rec-password">New Demo Password</label><input class="form-control" id="rec-password" type="password" minlength="6" placeholder="Leave blank to keep current"></div><button class="btn btn-primary" type="submit">Save Account Details</button></form></section>
        <section class="card"><h3>Appearance</h3><p class="text-muted text-sm">Choose the visual theme for your recruiter workspace.</p><div class="theme-grid">${THEMES.map((theme) => `<button type="button" class="theme-swatch-card ${(settings.theme || 'midnight')===theme.id?'active':''}" data-recruiter-theme="${theme.id}"><div class="theme-swatch-bar">${theme.swatches.map((c)=>`<span style="background:${c}"></span>`).join('')}</div><div class="theme-swatch-name">${escapeHtml(theme.name)}</div><div class="theme-swatch-desc">${escapeHtml(theme.desc)}</div></button>`).join('')}</div><div class="divider"></div><h3>Privacy &amp; Access</h3><p class="text-sm text-muted">Recruiter accounts can browse only student profiles and portfolio items explicitly published by students. Private vaults, notes, documents and academic planners are never accessible.</p></section>
      </div>`;
    document.getElementById('recruiter-settings-form').addEventListener('submit',(e)=>{
      e.preventDefault(); const email=document.getElementById('rec-email').value.trim().toLowerCase(); const password=document.getElementById('rec-password').value;
      const users=getUsers(); if(users.some((u)=>u.id!==user.id && String(u.email).toLowerCase()===email)){showToast('That email is already in use.','error');return;}
      const account=users.find((u)=>u.id===user.id); if(account){account.email=email;if(password && password.length>=6)account.password=password;saveUsers(users);writeJSON(STORAGE_KEYS.SESSION,{userId:account.id,email:account.email,loggedInAt:new Date().toISOString()});}
      updateWorkspace(user.id,(current)=>{current.profile.fullName=document.getElementById('rec-name').value.trim();current.profile.company=document.getElementById('rec-company').value.trim();current.profile.recruiterRole=document.getElementById('rec-role').value.trim();current.profile.headline=current.profile.recruiterRole;return current;});
      showToast('Recruiter account details saved.','success');renderWorkspaceShell('settings',getCurrentUser());
    });
    container.querySelectorAll('[data-recruiter-theme]').forEach((button)=>button.addEventListener('click',()=>{const theme=button.dataset.recruiterTheme;updateWorkspace(user.id,(current)=>{current.settings.theme=theme;return current;});renderWorkspaceShell('settings',getCurrentUser());}));
  }

  /* ------------------------------------------------------------------------
     1. Dashboard View
     ------------------------------------------------------------------------ */
  function renderDashboardView(container, user, ws, metrics) {
    const recentActivities = (ws.activities || []).slice(0, 5);
    const recentAchievements = [...(ws.achievements || [])]
      .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
      .slice(0, 4);
    const activeProjects = (ws.projects || []).filter((p) => p.status !== 'Completed').slice(0, 4);

    const maxDim = Math.max(40, metrics.learningPoints, metrics.achievementPoints, metrics.creationPoints, metrics.sharingPoints);

    container.innerHTML = `
      <div class="card card-lavender mb-3">
        <div class="flex-between">
          <div class="flex-center" style="gap:1rem;">
            <div class="avatar avatar-lg">${ws.profile.avatarDataUrl ? `<img src="${escapeHtml(ws.profile.avatarDataUrl)}" alt="${escapeHtml(ws.profile.fullName)}" />` : escapeHtml(getInitials(ws.profile.fullName))}</div>
            <div>
              <h2 style="margin-bottom:0.2rem;">Welcome back, ${escapeHtml(ws.profile.fullName)}</h2>
              <p class="text-sm" style="margin-bottom:0.35rem;">
                ${escapeHtml([ws.profile.major, ws.profile.institution, ws.profile.academicYear].filter(Boolean).join(' • ') || 'Complete your profile to personalise your academic summary')}
              </p>
              <div class="flex-center">
                <span class="badge badge-violet">Level ${metrics.currentLevel.level} &bull; ${metrics.currentLevel.name}</span>
                <span class="badge badge-neutral">${metrics.totalPoints} Growth Points</span>
                <span class="badge ${ws.profile.isPublic ? 'badge-public' : 'badge-private'}">${ws.profile.isPublic ? 'Public Profile Enabled' : 'Private Profile'}</span>
              </div>
            </div>
          </div>

          <div class="quick-actions-row">
            <button type="button" class="btn btn-primary btn-sm" id="qa-upload-doc">+ Upload Document</button>
            <button type="button" class="btn btn-outline btn-sm" id="qa-add-ach">+ Add Achievement</button>
            <button type="button" class="btn btn-outline btn-sm" id="qa-add-res">+ Create Note</button>
            <button type="button" class="btn btn-outline btn-sm" id="qa-add-prj">+ Start Project</button>
            <a href="#profile" class="btn btn-ghost btn-sm">Update Profile</a>
          </div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="card stat-card">
          <div class="stat-card-top"><span>Documents</span><span class="dot dot-learning" style="margin:0;"></span></div>
          <div class="stat-card-value">${metrics.counts.docs}</div>
          <div class="stat-card-sub">${formatBytes(metrics.usedBytes)} of 500 MB used</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card-top"><span>Achievements</span><span class="dot dot-achievements" style="margin:0;"></span></div>
          <div class="stat-card-value">${metrics.counts.achievements}</div>
          <div class="stat-card-sub">${metrics.unlockedBadgesCount} of ${metrics.badges.length} badges unlocked</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card-top"><span>Projects</span><span class="dot dot-creation" style="margin:0;"></span></div>
          <div class="stat-card-value">${metrics.counts.projects}</div>
          <div class="stat-card-sub">${metrics.counts.completedProjects} completed &bull; ${metrics.counts.activeProjects} in progress</div>
        </div>
        <div class="card stat-card">
          <div class="stat-card-top"><span>Notes &amp; Resources</span><span class="dot dot-sharing" style="margin:0;"></span></div>
          <div class="stat-card-value">${metrics.counts.resources}</div>
          <div class="stat-card-sub">${metrics.counts.publicItems} publicly shared item(s)</div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div style="display:flex; flex-direction:column; gap:1.25rem;">
          <div class="card">
            <div class="flex-between mb-2">
              <h3 style="margin:0;">Growth Progress</h3>
              <a href="#growth-journey" class="text-sm fw-600">View Growth Journey &rarr;</a>
            </div>
            <div class="mb-2">
              <div class="flex-between text-sm mb-1">
                <span class="fw-600">Level ${metrics.currentLevel.level} (${metrics.currentLevel.name})</span>
                <span class="text-muted">${metrics.totalPoints} / ${metrics.currentLevel.next} pts</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${metrics.levelProgress}%;"></div></div>
            </div>
            <div style="display:flex; flex-direction:column; gap:0.75rem;">
              ${[
                ['Learning', metrics.learningPoints, 'var(--dim-learning)'],
                ['Achievements', metrics.achievementPoints, 'var(--dim-achievements)'],
                ['Creation', metrics.creationPoints, 'var(--dim-creation)'],
                ['Sharing', metrics.sharingPoints, 'var(--dim-sharing)']
              ].map(([label, pts, color]) => `
                <div>
                  <div class="flex-between text-sm" style="margin-bottom:0.25rem;">
                    <span>${label}</span>
                    <span class="text-muted">${pts} pts</span>
                  </div>
                  <div class="progress-track progress-track-sm">
                    <div class="progress-fill" style="width:${Math.round((pts / maxDim) * 100)}%; background:${color};"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="flex-between mb-2">
              <h3 style="margin:0;">Ongoing &amp; Upcoming Projects</h3>
              <a href="#projects" class="text-sm fw-600">All Projects &rarr;</a>
            </div>
            ${activeProjects.length ? `
              <div style="display:flex; flex-direction:column; gap:0.75rem;">
                ${activeProjects.map((p) => `
                  <div style="padding:0.8rem; border:1px solid var(--border); border-radius:var(--radius-md);">
                    <div class="flex-between">
                      <strong>${escapeHtml(p.title)}</strong>
                      <span class="badge ${p.status === 'In Progress' ? 'badge-violet' : 'badge-neutral'}">${escapeHtml(p.status)}</span>
                    </div>
                    <div class="text-muted" style="font-size:0.8rem; margin-top:0.2rem;">${escapeHtml(p.category)} &bull; Started ${formatDate(p.startDate)}</div>
                  </div>
                `).join('')}
              </div>
            ` : `<p class="text-muted" style="margin:0;">No ongoing projects right now. Start a new project to track your creative work.</p>`}
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:1.25rem;">
          <div class="card">
            <div class="flex-between mb-2">
              <h3 style="margin:0;">Recent Achievements</h3>
              <a href="#achievements" class="text-sm fw-600">Manage &rarr;</a>
            </div>
            ${recentAchievements.length ? `
              <div style="display:flex; flex-direction:column; gap:0.7rem;">
                ${recentAchievements.map((a) => `
                  <div style="padding:0.75rem; border:1px solid var(--border); border-radius:var(--radius-md);">
                    <div class="flex-between">
                      <span class="badge badge-achievements">${escapeHtml(a.category)}</span>
                      <span class="text-muted" style="font-size:0.76rem;">${formatDate(a.date)}</span>
                    </div>
                    <div class="fw-600 mt-1" style="font-size:0.92rem;">${escapeHtml(a.title)}</div>
                  </div>
                `).join('')}
              </div>
            ` : `<p class="text-muted" style="margin:0;">No achievements logged yet.</p>`}
          </div>

          <div class="card">
            <div class="flex-between mb-2">
              <h3 style="margin:0;">Recent Activity</h3>
              <a href="#activity" class="text-sm fw-600">View All &rarr;</a>
            </div>
            ${recentActivities.length ? `
              <div style="display:flex; flex-direction:column; gap:0.65rem;">
                ${recentActivities.map((act) => `
                  <div style="font-size:0.85rem; padding-bottom:0.55rem; border-bottom:1px solid var(--border);">
                    <div class="fw-600" style="color:var(--indigo);">${escapeHtml(act.message)}</div>
                    <div class="text-muted" style="font-size:0.75rem;">${escapeHtml(act.dimension)} &bull; ${formatDateTime(act.timestamp)}</div>
                  </div>
                `).join('')}
              </div>
            ` : `<p class="text-muted" style="margin:0;">Your recent workspace actions will appear here.</p>`}
          </div>

          <div class="card">
            <div class="flex-between mb-1">
              <h3 style="margin:0;">Demo Storage Capacity</h3>
              <span class="text-sm fw-600">${formatBytes(metrics.usedBytes)} / 500 MB</span>
            </div>
            <div class="progress-track mb-1"><div class="progress-fill" style="width:${metrics.storagePct.toFixed(1)}%;"></div></div>
            <p class="text-muted" style="margin:0; font-size:0.8rem;">Files are stored locally in IndexedDB (max 25 MB/file, 20 files/batch).</p>
          </div>
        </div>
      </div>
    `;

    document.getElementById('qa-upload-doc').addEventListener('click', () => openUploadModal(user));
    document.getElementById('qa-add-ach').addEventListener('click', () => openAchievementModal(user));
    document.getElementById('qa-add-res').addEventListener('click', () => openResourceModal(user));
    document.getElementById('qa-add-prj').addEventListener('click', () => openProjectModal(user));
  }

  /* ------------------------------------------------------------------------
     2. Activity View
     ------------------------------------------------------------------------ */
  function renderActivityView(container, user, ws) {
    const activities = ws.activities || [];
    const filter = uiState.activityFilter;
    const filtered = filter === 'all' ? activities : activities.filter((a) => a.dimension === filter);

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="pill-tabs">
          ${['all', 'Learning', 'Achievements', 'Creation', 'Sharing'].map((d) => `
            <button type="button" class="pill-tab ${filter === d ? 'active' : ''}" data-act-filter="${d}">${d === 'all' ? 'All Activity' : d}</button>
          `).join('')}
        </div>
        <button type="button" id="mark-all-read-btn" class="btn btn-outline btn-sm">Mark All as Read</button>
      </div>

      ${filtered.length ? `
        <div class="timeline">
          ${filtered.map((a) => `
            <div class="timeline-item card">
              <span class="timeline-dot"></span>
              <div class="flex-between">
                <div class="flex-center">
                  <span class="badge badge-${a.dimension === 'Learning' ? 'learning' : a.dimension === 'Achievements' ? 'achievements' : a.dimension === 'Creation' ? 'creation' : 'sharing'}">${escapeHtml(a.dimension)}</span>
                  ${!a.read ? '<span class="badge badge-coral">New</span>' : ''}
                </div>
                <span class="text-muted" style="font-size:0.8rem;">${formatDateTime(a.timestamp)}</span>
              </div>
              <p style="margin:0.5rem 0 0; font-weight:500; color:var(--indigo);">${escapeHtml(a.message)}</p>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.activity}</div>
          <h3>No activity recorded for this filter</h3>
          <p class="text-muted">Actions like uploading files, adding achievements, and updating projects appear here.</p>
        </div>
      `}
    `;

    container.querySelectorAll('[data-act-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.activityFilter = btn.dataset.actFilter;
        renderActivityView(container, user, getWorkspace(user.id));
      });
    });

    document.getElementById('mark-all-read-btn').addEventListener('click', () => {
      updateWorkspace(user.id, (w) => {
        (w.activities || []).forEach((a) => { a.read = true; });
        return w;
      });
      showToast('All activity notifications marked as read.', 'success');
      renderWorkspaceShell('activity', user);
    });
  }

  /* ------------------------------------------------------------------------
     3 & 4. Vault & Documents (Unified Document Records + IndexedDB)
     ------------------------------------------------------------------------ */
  function renderVaultOrDocumentsView(container, user, ws, mode) {
    const folders = ws.folders || [];
    const allDocs = ws.documents || [];
    const viewMode = uiState.docViewMode || (ws.settings && ws.settings.defaultDocView) || 'grid';
    const currentFolder = mode === 'vault' ? uiState.vaultFolderId : 'all';

    let docs = allDocs.filter((d) => {
      if (mode === 'vault' && currentFolder !== 'all' && d.folderId !== currentFolder) return false;
      if (uiState.docCategory !== 'all' && d.category !== uiState.docCategory) return false;
      if (uiState.docFavOnly && !d.isFavourite) return false;
      if (uiState.docSearch.trim()) {
        const q = uiState.docSearch.trim().toLowerCase();
        if (!`${d.name} ${d.category} ${d.ext}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    docs = [...docs].sort((a, b) => {
      if (uiState.docSort === 'name-asc') return a.name.localeCompare(b.name);
      if (uiState.docSort === 'name-desc') return b.name.localeCompare(a.name);
      if (uiState.docSort === 'size-desc') return (b.size || 0) - (a.size || 0);
      if (uiState.docSort === 'date-asc') return new Date(a.uploadedAt) - new Date(b.uploadedAt);
      return new Date(b.uploadedAt) - new Date(a.uploadedAt);
    });

    const usedBytes = allDocs.reduce((s, d) => s + (d.size || 0), 0);
    const folderNameMap = Object.fromEntries(folders.map((f) => [f.id, f.name]));

    const mainPanelHtml = `
      <div>
        <div class="upload-dropzone" id="vault-dropzone">
          <p class="fw-600" style="color:var(--indigo); margin-bottom:0.25rem;">Drag &amp; drop files here, or click to upload</p>
          <p class="text-muted" style="margin:0; font-size:0.82rem;">Supports PDF, DOCX, XLSX, PPTX, JPG, PNG, TXT, MD &bull; Max 25 MB/file &bull; Max 20 files/batch &bull; ${formatBytes(LIMITS.MAX_TOTAL_BYTES - usedBytes)} free</p>
          <input type="file" id="vault-inline-file-input" multiple class="hidden" />
        </div>

        <div id="upload-progress-box" class="card mb-2 hidden">
          <div class="flex-between text-sm mb-1">
            <span id="upload-progress-label" class="fw-600">Uploading files...</span>
            <span id="upload-progress-pct">0%</span>
          </div>
          <div class="progress-track"><div id="upload-progress-bar" class="progress-fill" style="width:0%;"></div></div>
        </div>

        <div class="page-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">
              ${ICONS.search}
              <input type="search" id="doc-search-input" class="form-control" placeholder="Search documents..." value="${escapeHtml(uiState.docSearch)}" />
            </div>
            <select id="doc-category-filter" class="form-control">
              <option value="all">All Categories</option>
              ${DOCUMENT_CATEGORIES.map((c) => `<option value="${c}" ${uiState.docCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
            <select id="doc-sort-select" class="form-control">
              <option value="date-desc" ${uiState.docSort === 'date-desc' ? 'selected' : ''}>Newest First</option>
              <option value="date-asc" ${uiState.docSort === 'date-asc' ? 'selected' : ''}>Oldest First</option>
              <option value="name-asc" ${uiState.docSort === 'name-asc' ? 'selected' : ''}>Name (A–Z)</option>
              <option value="name-desc" ${uiState.docSort === 'name-desc' ? 'selected' : ''}>Name (Z–A)</option>
              <option value="size-desc" ${uiState.docSort === 'size-desc' ? 'selected' : ''}>Largest First</option>
            </select>
            <button type="button" id="doc-fav-filter-btn" class="btn btn-sm ${uiState.docFavOnly ? 'btn-secondary' : 'btn-outline'}">&#9733; Favourites</button>
          </div>
          <div class="flex-center">
            <div class="pill-tabs">
              <button type="button" class="pill-tab ${viewMode === 'grid' ? 'active' : ''}" data-doc-view="grid">Grid</button>
              <button type="button" class="pill-tab ${viewMode === 'list' ? 'active' : ''}" data-doc-view="list">List</button>
            </div>
            <button type="button" id="doc-upload-btn" class="btn btn-primary btn-sm">+ Upload</button>
          </div>
        </div>

        ${docs.length ? (
          viewMode === 'grid'
            ? `<div class="docs-grid">
                ${docs.map((d) => `
                  <div class="card card-hover doc-card">
                    <div>
                      <div class="flex-between mb-1">
                        <span class="doc-icon-badge">${escapeHtml((d.ext || 'FILE').toUpperCase().slice(0, 4))}</span>
                        <div class="flex-center">
                          ${d.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                          <button type="button" class="fav-btn ${d.isFavourite ? 'is-fav' : ''}" data-doc-fav="${escapeHtml(d.id)}" title="Toggle favourite">&#9733;</button>
                        </div>
                      </div>
                      <div class="fw-600" style="word-break:break-word; color:var(--indigo);">${escapeHtml(d.name)}</div>
                      <div class="text-muted mt-1" style="font-size:0.78rem;">
                        ${escapeHtml(d.category)} &bull; ${formatBytes(d.size)}<br/>
                        ${escapeHtml(folderNameMap[d.folderId] || 'Unfiled')} &bull; ${formatDate(d.uploadedAt)}
                      </div>
                    </div>
                    <div class="flex-center" style="border-top:1px solid var(--border); padding-top:0.65rem;">
                      <button type="button" class="btn btn-outline btn-sm doc-preview-btn" data-id="${escapeHtml(d.id)}">Preview</button>
                      <button type="button" class="btn btn-outline btn-sm doc-download-btn" data-id="${escapeHtml(d.id)}">Download</button>
                      <button type="button" class="btn btn-ghost btn-sm doc-manage-btn" data-id="${escapeHtml(d.id)}">Edit</button>
                      <button type="button" class="btn btn-ghost btn-sm doc-delete-btn" data-id="${escapeHtml(d.id)}" style="color:#B9382C;">Delete</button>
                    </div>
                  </div>
                `).join('')}
              </div>`
            : `<div class="doc-table-wrap">
                <table class="doc-table">
                  <thead>
                    <tr>
                      <th></th>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Folder</th>
                      <th>Size</th>
                      <th>Uploaded</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${docs.map((d) => `
                      <tr>
                        <td><button type="button" class="fav-btn ${d.isFavourite ? 'is-fav' : ''}" data-doc-fav="${escapeHtml(d.id)}">&#9733;</button></td>
                        <td>
                          <strong>${escapeHtml(d.name)}</strong>
                          ${d.isSample ? '<span class="badge badge-sample" style="margin-left:0.35rem;">Sample</span>' : ''}
                        </td>
                        <td><span class="badge badge-learning">${escapeHtml(d.category)}</span></td>
                        <td>${escapeHtml(folderNameMap[d.folderId] || 'Unfiled')}</td>
                        <td>${formatBytes(d.size)}</td>
                        <td>${formatDate(d.uploadedAt)}</td>
                        <td>
                          <div class="flex-center">
                            <button type="button" class="btn btn-outline btn-sm doc-preview-btn" data-id="${escapeHtml(d.id)}">Preview</button>
                            <button type="button" class="btn btn-outline btn-sm doc-download-btn" data-id="${escapeHtml(d.id)}">Download</button>
                            <button type="button" class="btn btn-ghost btn-sm doc-manage-btn" data-id="${escapeHtml(d.id)}">Rename/Move</button>
                            <button type="button" class="btn btn-ghost btn-sm doc-delete-btn" data-id="${escapeHtml(d.id)}" style="color:#B9382C;">Delete</button>
                          </div>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>`
        ) : `
          <div class="empty-state">
            <div class="empty-state-icon">${ICONS.documents}</div>
            <h3>No documents found</h3>
            <p class="text-muted">Upload files above or adjust your folder and search filters.</p>
          </div>
        `}
      </div>
    `;

    if (mode === 'vault') {
      container.innerHTML = `
        <div class="vault-layout">
          <div class="card">
            <div class="flex-between mb-2">
              <h3 style="margin:0; font-size:1rem;">Vault Folders</h3>
              <button type="button" id="create-folder-btn" class="btn btn-outline btn-sm">+ Folder</button>
            </div>
            <div class="folder-list">
              <button type="button" class="folder-item ${currentFolder === 'all' ? 'active' : ''}" data-folder-id="all">
                <span>All Files</span>
                <span class="badge badge-neutral">${allDocs.length}</span>
              </button>
              ${folders.map((f) => {
                const count = allDocs.filter((d) => d.folderId === f.id).length;
                return `
                  <div class="flex-between" style="gap:0.25rem;">
                    <button type="button" class="folder-item ${currentFolder === f.id ? 'active' : ''}" data-folder-id="${escapeHtml(f.id)}">
                      <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(f.name)}</span>
                      <span class="badge badge-neutral">${count}</span>
                    </button>
                    <button type="button" class="icon-btn folder-delete-btn" data-folder-id="${escapeHtml(f.id)}" title="Delete empty folder" style="width:28px; height:28px; font-size:0.75rem;">&times;</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          ${mainPanelHtml}
        </div>
      `;

      document.getElementById('create-folder-btn').addEventListener('click', () => {
        Modal.open({
          title: 'Create Vault Folder',
          bodyHtml: `
            <form id="create-folder-form">
              <div class="form-group">
                <label class="form-label" for="folder-name-input">Folder Name *</label>
                <input id="folder-name-input" type="text" class="form-control" required placeholder="e.g., Semester 4 Lab Reports" />
              </div>
              <button type="submit" class="btn btn-primary">Create Folder</button>
            </form>
          `,
          onOpen: () => {
            document.getElementById('create-folder-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const name = document.getElementById('folder-name-input').value.trim();
              if (!name) return;
              const newId = uid('fld');
              updateWorkspace(user.id, (w) => {
                w.folders.push({ id: newId, name, createdAt: new Date().toISOString() });
                logActivity(w, 'folder', 'Learning', `Created Vault folder "${name}".`);
                return w;
              });
              uiState.vaultFolderId = newId;
              Modal.close();
              showToast(`Folder "${name}" created.`, 'success');
              renderWorkspaceShell('vault', user);
            });
          }
        });
      });

      container.querySelectorAll('.folder-item[data-folder-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          uiState.vaultFolderId = btn.dataset.folderId;
          renderWorkspaceShell('vault', user);
        });
      });

      container.querySelectorAll('.folder-delete-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const fid = btn.dataset.folderId;
          const hasDocs = allDocs.some((d) => d.folderId === fid);
          if (hasDocs) {
            showToast('Move or delete files in this folder before removing it.', 'warning');
            return;
          }
          Modal.confirm({
            title: 'Delete Folder',
            message: 'Remove this empty folder from your Vault?',
            confirmLabel: 'Delete Folder',
            onConfirm: () => {
              updateWorkspace(user.id, (w) => {
                w.folders = w.folders.filter((f) => f.id !== fid);
                return w;
              });
              if (uiState.vaultFolderId === fid) uiState.vaultFolderId = 'all';
              renderWorkspaceShell('vault', user);
            }
          });
        });
      });
    } else {
      container.innerHTML = mainPanelHtml;
    }

    // Bind Dropzone & Inline File Picker
    const dropzone = document.getElementById('vault-dropzone');
    const inlineInput = document.getElementById('vault-inline-file-input');
    dropzone.addEventListener('click', () => inlineInput.click());
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files.length) {
        handleFileBatchUpload(user, e.dataTransfer.files, {
          folderId: currentFolder !== 'all' ? currentFolder : (folders[0] ? folders[0].id : ''),
          category: uiState.docCategory !== 'all' ? uiState.docCategory : 'Academic',
          rerenderRoute: mode
        });
      }
    });
    inlineInput.addEventListener('change', (e) => {
      if (e.target.files.length) {
        handleFileBatchUpload(user, e.target.files, {
          folderId: currentFolder !== 'all' ? currentFolder : (folders[0] ? folders[0].id : ''),
          category: uiState.docCategory !== 'all' ? uiState.docCategory : 'Academic',
          rerenderRoute: mode
        });
      }
    });

    document.getElementById('doc-upload-btn').addEventListener('click', () => openUploadModal(user, mode));

    const searchEl = document.getElementById('doc-search-input');
    searchEl.addEventListener('input', (e) => {
      uiState.docSearch = e.target.value;
      renderVaultOrDocumentsView(container, user, getWorkspace(user.id), mode);
      const next = document.getElementById('doc-search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });

    document.getElementById('doc-category-filter').addEventListener('change', (e) => {
      uiState.docCategory = e.target.value;
      renderVaultOrDocumentsView(container, user, getWorkspace(user.id), mode);
    });

    document.getElementById('doc-sort-select').addEventListener('change', (e) => {
      uiState.docSort = e.target.value;
      renderVaultOrDocumentsView(container, user, getWorkspace(user.id), mode);
    });

    document.getElementById('doc-fav-filter-btn').addEventListener('click', () => {
      uiState.docFavOnly = !uiState.docFavOnly;
      renderVaultOrDocumentsView(container, user, getWorkspace(user.id), mode);
    });

    container.querySelectorAll('[data-doc-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.docViewMode = btn.dataset.docView;
        renderVaultOrDocumentsView(container, user, getWorkspace(user.id), mode);
      });
    });

    container.querySelectorAll('[data-doc-fav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.docFav;
        updateWorkspace(user.id, (w) => {
          const doc = w.documents.find((d) => d.id === id);
          if (doc) doc.isFavourite = !doc.isFavourite;
          return w;
        });
        renderVaultOrDocumentsView(container, user, getWorkspace(user.id), mode);
      });
    });

    container.querySelectorAll('.doc-preview-btn').forEach((btn) => {
      btn.addEventListener('click', () => previewDocument(user, btn.dataset.id));
    });
    container.querySelectorAll('.doc-download-btn').forEach((btn) => {
      btn.addEventListener('click', () => downloadDocument(user, btn.dataset.id));
    });
    container.querySelectorAll('.doc-manage-btn').forEach((btn) => {
      btn.addEventListener('click', () => openManageDocumentModal(user, btn.dataset.id, mode));
    });
    container.querySelectorAll('.doc-delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        Modal.confirm({
          title: 'Delete Document',
          message: 'Permanently delete this document from your Vault and Documents library?',
          confirmLabel: 'Delete File',
          onConfirm: async () => {
            await VaultDB.deleteFile(id);
            updateWorkspace(user.id, (w) => {
              const target = w.documents.find((d) => d.id === id);
              w.documents = w.documents.filter((d) => d.id !== id);
              // Clean up references in projects/achievements
              w.projects.forEach((p) => { p.documentIds = (p.documentIds || []).filter((x) => x !== id); });
              w.achievements.forEach((a) => { if (a.documentId === id) a.documentId = ''; });
              if (target) logActivity(w, 'delete', 'Learning', `Deleted document "${target.name}".`);
              return w;
            });
            showToast('Document deleted.');
            renderWorkspaceShell(mode, user);
          }
        });
      });
    });
  }

  function openUploadModal(user, rerenderRoute = null) {
    const ws = getWorkspace(user.id);
    const folders = ws.folders || [];
    Modal.open({
      title: 'Upload Documents to Vault',
      subtitle: 'Max 25 MB per file • Up to 20 files per batch • 500 MB demo storage capacity',
      bodyHtml: `
        <form id="upload-modal-form">
          <div class="form-group">
            <label class="form-label" for="modal-file-input">Select Files *</label>
            <input id="modal-file-input" type="file" class="form-control" multiple required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="modal-file-category">Category</label>
              <select id="modal-file-category" class="form-control">
                ${DOCUMENT_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="modal-file-folder">Destination Folder</label>
              <select id="modal-file-folder" class="form-control">
                ${folders.map((f) => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div id="modal-upload-err" class="text-sm mb-2 hidden" style="color:#B9382C; font-weight:600;"></div>
          <button type="submit" class="btn btn-primary btn-full">Upload Selected Files</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('upload-modal-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const files = document.getElementById('modal-file-input').files;
          const category = document.getElementById('modal-file-category').value;
          const folderId = document.getElementById('modal-file-folder').value;
          if (!files || !files.length) return;
          Modal.close();
          await handleFileBatchUpload(user, files, {
            category,
            folderId,
            rerenderRoute: rerenderRoute || uiState.currentRoute
          });
        });
      }
    });
  }

  async function handleFileBatchUpload(user, fileList, { folderId, category, rerenderRoute }) {
    const files = Array.from(fileList);
    if (files.length > LIMITS.MAX_BATCH_FILES) {
      showToast(`Batch limit exceeded: you selected ${files.length} files (max ${LIMITS.MAX_BATCH_FILES} per upload).`, 'error');
      return;
    }

    const ws = getWorkspace(user.id);
    const currentUsed = (ws.documents || []).reduce((s, d) => s + (d.size || 0), 0);
    let incomingBytes = 0;

    for (const f of files) {
      if (f.size > LIMITS.MAX_FILE_BYTES) {
        showToast(`"${f.name}" exceeds the 25 MB per-file limit (${formatBytes(f.size)}).`, 'error');
        return;
      }
      incomingBytes += f.size;
    }

    if (currentUsed + incomingBytes > LIMITS.MAX_TOTAL_BYTES) {
      showToast('Upload exceeds the 500 MB demo storage quota. Delete older files to free space.', 'error');
      return;
    }

    const progBox = document.getElementById('upload-progress-box');
    const progBar = document.getElementById('upload-progress-bar');
    const progPct = document.getElementById('upload-progress-pct');
    const progLabel = document.getElementById('upload-progress-label');
    if (progBox) progBox.classList.remove('hidden');

    const addedDocs = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const docId = uid('doc');
      await VaultDB.putFile(docId, f, { name: f.name, mimeType: f.type });
      addedDocs.push({
        id: docId,
        name: f.name,
        originalName: f.name,
        size: f.size,
        mimeType: f.type || 'application/octet-stream',
        ext: getFileExt(f.name),
        category: category || 'Academic',
        folderId: folderId || (ws.folders[0] ? ws.folders[0].id : ''),
        uploadedAt: new Date().toISOString(),
        isFavourite: false,
        isSample: false,
        hasBlob: true
      });
      if (progBar && progPct && progLabel) {
        const pct = Math.round(((i + 1) / files.length) * 100);
        progBar.style.width = `${pct}%`;
        progPct.textContent = `${pct}%`;
        progLabel.textContent = `Storing ${f.name} (${i + 1}/${files.length})`;
      }
    }

    updateWorkspace(user.id, (w) => {
      w.documents.unshift(...addedDocs);
      if (!w.settings || w.settings.notifyUploads !== false) {
        logActivity(w, 'upload', 'Learning', `Uploaded ${addedDocs.length} document${addedDocs.length > 1 ? 's' : ''} (${addedDocs.map((d) => d.name).slice(0, 2).join(', ')}${addedDocs.length > 2 ? '...' : ''}).`);
      }
      return w;
    });

    showToast(`Uploaded ${addedDocs.length} file${addedDocs.length > 1 ? 's' : ''} to Vault.`, 'success');
    renderWorkspaceShell(rerenderRoute || uiState.currentRoute, user);
  }

  async function previewDocument(user, docId) {
    const ws = getWorkspace(user.id);
    const doc = ws.documents.find((d) => d.id === docId);
    if (!doc) return;

    const record = await VaultDB.getFile(docId);
    let previewHtml = '';
    let objectUrl = null;

    if (!record || !record.blob) {
      previewHtml = `<p class="text-muted">Binary preview unavailable in this browser session. Metadata is intact.</p>`;
    } else if ((doc.mimeType || '').startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(doc.ext)) {
      objectUrl = URL.createObjectURL(record.blob);
      previewHtml = `<div class="preview-media-box"><img src="${objectUrl}" alt="${escapeHtml(doc.name)}" style="margin:0 auto; max-height:52vh; border-radius:8px;" /></div>`;
    } else if (doc.mimeType === 'application/pdf' || doc.ext === 'pdf') {
      objectUrl = URL.createObjectURL(record.blob);
      previewHtml = `<div class="preview-media-box"><iframe src="${objectUrl}" title="${escapeHtml(doc.name)}"></iframe></div>`;
    } else if ((doc.mimeType || '').startsWith('text/') || ['txt', 'md', 'csv', 'json', 'log'].includes(doc.ext)) {
      const text = await record.blob.text();
      previewHtml = `<div class="preview-media-box"><pre>${escapeHtml(text.slice(0, 20000))}</pre></div>`;
    } else {
      previewHtml = `
        <div class="preview-media-box">
          <p class="fw-600" style="color:var(--indigo);">Inline preview is not supported by browsers for <code>.${escapeHtml(doc.ext)}</code> files.</p>
          <p class="text-muted">File size: ${formatBytes(doc.size)} &bull; Category: ${escapeHtml(doc.category)}</p>
        </div>
      `;
    }

    Modal.open({
      title: doc.name,
      subtitle: `${doc.category} • ${formatBytes(doc.size)} • Uploaded ${formatDateTime(doc.uploadedAt)}`,
      large: true,
      bodyHtml: previewHtml,
      footerHtml: `
        <button type="button" class="btn btn-outline" id="preview-close-btn">Close</button>
        <button type="button" class="btn btn-primary" id="preview-download-btn">Download File</button>
      `,
      onOpen: () => {
        document.getElementById('preview-close-btn').addEventListener('click', () => {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          Modal.close();
        });
        document.getElementById('preview-download-btn').addEventListener('click', () => downloadDocument(user, docId));
      }
    });
  }

  async function downloadDocument(user, docId) {
    const ws = getWorkspace(user.id);
    const doc = ws.documents.find((d) => d.id === docId);
    if (!doc) return;
    const record = await VaultDB.getFile(docId);
    if (!record || !record.blob) {
      showToast('File data not found in IndexedDB.', 'error');
      return;
    }
    const url = URL.createObjectURL(record.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openManageDocumentModal(user, docId, mode) {
    const ws = getWorkspace(user.id);
    const doc = ws.documents.find((d) => d.id === docId);
    if (!doc) return;

    Modal.open({
      title: 'Edit Document Details',
      bodyHtml: `
        <form id="manage-doc-form">
          <div class="form-group">
            <label class="form-label" for="edit-doc-name">File Name *</label>
            <input id="edit-doc-name" type="text" class="form-control" required value="${escapeHtml(doc.name)}" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="edit-doc-cat">Category</label>
              <select id="edit-doc-cat" class="form-control">
                ${DOCUMENT_CATEGORIES.map((c) => `<option value="${c}" ${doc.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="edit-doc-folder">Folder</label>
              <select id="edit-doc-folder" class="form-control">
                ${(ws.folders || []).map((f) => `<option value="${escapeHtml(f.id)}" ${doc.folderId === f.id ? 'selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Save Changes</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('manage-doc-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const newName = document.getElementById('edit-doc-name').value.trim();
          const newCat = document.getElementById('edit-doc-cat').value;
          const newFolder = document.getElementById('edit-doc-folder').value;
          if (!newName) return;

          updateWorkspace(user.id, (w) => {
            const target = w.documents.find((d) => d.id === docId);
            if (target) {
              target.name = newName;
              target.ext = getFileExt(newName);
              target.category = newCat;
              target.folderId = newFolder;
              logActivity(w, 'doc-edit', 'Learning', `Updated document "${newName}".`);
            }
            return w;
          });
          Modal.close();
          showToast('Document updated.', 'success');
          renderWorkspaceShell(mode, user);
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Achievements View
     ------------------------------------------------------------------------ */
  function renderAchievementsView(container, user, ws) {
    const docsMap = Object.fromEntries((ws.documents || []).map((d) => [d.id, d]));
    let items = ws.achievements || [];

    if (uiState.achCategory !== 'all') {
      items = items.filter((a) => a.category === uiState.achCategory);
    }
    if (uiState.achSearch.trim()) {
      const q = uiState.achSearch.trim().toLowerCase();
      items = items.filter((a) => `${a.title} ${a.description} ${a.organisation} ${a.category}`.toLowerCase().includes(q));
    }
    items = [...items].sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

    const renderCard = (a) => {
      const doc = a.documentId ? docsMap[a.documentId] : null;
      return `
        <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.7rem;">
          <div>
            <div class="flex-between mb-1">
              <span class="badge badge-achievements">${escapeHtml(a.category)}</span>
              <div class="flex-center">
                ${a.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                <span class="badge ${a.visibility === 'public' ? 'badge-public' : 'badge-private'}">${a.visibility === 'public' ? 'Public' : 'Private'}</span>
              </div>
            </div>
            <h4>${escapeHtml(a.title)}</h4>
            <div class="text-muted mb-1" style="font-size:0.8rem;">${escapeHtml(a.organisation || 'Self-recorded')} &bull; ${formatDate(a.date)}</div>
            <p class="text-sm">${escapeHtml(a.description)}</p>
            ${doc ? `<div class="text-sm"><span class="badge badge-learning">Supporting File: ${escapeHtml(doc.name)}</span></div>` : ''}
          </div>
          <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
            <span class="text-muted" style="font-size:0.76rem;">${a.inPortfolio ? 'In Portfolio' : 'Not in Portfolio'}</span>
            <div class="flex-center">
              <button type="button" class="btn btn-outline btn-sm ach-edit-btn" data-id="${escapeHtml(a.id)}">Edit</button>
              <button type="button" class="btn btn-ghost btn-sm ach-del-btn" data-id="${escapeHtml(a.id)}" style="color:#B9382C;">Delete</button>
            </div>
          </div>
        </div>
      `;
    };

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="toolbar-filters">
          <div class="search-input-wrap">
            ${ICONS.search}
            <input type="search" id="ach-search-input" class="form-control" placeholder="Search achievements..." value="${escapeHtml(uiState.achSearch)}" />
          </div>
          <select id="ach-cat-filter" class="form-control">
            <option value="all">All Categories</option>
            ${ACHIEVEMENT_CATEGORIES.map((c) => `<option value="${c}" ${uiState.achCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="flex-center">
          <div class="pill-tabs">
            <button type="button" class="pill-tab ${uiState.achViewMode === 'cards' ? 'active' : ''}" data-ach-view="cards">Cards</button>
            <button type="button" class="pill-tab ${uiState.achViewMode === 'timeline' ? 'active' : ''}" data-ach-view="timeline">Chronological</button>
          </div>
          <button type="button" id="add-achievement-btn" class="btn btn-primary btn-sm">+ Add Achievement</button>
        </div>
      </div>

      ${items.length ? (
        uiState.achViewMode === 'cards'
          ? `<div class="cards-grid-3">${items.map(renderCard).join('')}</div>`
          : `<div class="timeline">${items.map((a) => `<div class="timeline-item"><span class="timeline-dot" style="background:var(--dim-achievements); box-shadow:0 0 0 2px var(--dim-achievements);"></span>${renderCard(a)}</div>`).join('')}</div>`
      ) : `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.achievements}</div>
          <h3>No achievements recorded yet</h3>
          <p class="text-muted">Log academic honours, certifications, awards, workshops, or internships to build your record.</p>
          <button type="button" id="empty-add-ach-btn" class="btn btn-primary mt-1">+ Add Your First Achievement</button>
        </div>
      `}
    `;

    document.getElementById('add-achievement-btn').addEventListener('click', () => openAchievementModal(user));
    const emptyBtn = document.getElementById('empty-add-ach-btn');
    if (emptyBtn) emptyBtn.addEventListener('click', () => openAchievementModal(user));

    const searchEl = document.getElementById('ach-search-input');
    searchEl.addEventListener('input', (e) => {
      uiState.achSearch = e.target.value;
      renderAchievementsView(container, user, getWorkspace(user.id));
      const next = document.getElementById('ach-search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });

    document.getElementById('ach-cat-filter').addEventListener('change', (e) => {
      uiState.achCategory = e.target.value;
      renderAchievementsView(container, user, getWorkspace(user.id));
    });

    container.querySelectorAll('[data-ach-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.achViewMode = btn.dataset.achView;
        renderAchievementsView(container, user, getWorkspace(user.id));
      });
    });

    container.querySelectorAll('.ach-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openAchievementModal(user, btn.dataset.id));
    });

    container.querySelectorAll('.ach-del-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        Modal.confirm({
          title: 'Delete Achievement',
          message: 'Remove this achievement from your records?',
          confirmLabel: 'Delete',
          onConfirm: () => {
            updateWorkspace(user.id, (w) => {
              const target = w.achievements.find((a) => a.id === id);
              w.achievements = w.achievements.filter((a) => a.id !== id);
              w.projects.forEach((p) => { p.achievementIds = (p.achievementIds || []).filter((x) => x !== id); });
              if (target) logActivity(w, 'ach-delete', 'Achievements', `Removed achievement "${target.title}".`);
              return w;
            });
            showToast('Achievement deleted.');
            renderWorkspaceShell('achievements', user);
          }
        });
      });
    });
  }

  function openAchievementModal(user, editId = null) {
    const ws = getWorkspace(user.id);
    const existing = editId ? ws.achievements.find((a) => a.id === editId) : null;
    const docs = ws.documents || [];
    const semesters = ws.semesters || [];

    Modal.open({
      title: existing ? 'Edit Achievement' : 'Add Achievement',
      subtitle: 'All new records default to Private unless you explicitly choose Public.',
      bodyHtml: `
        <form id="ach-modal-form">
          <div class="form-group">
            <label class="form-label" for="ach-title">Title *</label>
            <input id="ach-title" type="text" class="form-control" required value="${escapeHtml(existing ? existing.title : '')}" placeholder="e.g., AWS Cloud Practitioner Certification" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ach-category">Category *</label>
              <select id="ach-category" class="form-control">
                ${ACHIEVEMENT_CATEGORIES.map((c) => `<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ach-date">Date *</label>
              <input id="ach-date" type="date" class="form-control" required value="${escapeHtml(existing ? existing.date : new Date().toISOString().slice(0, 10))}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ach-org">Issuing Organisation</label>
              <input id="ach-org" type="text" class="form-control" value="${escapeHtml(existing ? existing.organisation : '')}" placeholder="e.g., University / IEEE" />
            </div>
            <div class="form-group">
              <label class="form-label" for="ach-semester">Academic Semester</label>
              <select id="ach-semester" class="form-control">
                <option value="">Auto / Unassigned</option>
                ${semesters.map((s) => `<option value="${escapeHtml(s.id)}" ${existing && existing.semesterId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ach-desc">Description</label>
            <textarea id="ach-desc" class="form-control" placeholder="What did you accomplish or learn?">${escapeHtml(existing ? existing.description : '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="ach-doc">Link Existing Vault Document</label>
              <select id="ach-doc" class="form-control">
                <option value="">None linked</option>
                ${docs.map((d) => `<option value="${escapeHtml(d.id)}" ${existing && existing.documentId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ach-vis">Visibility</label>
              <select id="ach-vis" class="form-control">
                <option value="private" ${!existing || existing.visibility === 'private' ? 'selected' : ''}>Private (Only you)</option>
                <option value="public" ${existing && existing.visibility === 'public' ? 'selected' : ''}>Public (Visible on Explore &amp; Public Profile)</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="ach-new-file">Or Upload Supporting Document / Image (saved to Vault, max 25 MB)</label>
            <input id="ach-new-file" type="file" class="form-control" />
          </div>
          <div class="form-group">
            <label class="checkbox-inline">
              <input type="checkbox" id="ach-portfolio" ${existing && existing.inPortfolio ? 'checked' : ''} />
              <span>Include in my curated Portfolio</span>
            </label>
          </div>
          <button type="submit" class="btn btn-primary btn-full">${existing ? 'Save Achievement' : 'Add Achievement'}</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('ach-modal-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = document.getElementById('ach-title').value.trim();
          if (!title) return;

          let linkedDocId = document.getElementById('ach-doc').value;
          const fileInput = document.getElementById('ach-new-file');
          const attachedFile = fileInput && fileInput.files ? fileInput.files[0] : null;

          if (attachedFile) {
            if (attachedFile.size > LIMITS.MAX_FILE_BYTES) {
              showToast(`"${attachedFile.name}" exceeds the 25 MB limit.`, 'error');
              return;
            }
            const currentWs = getWorkspace(user.id);
            const usedBytes = (currentWs.documents || []).reduce((s, d) => s + (d.size || 0), 0);
            if (usedBytes + attachedFile.size > LIMITS.MAX_TOTAL_BYTES) {
              showToast('Supporting file exceeds the 500 MB demo storage quota.', 'error');
              return;
            }
            const newDocId = uid('doc');
            await VaultDB.putFile(newDocId, attachedFile, { name: attachedFile.name, mimeType: attachedFile.type });
            const certFolder = (currentWs.folders || []).find((f) => /cert/i.test(f.name)) || (currentWs.folders || [])[0];
            updateWorkspace(user.id, (w) => {
              w.documents.unshift({
                id: newDocId,
                name: attachedFile.name,
                originalName: attachedFile.name,
                size: attachedFile.size,
                mimeType: attachedFile.type || 'application/octet-stream',
                ext: getFileExt(attachedFile.name),
                category: 'Certificate',
                folderId: certFolder ? certFolder.id : '',
                uploadedAt: new Date().toISOString(),
                isFavourite: false,
                isSample: false,
                hasBlob: true
              });
              logActivity(w, 'upload', 'Learning', `Uploaded supporting file "${attachedFile.name}" for achievement.`);
              return w;
            });
            linkedDocId = newDocId;
          }

          const payload = {
            title,
            category: document.getElementById('ach-category').value,
            date: document.getElementById('ach-date').value,
            organisation: document.getElementById('ach-org').value.trim(),
            semesterId: document.getElementById('ach-semester').value,
            description: document.getElementById('ach-desc').value.trim(),
            documentId: linkedDocId,
            visibility: document.getElementById('ach-vis').value,
            inPortfolio: document.getElementById('ach-portfolio').checked
          };

          updateWorkspace(user.id, (w) => {
            if (existing) {
              const target = w.achievements.find((a) => a.id === existing.id);
              Object.assign(target, payload);
              logActivity(w, 'ach-edit', 'Achievements', `Updated achievement "${payload.title}".`);
            } else {
              w.achievements.unshift({
                id: uid('ach'),
                ...payload,
                isSample: false,
                createdAt: new Date().toISOString()
              });
              if (!w.settings || w.settings.notifyAchievements !== false) {
                logActivity(w, 'ach-add', 'Achievements', `Added achievement "${payload.title}" (${payload.category}).`);
              }
            }
            return w;
          });

          Modal.close();
          showToast(existing ? 'Achievement updated.' : 'Achievement added!', 'success');
          renderWorkspaceShell(uiState.currentRoute, user);
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Resources & Notes View
     ------------------------------------------------------------------------ */
  function renderResourcesView(container, user, ws) {
    const allRes = ws.resources || [];
    const subjects = Array.from(new Set(allRes.map((r) => r.subject).filter(Boolean))).sort();

    let items = allRes.filter((r) => {
      if (uiState.resSubject !== 'all' && r.subject !== uiState.resSubject) return false;
      if (uiState.resType !== 'all' && r.type !== uiState.resType) return false;
      if (uiState.resSearch.trim()) {
        const q = uiState.resSearch.trim().toLowerCase();
        if (!`${r.title} ${r.subject} ${r.content} ${(r.tags || []).join(' ')}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    items = [...items].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="toolbar-filters">
          <div class="search-input-wrap">
            ${ICONS.search}
            <input type="search" id="res-search-input" class="form-control" placeholder="Search notes, subjects, tags..." value="${escapeHtml(uiState.resSearch)}" />
          </div>
          <select id="res-subject-filter" class="form-control">
            <option value="all">All Subjects</option>
            ${subjects.map((s) => `<option value="${escapeHtml(s)}" ${uiState.resSubject === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
          </select>
          <select id="res-type-filter" class="form-control">
            <option value="all">All Types</option>
            ${RESOURCE_TYPES.map((t) => `<option value="${t}" ${uiState.resType === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <button type="button" id="add-res-btn" class="btn btn-primary btn-sm">+ Create Resource / Note</button>
      </div>

      ${items.length ? `
        <div class="cards-grid-3">
          ${items.map((r) => `
            <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.7rem;">
              <div>
                <div class="flex-between mb-1">
                  <span class="badge badge-learning">${escapeHtml(r.type)}</span>
                  <div class="flex-center">
                    ${r.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                    <span class="badge ${r.visibility === 'public' ? 'badge-public' : 'badge-private'}">${r.visibility === 'public' ? 'Public' : 'Private'}</span>
                  </div>
                </div>
                <h4>${escapeHtml(r.title)}</h4>
                <div class="text-muted mb-1" style="font-size:0.78rem;">Subject: <strong>${escapeHtml(r.subject || 'General')}</strong> &bull; ${formatDate(r.updatedAt || r.createdAt)}</div>
                <p class="text-sm" style="white-space:pre-line;">${escapeHtml(r.content)}</p>
                ${r.url ? `<p class="text-sm"><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" class="fw-600">Open Resource Link &rarr;</a></p>` : ''}
                ${(r.tags || []).length ? `<div class="flex-center">${r.tags.map((t) => `<span class="badge badge-neutral">#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
              </div>
              <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
                <button type="button" class="btn btn-ghost btn-sm res-toggle-vis-btn" data-id="${escapeHtml(r.id)}">
                  ${r.visibility === 'public' ? 'Make Private' : 'Publish'}
                </button>
                <div class="flex-center">
                  <button type="button" class="btn btn-outline btn-sm res-edit-btn" data-id="${escapeHtml(r.id)}">Edit</button>
                  <button type="button" class="btn btn-ghost btn-sm res-del-btn" data-id="${escapeHtml(r.id)}" style="color:#B9382C;">Delete</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.resources}</div>
          <h3>No study notes or resources yet</h3>
          <p class="text-muted">Capture course notes, useful links, and reference materials organised by subject.</p>
          <button type="button" id="empty-add-res-btn" class="btn btn-primary mt-1">+ Create Your First Note</button>
        </div>
      `}
    `;

    document.getElementById('add-res-btn').addEventListener('click', () => openResourceModal(user));
    const emptyBtn = document.getElementById('empty-add-res-btn');
    if (emptyBtn) emptyBtn.addEventListener('click', () => openResourceModal(user));

    const searchEl = document.getElementById('res-search-input');
    searchEl.addEventListener('input', (e) => {
      uiState.resSearch = e.target.value;
      renderResourcesView(container, user, getWorkspace(user.id));
      const next = document.getElementById('res-search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });

    document.getElementById('res-subject-filter').addEventListener('change', (e) => {
      uiState.resSubject = e.target.value;
      renderResourcesView(container, user, getWorkspace(user.id));
    });

    document.getElementById('res-type-filter').addEventListener('change', (e) => {
      uiState.resType = e.target.value;
      renderResourcesView(container, user, getWorkspace(user.id));
    });

    container.querySelectorAll('.res-toggle-vis-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        let nextVis = 'private';
        updateWorkspace(user.id, (w) => {
          const r = w.resources.find((x) => x.id === id);
          if (r) {
            r.visibility = r.visibility === 'public' ? 'private' : 'public';
            nextVis = r.visibility;
            logActivity(w, 'res-vis', 'Sharing', `${nextVis === 'public' ? 'Published' : 'Made private'} resource "${r.title}".`);
          }
          return w;
        });
        showToast(nextVis === 'public' ? 'Published to Explore & Shared Resources!' : 'Resource is now Private.', 'success');
        renderWorkspaceShell('resources', user);
      });
    });

    container.querySelectorAll('.res-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openResourceModal(user, btn.dataset.id));
    });

    container.querySelectorAll('.res-del-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        Modal.confirm({
          title: 'Delete Resource',
          message: 'Delete this note/resource permanently?',
          confirmLabel: 'Delete',
          onConfirm: () => {
            updateWorkspace(user.id, (w) => {
              const target = w.resources.find((r) => r.id === id);
              w.resources = w.resources.filter((r) => r.id !== id);
              if (target) logActivity(w, 'res-del', 'Learning', `Deleted resource "${target.title}".`);
              return w;
            });
            showToast('Resource deleted.');
            renderWorkspaceShell('resources', user);
          }
        });
      });
    });
  }

  function openResourceModal(user, editId = null) {
    const ws = getWorkspace(user.id);
    const existing = editId ? ws.resources.find((r) => r.id === editId) : null;

    Modal.open({
      title: existing ? 'Edit Resource / Note' : 'Create Resource or Note',
      subtitle: 'Private by default. Publish only when you want to share with other students.',
      bodyHtml: `
        <form id="res-modal-form">
          <div class="form-group">
            <label class="form-label" for="res-title">Title *</label>
            <input id="res-title" type="text" class="form-control" required value="${escapeHtml(existing ? existing.title : '')}" placeholder="e.g., Operating Systems Scheduling Summary" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="res-type">Type</label>
              <select id="res-type" class="form-control">
                ${RESOURCE_TYPES.map((t) => `<option value="${t}" ${existing && existing.type === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="res-subject">Subject / Course *</label>
              <input id="res-subject" type="text" class="form-control" required value="${escapeHtml(existing ? existing.subject : '')}" placeholder="e.g., Computer Science" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="res-content">Notes / Summary *</label>
            <textarea id="res-content" class="form-control" required placeholder="Write your study notes or description...">${escapeHtml(existing ? existing.content : '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="res-url">Reference URL (optional)</label>
              <input id="res-url" type="url" class="form-control" value="${escapeHtml(existing ? existing.url : '')}" placeholder="https://..." />
            </div>
            <div class="form-group">
              <label class="form-label" for="res-tags">Tags (comma-separated)</label>
              <input id="res-tags" type="text" class="form-control" value="${escapeHtml(existing ? (existing.tags || []).join(', ') : '')}" placeholder="exam, summary, week-4" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="res-vis">Visibility</label>
            <select id="res-vis" class="form-control">
              <option value="private" ${!existing || existing.visibility === 'private' ? 'selected' : ''}>Private (Only you)</option>
              <option value="public" ${existing && existing.visibility === 'public' ? 'selected' : ''}>Public (Visible in Shared Resources &amp; Explore)</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary btn-full">${existing ? 'Save Changes' : 'Save Resource'}</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('res-modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = document.getElementById('res-title').value.trim();
          const subject = document.getElementById('res-subject').value.trim();
          const contentText = document.getElementById('res-content').value.trim();
          if (!title || !subject || !contentText) return;

          const payload = {
            title,
            type: document.getElementById('res-type').value,
            subject,
            content: contentText,
            url: document.getElementById('res-url').value.trim(),
            tags: document.getElementById('res-tags').value.split(',').map((t) => t.trim()).filter(Boolean),
            visibility: document.getElementById('res-vis').value,
            updatedAt: new Date().toISOString()
          };

          updateWorkspace(user.id, (w) => {
            if (existing) {
              const target = w.resources.find((r) => r.id === existing.id);
              Object.assign(target, payload);
              logActivity(w, 'res-edit', 'Learning', `Updated note "${payload.title}".`);
            } else {
              w.resources.unshift({
                id: uid('res'),
                ...payload,
                isSample: false,
                createdAt: new Date().toISOString()
              });
              logActivity(w, 'res-add', payload.visibility === 'public' ? 'Sharing' : 'Learning', `Created ${payload.type.toLowerCase()} "${payload.title}".`);
            }
            return w;
          });

          Modal.close();
          showToast(existing ? 'Resource updated.' : 'Resource saved!', 'success');
          renderWorkspaceShell(uiState.currentRoute, user);
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. Projects View
     ------------------------------------------------------------------------ */
  function renderProjectsView(container, user, ws) {
    const docsMap = Object.fromEntries((ws.documents || []).map((d) => [d.id, d]));
    const achMap = Object.fromEntries((ws.achievements || []).map((a) => [a.id, a]));

    let projects = ws.projects || [];
    if (uiState.projStatus !== 'all') projects = projects.filter((p) => p.status === uiState.projStatus);
    if (uiState.projCategory !== 'all') projects = projects.filter((p) => p.category === uiState.projCategory);
    if (uiState.projSearch.trim()) {
      const q = uiState.projSearch.trim().toLowerCase();
      projects = projects.filter((p) => `${p.title} ${p.description} ${p.category} ${(p.collaborators || []).join(' ')}`.toLowerCase().includes(q));
    }

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="toolbar-filters">
          <div class="search-input-wrap">
            ${ICONS.search}
            <input type="search" id="proj-search-input" class="form-control" placeholder="Search projects..." value="${escapeHtml(uiState.projSearch)}" />
          </div>
          <select id="proj-status-filter" class="form-control">
            <option value="all">All Statuses</option>
            <option value="Planning" ${uiState.projStatus === 'Planning' ? 'selected' : ''}>Planning</option>
            <option value="In Progress" ${uiState.projStatus === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Completed" ${uiState.projStatus === 'Completed' ? 'selected' : ''}>Completed</option>
          </select>
          <select id="proj-cat-filter" class="form-control">
            <option value="all">All Categories</option>
            ${PROJECT_CATEGORIES.map((c) => `<option value="${c}" ${uiState.projCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <button type="button" id="add-proj-btn" class="btn btn-primary btn-sm">+ Start Project</button>
      </div>

      ${projects.length ? `
        <div class="cards-grid-2">
          ${projects.map((p) => {
            const pct = p.status === 'Completed' ? 100 : p.status === 'In Progress' ? 55 : 20;
            const linkedDocs = (p.documentIds || []).map((id) => docsMap[id]).filter(Boolean);
            const linkedAchs = (p.achievementIds || []).map((id) => achMap[id]).filter(Boolean);
            return `
              <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.8rem;">
                <div>
                  <div class="flex-between mb-1">
                    <div class="flex-center">
                      <span class="badge badge-creation">${escapeHtml(p.category)}</span>
                      <span class="badge ${p.status === 'Completed' ? 'badge-teal' : p.status === 'In Progress' ? 'badge-violet' : 'badge-neutral'}">${escapeHtml(p.status)}</span>
                    </div>
                    <div class="flex-center">
                      ${p.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                      <span class="badge ${p.visibility === 'public' ? 'badge-public' : 'badge-private'}">${p.visibility === 'public' ? 'Public' : 'Private'}</span>
                    </div>
                  </div>
                  <h3>${escapeHtml(p.title)}</h3>
                  <p class="text-sm">${escapeHtml(p.description)}</p>
                  <div class="mb-2">
                    <div class="flex-between text-muted" style="font-size:0.78rem; margin-bottom:0.25rem;">
                      <span>Progress (${escapeHtml(p.status)})</span>
                      <span>${pct}%</span>
                    </div>
                    <div class="progress-track progress-track-sm"><div class="progress-fill" style="width:${pct}%; background:var(--dim-creation);"></div></div>
                  </div>
                  <div class="text-muted text-sm">
                    Dates: ${formatDate(p.startDate)} ${p.completionDate ? `→ ${formatDate(p.completionDate)}` : '(Ongoing)'}
                  </div>
                  ${(p.collaborators || []).length ? `<div class="text-muted text-sm mt-1">Collaborators: ${p.collaborators.map(escapeHtml).join(', ')}</div>` : ''}
                  ${(linkedDocs.length || linkedAchs.length) ? `
                    <div class="flex-center mt-1">
                      ${linkedDocs.map((d) => `<span class="badge badge-learning">Doc: ${escapeHtml(d.name)}</span>`).join('')}
                      ${linkedAchs.map((a) => `<span class="badge badge-achievements">Milestone: ${escapeHtml(a.title)}</span>`).join('')}
                    </div>
                  ` : ''}
                </div>
                <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.7rem;">
                  <span class="text-muted" style="font-size:0.76rem;">${p.inPortfolio ? 'In Portfolio' : 'Not in Portfolio'}</span>
                  <div class="flex-center">
                    <button type="button" class="btn btn-outline btn-sm proj-edit-btn" data-id="${escapeHtml(p.id)}">Edit</button>
                    <button type="button" class="btn btn-ghost btn-sm proj-del-btn" data-id="${escapeHtml(p.id)}" style="color:#B9382C;">Delete</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.projects}</div>
          <h3>No projects match your filters</h3>
          <p class="text-muted">Create a project and link your Vault documents and achievements to track your creations.</p>
          <button type="button" id="empty-add-proj-btn" class="btn btn-primary mt-1">+ Start a Project</button>
        </div>
      `}
    `;

    document.getElementById('add-proj-btn').addEventListener('click', () => openProjectModal(user));
    const emptyBtn = document.getElementById('empty-add-proj-btn');
    if (emptyBtn) emptyBtn.addEventListener('click', () => openProjectModal(user));

    const searchEl = document.getElementById('proj-search-input');
    searchEl.addEventListener('input', (e) => {
      uiState.projSearch = e.target.value;
      renderProjectsView(container, user, getWorkspace(user.id));
      const next = document.getElementById('proj-search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });

    document.getElementById('proj-status-filter').addEventListener('change', (e) => {
      uiState.projStatus = e.target.value;
      renderProjectsView(container, user, getWorkspace(user.id));
    });

    document.getElementById('proj-cat-filter').addEventListener('change', (e) => {
      uiState.projCategory = e.target.value;
      renderProjectsView(container, user, getWorkspace(user.id));
    });

    container.querySelectorAll('.proj-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openProjectModal(user, btn.dataset.id));
    });

    container.querySelectorAll('.proj-del-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        Modal.confirm({
          title: 'Delete Project',
          message: 'Remove this project record?',
          confirmLabel: 'Delete Project',
          onConfirm: () => {
            updateWorkspace(user.id, (w) => {
              const target = w.projects.find((p) => p.id === id);
              w.projects = w.projects.filter((p) => p.id !== id);
              if (target) logActivity(w, 'prj-del', 'Creation', `Deleted project "${target.title}".`);
              return w;
            });
            showToast('Project deleted.');
            renderWorkspaceShell('projects', user);
          }
        });
      });
    });
  }

  function openProjectModal(user, editId = null) {
    const ws = getWorkspace(user.id);
    const existing = editId ? ws.projects.find((p) => p.id === editId) : null;
    const docs = ws.documents || [];
    const achievements = ws.achievements || [];
    const semesters = ws.semesters || [];

    Modal.open({
      title: existing ? 'Edit Project' : 'Start New Project',
      subtitle: 'Link related documents and achievements to keep your workspace connected.',
      large: true,
      bodyHtml: `
        <form id="proj-modal-form">
          <div class="form-group">
            <label class="form-label" for="proj-title">Project Title *</label>
            <input id="proj-title" type="text" class="form-control" required value="${escapeHtml(existing ? existing.title : '')}" placeholder="e.g., Campus Energy Dashboard" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="proj-category">Category</label>
              <select id="proj-category" class="form-control">
                ${PROJECT_CATEGORIES.map((c) => `<option value="${c}" ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="proj-status">Status</label>
              <select id="proj-status" class="form-control">
                ${['Planning', 'In Progress', 'Completed'].map((s) => `<option value="${s}" ${existing && existing.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="proj-start">Start Date</label>
              <input id="proj-start" type="date" class="form-control" value="${escapeHtml(existing ? existing.startDate : new Date().toISOString().slice(0, 10))}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="proj-end">Completion Date</label>
              <input id="proj-end" type="date" class="form-control" value="${escapeHtml(existing ? existing.completionDate : '')}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="proj-desc">Description *</label>
            <textarea id="proj-desc" class="form-control" required placeholder="Describe goals, tools, and outcomes...">${escapeHtml(existing ? existing.description : '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="proj-collabs">Collaborators (comma-separated)</label>
              <input id="proj-collabs" type="text" class="form-control" value="${escapeHtml(existing ? (existing.collaborators || []).join(', ') : '')}" placeholder="e.g., Alex Kim, Priya Rao" />
            </div>
            <div class="form-group">
              <label class="form-label" for="proj-semester">Academic Semester</label>
              <select id="proj-semester" class="form-control">
                <option value="">Auto / Unassigned</option>
                ${semesters.map((s) => `<option value="${escapeHtml(s.id)}" ${existing && existing.semesterId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Related Documents</label>
              <div style="max-height:110px; overflow:auto; border:1px solid var(--border); border-radius:8px; padding:0.5rem;">
                ${docs.length ? docs.map((d) => `
                  <label class="checkbox-inline" style="display:flex; margin-bottom:0.25rem; font-size:0.83rem;">
                    <input type="checkbox" name="proj-docs" value="${escapeHtml(d.id)}" ${existing && (existing.documentIds || []).includes(d.id) ? 'checked' : ''} />
                    <span>${escapeHtml(d.name)}</span>
                  </label>
                `).join('') : '<span class="text-muted text-sm">No documents uploaded yet.</span>'}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Related Achievements</label>
              <div style="max-height:110px; overflow:auto; border:1px solid var(--border); border-radius:8px; padding:0.5rem;">
                ${achievements.length ? achievements.map((a) => `
                  <label class="checkbox-inline" style="display:flex; margin-bottom:0.25rem; font-size:0.83rem;">
                    <input type="checkbox" name="proj-achs" value="${escapeHtml(a.id)}" ${existing && (existing.achievementIds || []).includes(a.id) ? 'checked' : ''} />
                    <span>${escapeHtml(a.title)}</span>
                  </label>
                `).join('') : '<span class="text-muted text-sm">No achievements recorded yet.</span>'}
              </div>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="proj-vis">Visibility</label>
              <select id="proj-vis" class="form-control">
                <option value="private" ${!existing || existing.visibility === 'private' ? 'selected' : ''}>Private (Only you)</option>
                <option value="public" ${existing && existing.visibility === 'public' ? 'selected' : ''}>Public (Visible on Explore &amp; Public Profile)</option>
              </select>
            </div>
            <div class="form-group" style="justify-content:flex-end;">
              <label class="checkbox-inline">
                <input type="checkbox" id="proj-portfolio" ${existing && existing.inPortfolio ? 'checked' : ''} />
                <span>Include in my curated Portfolio</span>
              </label>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-full">${existing ? 'Save Project Changes' : 'Create Project'}</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('proj-modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = document.getElementById('proj-title').value.trim();
          const description = document.getElementById('proj-desc').value.trim();
          if (!title || !description) return;

          const selectedDocs = Array.from(document.querySelectorAll('input[name="proj-docs"]:checked')).map((el) => el.value);
          const selectedAchs = Array.from(document.querySelectorAll('input[name="proj-achs"]:checked')).map((el) => el.value);

          const payload = {
            title,
            category: document.getElementById('proj-category').value,
            status: document.getElementById('proj-status').value,
            startDate: document.getElementById('proj-start').value,
            completionDate: document.getElementById('proj-end').value,
            description,
            collaborators: document.getElementById('proj-collabs').value.split(',').map((c) => c.trim()).filter(Boolean),
            semesterId: document.getElementById('proj-semester').value,
            documentIds: selectedDocs,
            achievementIds: selectedAchs,
            visibility: document.getElementById('proj-vis').value,
            inPortfolio: document.getElementById('proj-portfolio').checked
          };

          updateWorkspace(user.id, (w) => {
            if (existing) {
              const target = w.projects.find((p) => p.id === existing.id);
              Object.assign(target, payload);
              if (!w.settings || w.settings.notifyProjects !== false) {
                logActivity(w, 'prj-edit', 'Creation', `Updated project "${payload.title}" (${payload.status}).`);
              }
            } else {
              w.projects.unshift({
                id: uid('prj'),
                ...payload,
                isSample: false,
                createdAt: new Date().toISOString()
              });
              if (!w.settings || w.settings.notifyProjects !== false) {
                logActivity(w, 'prj-add', 'Creation', `Started project "${payload.title}" (${payload.status}).`);
              }
            }
            return w;
          });

          Modal.close();
          showToast(existing ? 'Project updated.' : 'Project created!', 'success');
          renderWorkspaceShell(uiState.currentRoute, user);
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. Growth Journey View
     ------------------------------------------------------------------------ */
  function renderGrowthJourneyView(container, user, ws, metrics) {
    const semesters = ws.semesters || [];

    const matchesSemester = (dateStr, itemSemId, sem) => {
      if (itemSemId) return itemSemId === sem.id;
      if (!dateStr || !sem.startDate || !sem.endDate) return false;
      const d = dateStr.slice(0, 10);
      return d >= sem.startDate && d <= sem.endDate;
    };

    container.innerHTML = `
      <div class="card card-lavender mb-3">
        <div class="flex-between">
          <div>
            <span class="badge badge-violet mb-1">Authentic Progress Engine</span>
            <h2 style="margin-bottom:0.25rem;">Level ${metrics.currentLevel.level} &mdash; ${metrics.currentLevel.name}</h2>
            <p class="text-sm" style="margin:0;">Calculated strictly from your ${metrics.counts.docs} documents, ${metrics.counts.resources} resources, ${metrics.counts.achievements} achievements, ${metrics.counts.projects} projects, and ${metrics.counts.publicItems} shared items (${metrics.totalPoints} pts total).</p>
          </div>
          <button type="button" id="add-semester-btn" class="btn btn-primary btn-sm">+ Configure Semester</button>
        </div>
        <div class="mt-2">
          <div class="progress-track"><div class="progress-fill" style="width:${metrics.levelProgress}%;"></div></div>
        </div>
      </div>

      <div class="card mb-3">
        <h3 class="mb-2">Growth Badges (${metrics.unlockedBadgesCount} / ${metrics.badges.length} Unlocked)</h3>
        <div class="badges-grid">
          ${metrics.badges.map((b) => `
            <div class="card badge-card ${b.unlocked ? '' : 'is-locked'}">
              <div class="flex-between">
                <span class="badge badge-${b.dimension.toLowerCase()}">${b.dimension}</span>
                <span class="badge ${b.unlocked ? 'badge-teal' : 'badge-neutral'}">${b.unlocked ? 'Unlocked' : 'Locked'}</span>
              </div>
              <h4 style="margin:0.25rem 0 0;">${escapeHtml(b.title)}</h4>
              <p class="text-sm" style="margin:0;">${escapeHtml(b.desc)}</p>
              <div class="text-muted" style="font-size:0.76rem; margin-top:auto;">Progress: ${escapeHtml(b.progress)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="flex-between mb-2">
        <h3 style="margin:0;">Semester-Wise Development Timeline</h3>
      </div>

      <div class="timeline">
        ${semesters.map((sem) => {
          const semAchs = (ws.achievements || []).filter((a) => matchesSemester(a.date, a.semesterId, sem));
          const semProjs = (ws.projects || []).filter((p) => matchesSemester(p.completionDate || p.startDate, p.semesterId, sem));
          const semRes = (ws.resources || []).filter((r) => matchesSemester(r.createdAt, null, sem));
          const semDocs = (ws.documents || []).filter((d) => matchesSemester(d.uploadedAt, null, sem));

          return `
            <div class="timeline-item card">
              <span class="timeline-dot"></span>
              <div class="flex-between mb-1">
                <div>
                  <h3 style="margin:0;">${escapeHtml(sem.name)}</h3>
                  <span class="text-muted" style="font-size:0.82rem;">${escapeHtml(sem.period || `${sem.startDate} to ${sem.endDate}`)}</span>
                </div>
                <div class="flex-center">
                  <span class="badge badge-achievements">${semAchs.length} Achievements</span>
                  <span class="badge badge-creation">${semProjs.length} Projects</span>
                  <span class="badge badge-learning">${semRes.length + semDocs.length} Learning Items</span>
                  <button type="button" class="btn btn-outline btn-sm sem-edit-btn" data-id="${escapeHtml(sem.id)}">Edit</button>
                </div>
              </div>

              ${(semAchs.length || semProjs.length || semRes.length) ? `
                <div class="cards-grid-2 mt-2">
                  ${semAchs.map((a) => `
                    <div style="padding:0.7rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                      <span class="badge badge-achievements">Achievement</span>
                      <div class="fw-600 mt-1">${escapeHtml(a.title)}</div>
                      <div class="text-muted" style="font-size:0.78rem;">${formatDate(a.date)}</div>
                    </div>
                  `).join('')}
                  ${semProjs.map((p) => `
                    <div style="padding:0.7rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                      <span class="badge badge-creation">Project &bull; ${escapeHtml(p.status)}</span>
                      <div class="fw-600 mt-1">${escapeHtml(p.title)}</div>
                      <div class="text-muted" style="font-size:0.78rem;">${formatDate(p.completionDate || p.startDate)}</div>
                    </div>
                  `).join('')}
                  ${semRes.map((r) => `
                    <div style="padding:0.7rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                      <span class="badge badge-learning">${escapeHtml(r.type)}</span>
                      <div class="fw-600 mt-1">${escapeHtml(r.title)}</div>
                      <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(r.subject)}</div>
                    </div>
                  `).join('')}
                </div>
              ` : `<p class="text-muted text-sm" style="margin:0.4rem 0 0;">No records mapped to this semester period yet.</p>`}
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('add-semester-btn').addEventListener('click', () => openSemesterModal(user));
    container.querySelectorAll('.sem-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => openSemesterModal(user, btn.dataset.id));
    });
  }

  function openSemesterModal(user, editId = null) {
    const ws = getWorkspace(user.id);
    const existing = editId ? ws.semesters.find((s) => s.id === editId) : null;

    Modal.open({
      title: existing ? 'Configure Semester' : 'Add Academic Period / Semester',
      bodyHtml: `
        <form id="sem-modal-form">
          <div class="form-group">
            <label class="form-label" for="sem-name">Semester Name *</label>
            <input id="sem-name" type="text" class="form-control" required value="${escapeHtml(existing ? existing.name : '')}" placeholder="e.g., Fall 2026" />
          </div>
          <div class="form-group">
            <label class="form-label" for="sem-period">Display Period Label</label>
            <input id="sem-period" type="text" class="form-control" value="${escapeHtml(existing ? existing.period : '')}" placeholder="e.g., Sep 2026 – Dec 2026" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="sem-start">Start Date *</label>
              <input id="sem-start" type="date" class="form-control" required value="${escapeHtml(existing ? existing.startDate : '2026-09-01')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="sem-end">End Date *</label>
              <input id="sem-end" type="date" class="form-control" required value="${escapeHtml(existing ? existing.endDate : '2026-12-31')}" />
            </div>
          </div>
          <div class="flex-between">
            ${existing && ws.semesters.length > 1 ? `<button type="button" id="sem-del-btn" class="btn btn-danger">Delete Semester</button>` : '<span></span>'}
            <button type="submit" class="btn btn-primary">${existing ? 'Save Semester' : 'Add Semester'}</button>
          </div>
        </form>
      `,
      onOpen: () => {
        document.getElementById('sem-modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = document.getElementById('sem-name').value.trim();
          const startDate = document.getElementById('sem-start').value;
          const endDate = document.getElementById('sem-end').value;
          const period = document.getElementById('sem-period').value.trim() || `${formatDate(startDate)} – ${formatDate(endDate)}`;
          if (!name) return;

          updateWorkspace(user.id, (w) => {
            if (existing) {
              const t = w.semesters.find((s) => s.id === existing.id);
              Object.assign(t, { name, period, startDate, endDate });
            } else {
              w.semesters.push({ id: uid('sem'), name, period, startDate, endDate });
            }
            return w;
          });
          Modal.close();
          showToast('Semester configuration saved.', 'success');
          renderWorkspaceShell('growth-journey', user);
        });

        const delBtn = document.getElementById('sem-del-btn');
        if (delBtn) {
          delBtn.addEventListener('click', () => {
            updateWorkspace(user.id, (w) => {
              w.semesters = w.semesters.filter((s) => s.id !== existing.id);
              return w;
            });
            Modal.close();
            showToast('Semester removed.');
            renderWorkspaceShell('growth-journey', user);
          });
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. Portfolio View
     ------------------------------------------------------------------------ */
  function renderPortfolioView(container, user, ws) {
    const achievements = ws.achievements || [];
    const projects = ws.projects || [];
    const selectedAchs = achievements.filter((a) => a.inPortfolio);
    const selectedProjs = projects.filter((p) => p.inPortfolio);

    container.innerHTML = `
      <div class="page-toolbar no-print">
        <div>
          <h3 style="margin:0;">Curated Personal Portfolio</h3>
          <p class="text-muted" style="margin:0;">Select which saved records belong in your academic &amp; professional portfolio. Only items marked Public appear on your public profile.</p>
        </div>
        <div class="flex-center">
          <button type="button" id="curate-portfolio-btn" class="btn btn-primary btn-sm">Curate Portfolio Items</button>
          ${ws.profile.isPublic ? `<a href="#public-profile/${escapeHtml(user.id)}" class="btn btn-outline btn-sm">View Public Profile</a>` : ''}
          <button type="button" id="print-portfolio-btn" class="btn btn-outline btn-sm">Print / Save PDF</button>
        </div>
      </div>

      <div class="card mb-3">
        <div class="flex-between">
          <div class="flex-center" style="gap:1rem;">
            <div class="avatar avatar-lg">${ws.profile.avatarDataUrl ? `<img src="${escapeHtml(ws.profile.avatarDataUrl)}" alt="${escapeHtml(ws.profile.fullName)}" />` : escapeHtml(getInitials(ws.profile.fullName))}</div>
            <div>
              <h2 style="margin-bottom:0.2rem;">${escapeHtml(ws.profile.fullName)}</h2>
              <div class="fw-600" style="color:var(--violet);">${escapeHtml(ws.profile.headline || ws.profile.major || 'Student Portfolio')}</div>
              <div class="text-muted text-sm">${escapeHtml([ws.profile.institution, ws.profile.academicYear, ws.profile.location].filter(Boolean).join(' • '))}</div>
            </div>
          </div>
          <span class="badge ${ws.profile.isPublic ? 'badge-public' : 'badge-private'}">${ws.profile.isPublic ? 'Public Profile Active' : 'Profile Private'}</span>
        </div>
        ${ws.profile.bio ? `<p class="mt-2" style="margin-bottom:0;">${escapeHtml(ws.profile.bio)}</p>` : ''}
      </div>

      ${(!selectedProjs.length && !selectedAchs.length) ? `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.portfolio}</div>
          <h3>Your portfolio is waiting to be curated</h3>
          <p class="text-muted">Click "Curate Portfolio Items" above to select your best projects, certifications, and milestones.</p>
        </div>
      ` : `
        ${selectedProjs.length ? `
          <h3 class="mb-1">Selected Projects (${selectedProjs.length})</h3>
          <div class="cards-grid-2 mb-3">
            ${selectedProjs.map((p) => `
              <div class="card">
                <div class="flex-between mb-1">
                  <span class="badge badge-creation">${escapeHtml(p.category)}</span>
                  <div class="flex-center">
                    <span class="badge badge-neutral">${escapeHtml(p.status)}</span>
                    <span class="badge ${p.visibility === 'public' ? 'badge-public' : 'badge-private'}">${p.visibility === 'public' ? 'Public' : 'Private (hidden publicly)'}</span>
                  </div>
                </div>
                <h4>${escapeHtml(p.title)}</h4>
                <p class="text-sm">${escapeHtml(p.description)}</p>
                <div class="text-muted" style="font-size:0.78rem;">${formatDate(p.startDate)} ${p.completionDate ? `→ ${formatDate(p.completionDate)}` : ''}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${selectedAchs.length ? `
          <h3 class="mb-1">Selected Achievements &amp; Certifications (${selectedAchs.length})</h3>
          <div class="cards-grid-2">
            ${selectedAchs.map((a) => `
              <div class="card">
                <div class="flex-between mb-1">
                  <span class="badge badge-achievements">${escapeHtml(a.category)}</span>
                  <span class="badge ${a.visibility === 'public' ? 'badge-public' : 'badge-private'}">${a.visibility === 'public' ? 'Public' : 'Private (hidden publicly)'}</span>
                </div>
                <h4>${escapeHtml(a.title)}</h4>
                <p class="text-sm">${escapeHtml(a.description)}</p>
                <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(a.organisation || '')} &bull; ${formatDate(a.date)}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      `}
    `;

    document.getElementById('print-portfolio-btn').addEventListener('click', () => window.print());
    document.getElementById('curate-portfolio-btn').addEventListener('click', () => {
      Modal.open({
        title: 'Curate Portfolio Records',
        subtitle: 'Choose which saved projects and achievements appear in your Portfolio.',
        large: true,
        bodyHtml: `
          <form id="curate-form">
            <h4 class="mb-1">Projects</h4>
            <div class="mb-2" style="max-height:170px; overflow:auto; border:1px solid var(--border); border-radius:8px; padding:0.75rem;">
              ${projects.length ? projects.map((p) => `
                <label class="checkbox-inline" style="display:flex; justify-content:space-between; margin-bottom:0.4rem;">
                  <span style="display:inline-flex; align-items:center; gap:0.5rem;">
                    <input type="checkbox" name="curate-prj" value="${escapeHtml(p.id)}" ${p.inPortfolio ? 'checked' : ''} />
                    <span>${escapeHtml(p.title)}</span>
                  </span>
                  <span class="badge ${p.visibility === 'public' ? 'badge-public' : 'badge-private'}">${p.visibility}</span>
                </label>
              `).join('') : '<p class="text-muted text-sm" style="margin:0;">No projects created yet.</p>'}
            </div>
            <h4 class="mb-1">Achievements &amp; Certifications</h4>
            <div class="mb-2" style="max-height:170px; overflow:auto; border:1px solid var(--border); border-radius:8px; padding:0.75rem;">
              ${achievements.length ? achievements.map((a) => `
                <label class="checkbox-inline" style="display:flex; justify-content:space-between; margin-bottom:0.4rem;">
                  <span style="display:inline-flex; align-items:center; gap:0.5rem;">
                    <input type="checkbox" name="curate-ach" value="${escapeHtml(a.id)}" ${a.inPortfolio ? 'checked' : ''} />
                    <span>${escapeHtml(a.title)}</span>
                  </span>
                  <span class="badge ${a.visibility === 'public' ? 'badge-public' : 'badge-private'}">${a.visibility}</span>
                </label>
              `).join('') : '<p class="text-muted text-sm" style="margin:0;">No achievements recorded yet.</p>'}
            </div>
            <button type="submit" class="btn btn-primary btn-full">Save Portfolio Selection</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('curate-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const prjIds = new Set(Array.from(document.querySelectorAll('input[name="curate-prj"]:checked')).map((el) => el.value));
            const achIds = new Set(Array.from(document.querySelectorAll('input[name="curate-ach"]:checked')).map((el) => el.value));
            updateWorkspace(user.id, (w) => {
              w.projects.forEach((p) => { p.inPortfolio = prjIds.has(p.id); });
              w.achievements.forEach((a) => { a.inPortfolio = achIds.has(a.id); });
              logActivity(w, 'portfolio', 'Sharing', `Updated curated Portfolio (${prjIds.size} projects, ${achIds.size} achievements).`);
              return w;
            });
            Modal.close();
            showToast('Portfolio updated.', 'success');
            renderWorkspaceShell('portfolio', user);
          });
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     10. Profile & My Story View
     ------------------------------------------------------------------------ */
  function buildRealMyStory(ws) {
    const p = ws.profile;
    const paragraphs = [];

    const introParts = [];
    if (p.fullName) introParts.push(`${p.fullName} is`);
    if (p.academicYear && p.major) introParts.push(`a ${p.academicYear} student studying ${p.major}`);
    else if (p.major) introParts.push(`studying ${p.major}`);
    else introParts.push('a student documenting their academic journey');
    if (p.institution) introParts.push(`at ${p.institution}`);
    paragraphs.push(introParts.join(' ') + '.');

    if (ws.documents.length || ws.resources.length) {
      paragraphs.push(`In their Learning space, they have organised ${ws.documents.length} document${ws.documents.length === 1 ? '' : 's'} inside the Vault and authored ${ws.resources.length} study note${ws.resources.length === 1 ? '' : 's'} and reference resource${ws.resources.length === 1 ? '' : 's'}.`);
    }

    if (ws.achievements.length) {
      const sorted = [...ws.achievements].sort((a, b) => new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt));
      const titles = sorted.slice(-3).map((a) => `"${a.title}" (${formatDate(a.date)})`).join(', ');
      paragraphs.push(`Across ${ws.achievements.length} recorded milestone${ws.achievements.length === 1 ? '' : 's'}, notable saved achievements include ${titles}.`);
    }

    if (ws.projects.length) {
      const completed = ws.projects.filter((pr) => pr.status === 'Completed');
      const ongoing = ws.projects.filter((pr) => pr.status !== 'Completed');
      paragraphs.push(`On the Creation side, they have documented ${ws.projects.length} project${ws.projects.length === 1 ? '' : 's'} (${completed.length} completed, ${ongoing.length} ongoing or planned).`);
    }

    if (paragraphs.length === 1) {
      paragraphs.push('As you add real documents, study notes, achievements, and projects, your My Story narrative will grow automatically from those saved records.');
    }

    return paragraphs;
  }

  function renderProfileView(container, user, ws, metrics) {
    const p = ws.profile;
    const storyParagraphs = buildRealMyStory(ws);
    const selectedAchievements = (ws.achievements || []).filter((a) => a.inPortfolio);
    const selectedProjects = (ws.projects || []).filter((pr) => pr.inPortfolio);

    container.innerHTML = `
      <div class="card mb-3">
        <div class="flex-between" style="align-items:flex-start;">
          <div class="flex-center" style="gap:1.25rem; align-items:flex-start;">
            <div class="avatar avatar-xl">${p.avatarDataUrl ? `<img src="${escapeHtml(p.avatarDataUrl)}" alt="${escapeHtml(p.fullName)}" />` : escapeHtml(getInitials(p.fullName))}</div>
            <div>
              <h2 style="margin-bottom:0.2rem;">${escapeHtml(p.fullName)}</h2>
              <div class="fw-600 mb-1" style="color:var(--violet);">${escapeHtml(p.headline || p.major || 'Student')}</div>
              <div class="text-muted text-sm mb-1">${escapeHtml([p.institution, p.academicYear, p.graduationYear ? `Class of ${p.graduationYear}` : '', p.location].filter(Boolean).join(' • '))}</div>
              <p style="max-width:650px; margin-bottom:0.75rem;">${escapeHtml(p.bio || 'Add a short biography to introduce yourself.')}</p>
              <div class="flex-center">
                ${(p.skills || []).map((s) => `<span class="badge badge-violet">${escapeHtml(s)}</span>`).join('')}
                ${(p.interests || []).map((i) => `<span class="badge badge-neutral">${escapeHtml(i)}</span>`).join('')}
              </div>
            </div>
          </div>
          <div class="flex-center">
            <button type="button" id="toggle-profile-vis-btn" class="btn btn-sm ${p.isPublic ? 'btn-secondary' : 'btn-outline'}">
              ${p.isPublic ? 'Profile: Public' : 'Profile: Private'}
            </button>
            ${p.isPublic ? `<a href="#public-profile/${escapeHtml(user.id)}" class="btn btn-outline btn-sm">Preview Public View</a>` : ''}
            <button type="button" id="edit-profile-btn" class="btn btn-primary btn-sm">Edit Profile</button>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="card">
          <div class="flex-between mb-1">
            <h3 style="margin:0;">My Story</h3>
            <span class="badge badge-neutral">Generated from Saved Records</span>
          </div>
          ${storyParagraphs.map((para) => `<p>${escapeHtml(para)}</p>`).join('')}
        </div>

        <div class="card">
          <h3 class="mb-2">Growth Summary</h3>
          <div class="flex-between text-sm mb-1"><span>Growth Level</span><strong>Level ${metrics.currentLevel.level} (${metrics.currentLevel.name})</strong></div>
          <div class="flex-between text-sm mb-1"><span>Documents Vaulted</span><strong>${metrics.counts.docs}</strong></div>
          <div class="flex-between text-sm mb-1"><span>Achievements Recorded</span><strong>${metrics.counts.achievements}</strong></div>
          <div class="flex-between text-sm mb-1"><span>Projects Logged</span><strong>${metrics.counts.projects}</strong></div>
          <div class="flex-between text-sm"><span>Badges Unlocked</span><strong>${metrics.unlockedBadgesCount} / ${metrics.badges.length}</strong></div>
        </div>
      </div>

      <div class="cards-grid-2 mt-3">
        <div class="card">
          <div class="flex-between mb-2">
            <h3 style="margin:0;">Selected Achievements (${selectedAchievements.length})</h3>
            <a href="#portfolio" class="text-sm fw-600">Manage &rarr;</a>
          </div>
          ${selectedAchievements.length ? selectedAchievements.map((a) => `
            <div style="padding:0.65rem 0; border-bottom:1px solid var(--border);">
              <div class="fw-600">${escapeHtml(a.title)}</div>
              <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(a.category)} &bull; ${formatDate(a.date)}</div>
            </div>
          `).join('') : '<p class="text-muted text-sm" style="margin:0;">No achievements selected for Portfolio yet.</p>'}
        </div>

        <div class="card">
          <div class="flex-between mb-2">
            <h3 style="margin:0;">Selected Projects (${selectedProjects.length})</h3>
            <a href="#portfolio" class="text-sm fw-600">Manage &rarr;</a>
          </div>
          ${selectedProjects.length ? selectedProjects.map((pr) => `
            <div style="padding:0.65rem 0; border-bottom:1px solid var(--border);">
              <div class="fw-600">${escapeHtml(pr.title)}</div>
              <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(pr.category)} &bull; ${escapeHtml(pr.status)}</div>
            </div>
          `).join('') : '<p class="text-muted text-sm" style="margin:0;">No projects selected for Portfolio yet.</p>'}
        </div>
      </div>
    `;

    document.getElementById('toggle-profile-vis-btn').addEventListener('click', () => {
      let nowPublic = false;
      updateWorkspace(user.id, (w) => {
        w.profile.isPublic = !w.profile.isPublic;
        nowPublic = w.profile.isPublic;
        logActivity(w, 'profile-vis', 'Sharing', `Set student profile visibility to ${nowPublic ? 'Public' : 'Private'}.`);
        return w;
      });
      showToast(nowPublic ? 'Your profile is now visible on Explore & Public Profile.' : 'Your profile is now Private.', 'success');
      renderWorkspaceShell('profile', user);
    });

    document.getElementById('edit-profile-btn').addEventListener('click', () => openEditProfileModal(user));
  }

  function openEditProfileModal(user) {
    const ws = getWorkspace(user.id);
    const p = ws.profile;

    Modal.open({
      title: 'Edit Student Profile',
      large: true,
      bodyHtml: `
        <form id="edit-profile-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-name">Full Name *</label>
              <input id="prof-name" type="text" class="form-control" required value="${escapeHtml(p.fullName)}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-headline">Headline</label>
              <input id="prof-headline" type="text" class="form-control" value="${escapeHtml(p.headline || '')}" placeholder="e.g., CS Student • AI & Design" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="prof-avatar">Profile Picture (optional image upload, max 2 MB)</label>
            <input id="prof-avatar" type="file" accept="image/*" class="form-control" />
          </div>
          <div class="form-group">
            <label class="form-label" for="prof-bio">Short Biography</label>
            <textarea id="prof-bio" class="form-control">${escapeHtml(p.bio || '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-inst">Institution</label>
              <input id="prof-inst" type="text" class="form-control" value="${escapeHtml(p.institution || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-major">Major / Field of Study</label>
              <input id="prof-major" type="text" class="form-control" value="${escapeHtml(p.major || '')}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-year">Academic Year</label>
              <input id="prof-year" type="text" class="form-control" value="${escapeHtml(p.academicYear || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-grad">Expected Graduation</label>
              <input id="prof-grad" type="text" class="form-control" value="${escapeHtml(p.graduationYear || '')}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-loc">Location</label>
              <input id="prof-loc" type="text" class="form-control" value="${escapeHtml(p.location || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-skills">Skills (comma-separated)</label>
              <input id="prof-skills" type="text" class="form-control" value="${escapeHtml((p.skills || []).join(', '))}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="prof-interests">Interests (comma-separated)</label>
            <input id="prof-interests" type="text" class="form-control" value="${escapeHtml((p.interests || []).join(', '))}" />
          </div>
          <button type="submit" class="btn btn-primary btn-full">Save Profile</button>
        </form>
      `,
      onOpen: () => {
        let pendingAvatar = p.avatarDataUrl || '';
        document.getElementById('prof-avatar').addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (!file) return;
          if (file.size > 2 * 1024 * 1024) {
            showToast('Profile image must be under 2 MB.', 'warning');
            return;
          }
          const reader = new FileReader();
          reader.onload = () => { pendingAvatar = reader.result; };
          reader.readAsDataURL(file);
        });

        document.getElementById('edit-profile-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fullName = document.getElementById('prof-name').value.trim();
          if (!fullName) return;

          updateWorkspace(user.id, (w) => {
            w.profile = {
              ...w.profile,
              fullName,
              headline: document.getElementById('prof-headline').value.trim(),
              bio: document.getElementById('prof-bio').value.trim(),
              institution: document.getElementById('prof-inst').value.trim(),
              major: document.getElementById('prof-major').value.trim(),
              academicYear: document.getElementById('prof-year').value.trim(),
              graduationYear: document.getElementById('prof-grad').value.trim(),
              location: document.getElementById('prof-loc').value.trim(),
              skills: document.getElementById('prof-skills').value.split(',').map((s) => s.trim()).filter(Boolean),
              interests: document.getElementById('prof-interests').value.split(',').map((s) => s.trim()).filter(Boolean),
              avatarDataUrl: pendingAvatar
            };
            logActivity(w, 'profile', 'Sharing', 'Updated student profile information.');
            return w;
          });

          // Keep user's display name synced in gs_users
          const users = getUsers();
          const u = users.find((x) => x.id === user.id);
          if (u) {
            u.fullName = fullName;
            saveUsers(users);
          }

          Modal.close();
          showToast('Profile updated across GrowthSpace.', 'success');
          renderWorkspaceShell(uiState.currentRoute, user);
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. Shared Resources View
     ------------------------------------------------------------------------ */
  function renderSharedResourcesView(container, user, ws) {
    const pubResources = (ws.resources || []).filter((r) => normalizeVisibility(r.visibility, 'only_me') === 'everyone');
    const pubProjects = (ws.projects || []).filter((p) => normalizeVisibility(p.visibility, 'only_me') === 'everyone');
    const pubAchievements = (ws.achievements || []).filter((a) => normalizeVisibility(a.visibility, 'only_me') === 'everyone');

    const { publicItems } = collectPublicDirectory();
    const bookmarkKeys = new Set(ws.bookmarks || []);
    const bookmarkedItems = publicItems.filter((i) => bookmarkKeys.has(i.key));

    container.innerHTML = `
      <div class="card mb-3">
        <div class="flex-between mb-2">
          <div>
            <h3 style="margin:0;">My Published Records</h3>
            <p class="text-muted text-sm" style="margin:0;">Only items you explicitly published appear here and on Explore. Switching any item to Private removes it immediately.</p>
          </div>
          <a href="#explore" class="btn btn-outline btn-sm">Browse Explore</a>
        </div>

        ${(pubResources.length || pubProjects.length || pubAchievements.length) ? `
          <div class="cards-grid-3">
            ${pubResources.map((r) => `
              <div class="card">
                <span class="badge badge-learning mb-1">Published Resource</span>
                <h4>${escapeHtml(r.title)}</h4>
                <p class="text-sm">${escapeHtml(r.subject)}</p>
                <button type="button" class="btn btn-outline btn-sm unpublish-btn" data-type="resources" data-id="${escapeHtml(r.id)}">Make Private</button>
              </div>
            `).join('')}
            ${pubProjects.map((p) => `
              <div class="card">
                <span class="badge badge-creation mb-1">Published Project</span>
                <h4>${escapeHtml(p.title)}</h4>
                <p class="text-sm">${escapeHtml(p.category)}</p>
                <button type="button" class="btn btn-outline btn-sm unpublish-btn" data-type="projects" data-id="${escapeHtml(p.id)}">Make Private</button>
              </div>
            `).join('')}
            ${pubAchievements.map((a) => `
              <div class="card">
                <span class="badge badge-achievements mb-1">Published Achievement</span>
                <h4>${escapeHtml(a.title)}</h4>
                <p class="text-sm">${escapeHtml(a.category)}</p>
                <button type="button" class="btn btn-outline btn-sm unpublish-btn" data-type="achievements" data-id="${escapeHtml(a.id)}">Make Private</button>
              </div>
            `).join('')}
          </div>
        ` : `<p class="text-muted" style="margin:0;">You currently have no publicly shared records. Everything in your workspace is Private.</p>`}
      </div>

      <div class="card">
        <h3 class="mb-2">Saved Community Resources (${bookmarkedItems.length})</h3>
        ${bookmarkedItems.length ? `
          <div class="cards-grid-3">
            ${bookmarkedItems.map((item) => `
              <div class="card">
                <div class="flex-between mb-1">
                  <span class="badge badge-sharing">${escapeHtml(item.kind.toUpperCase())}</span>
                  <span class="text-muted" style="font-size:0.76rem;">By ${escapeHtml(item.ownerName)}</span>
                </div>
                <h4>${escapeHtml(item.title)}</h4>
                <p class="text-sm">${escapeHtml(item.description)}</p>
                <div class="flex-between">
                  ${item.url ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="text-sm fw-600">Open Link</a>` : '<span></span>'}
                  <button type="button" class="btn btn-ghost btn-sm remove-bookmark-btn" data-key="${escapeHtml(item.key)}">Remove</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<p class="text-muted" style="margin:0;">Bookmark public notes and resources from Explore to keep them handy here.</p>`}
      </div>
    `;

    container.querySelectorAll('.unpublish-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const listKey = btn.dataset.type;
        const id = btn.dataset.id;
        updateWorkspace(user.id, (w) => {
          const item = (w[listKey] || []).find((x) => x.id === id);
          if (item) {
            item.visibility = 'private';
            logActivity(w, 'unpublish', 'Sharing', `Made "${item.title}" private (removed from public views).`);
          }
          return w;
        });
        showToast('Item set to Private and removed from public views.', 'success');
        renderWorkspaceShell('shared-resources', user);
      });
    });

    container.querySelectorAll('.remove-bookmark-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key;
        updateWorkspace(user.id, (w) => {
          w.bookmarks = (w.bookmarks || []).filter((k) => k !== key);
          return w;
        });
        showToast('Bookmark removed.');
        renderWorkspaceShell('shared-resources', user);
      });
    });
  }

  /* ------------------------------------------------------------------------
     12. Settings View
     ------------------------------------------------------------------------ */
  function renderSettingsView(container, user, ws, metrics) {
    const s = ws.settings || {};

    container.innerHTML = `
      <div class="cards-grid-2">
        <div class="card">
          <h3>Account Information</h3>
          <p class="text-muted text-sm">Front-end browser demo account stored locally in <code>localStorage</code>.</p>
          <form id="settings-account-form">
            <div class="form-group">
              <label class="form-label" for="set-email">Email Address</label>
              <input id="set-email" type="email" class="form-control" value="${escapeHtml(user.email)}" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="set-pass">New Demo Password (leave blank to keep current)</label>
              <input id="set-pass" type="password" class="form-control" minlength="6" placeholder="Min. 6 characters" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Update Account</button>
          </form>
        </div>

        <div class="card">
          <h3>Privacy Controls</h3>
          <p class="text-muted text-sm">All records default to Private. Use these controls to manage your public footprint instantly.</p>
          <div class="form-group">
            <label class="checkbox-inline">
              <input type="checkbox" id="set-profile-public" ${ws.profile.isPublic ? 'checked' : ''} />
              <span>Make my Student Profile publicly discoverable on Explore</span>
            </label>
          </div>
          <div class="flex-center mt-2">
            <button type="button" id="make-all-private-btn" class="btn btn-outline btn-sm">Make All Records &amp; Profile Private</button>
            <a href="#profile" class="btn btn-ghost btn-sm">Edit Profile Preferences</a>
          </div>
        </div>

        <div class="card">
          <h3>Notification Preferences</h3>
          <p class="text-muted text-sm">Choose which actions generate new Activity notifications.</p>
          <div class="form-group">
            <label class="checkbox-inline">
              <input type="checkbox" id="set-notif-uploads" ${s.notifyUploads !== false ? 'checked' : ''} />
              <span>Document upload alerts</span>
            </label>
          </div>
          <div class="form-group">
            <label class="checkbox-inline">
              <input type="checkbox" id="set-notif-ach" ${s.notifyAchievements !== false ? 'checked' : ''} />
              <span>Achievement milestone alerts</span>
            </label>
          </div>
          <div class="form-group">
            <label class="checkbox-inline">
              <input type="checkbox" id="set-notif-proj" ${s.notifyProjects !== false ? 'checked' : ''} />
              <span>Project status update alerts</span>
            </label>
          </div>
        </div>

        <div class="card">
          <h3>Appearance &amp; Swappable Themes</h3>
          <p class="text-muted text-sm">Switch between GrowthSpace colour themes instantly, and adjust card density or motion.</p>
          <div class="theme-grid" role="radiogroup" aria-label="Theme selection">
            ${THEMES.map((t) => {
              const activeTheme = s.theme || 'classic';
              const isActive = activeTheme === t.id;
              return `
                <button type="button" class="theme-swatch-card ${isActive ? 'active' : ''}" data-theme-pick="${t.id}" aria-pressed="${isActive}">
                  <div class="theme-swatch-bar">
                    ${t.swatches.map((hex) => `<span style="background:${hex};"></span>`).join('')}
                  </div>
                  <div class="theme-swatch-name">${escapeHtml(t.name)}</div>
                  <div class="theme-swatch-desc">${escapeHtml(t.desc)}</div>
                </button>
              `;
            }).join('')}
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="set-density">Card Density</label>
              <select id="set-density" class="form-control">
                <option value="comfortable" ${s.density !== 'compact' ? 'selected' : ''}>Comfortable</option>
                <option value="compact" ${s.density === 'compact' ? 'selected' : ''}>Compact</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="set-doc-view">Default Document View</label>
              <select id="set-doc-view" class="form-control">
                <option value="grid" ${s.defaultDocView !== 'list' ? 'selected' : ''}>Grid View</option>
                <option value="list" ${s.defaultDocView === 'list' ? 'selected' : ''}>List View</option>
              </select>
            </div>
          </div>
          <label class="checkbox-inline">
            <input type="checkbox" id="set-reduced-motion" ${s.reducedMotion ? 'checked' : ''} />
            <span>Reduce interface animations</span>
          </label>
        </div>

        <div class="card">
          <h3>Storage Information</h3>
          <p class="text-sm mb-1">Used: <strong>${formatBytes(metrics.usedBytes)}</strong> of <strong>500 MB</strong> demo capacity (${metrics.counts.docs} files)</p>
          <div class="progress-track mb-2"><div class="progress-fill" style="width:${metrics.storagePct.toFixed(1)}%;"></div></div>
          <div class="flex-center">
            <button type="button" id="clear-sample-btn" class="btn btn-outline btn-sm">Remove Sample Records</button>
          </div>
        </div>

        <div class="card">
          <h3>Session &amp; Sign Out</h3>
          <p class="text-muted text-sm">Signing out clears your active session from browser storage, refreshes the page immediately, and protects all private pages.</p>
          <button type="button" class="btn btn-danger sign-out-trigger">Sign Out &amp; Refresh</button>
        </div>
      </div>
    `;

    document.getElementById('settings-account-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const nextEmail = document.getElementById('set-email').value.trim().toLowerCase();
      const nextPass = document.getElementById('set-pass').value;
      if (!nextEmail) return;

      const users = getUsers();
      if (users.some((u) => u.id !== user.id && u.email.toLowerCase() === nextEmail)) {
        showToast('That email is already registered to another account.', 'error');
        return;
      }
      const target = users.find((u) => u.id === user.id);
      if (target) {
        target.email = nextEmail;
        if (nextPass && nextPass.length >= 6) target.password = nextPass;
        saveUsers(users);
        writeJSON(STORAGE_KEYS.SESSION, { userId: target.id, email: target.email, loggedInAt: new Date().toISOString() });
        showToast('Account settings saved.', 'success');
      }
    });

    document.getElementById('set-profile-public').addEventListener('change', (e) => {
      updateWorkspace(user.id, (w) => {
        w.profile.isPublic = e.target.checked;
        logActivity(w, 'privacy', 'Sharing', `Profile visibility set to ${e.target.checked ? 'Public' : 'Private'}.`);
        return w;
      });
      showToast(e.target.checked ? 'Profile is now Public.' : 'Profile is now Private.', 'success');
    });

    document.getElementById('make-all-private-btn').addEventListener('click', () => {
      Modal.confirm({
        title: 'Make All Records Private',
        message: 'Set your profile and every achievement, resource, and project back to Private? Nothing will appear on public pages.',
        confirmLabel: 'Make Everything Private',
        danger: false,
        onConfirm: () => {
          updateWorkspace(user.id, (w) => {
            w.profile.isPublic = false;
            w.achievements.forEach((a) => { a.visibility = 'private'; });
            w.resources.forEach((r) => { r.visibility = 'private'; });
            w.projects.forEach((p) => { p.visibility = 'private'; });
            logActivity(w, 'privacy', 'Sharing', 'Set all records and profile to Private.');
            return w;
          });
          showToast('All records and profile are now Private.', 'success');
          renderWorkspaceShell('settings', user);
        }
      });
    });

    const savePref = (key, val) => {
      updateWorkspace(user.id, (w) => {
        w.settings = w.settings || {};
        w.settings[key] = val;
        return w;
      });
      const updated = getWorkspace(user.id);
      applyUserPreferences(updated);
      if (key === 'defaultDocView') uiState.docViewMode = val;
      showToast('Preference saved.', 'success');
    };

    document.getElementById('set-notif-uploads').addEventListener('change', (e) => savePref('notifyUploads', e.target.checked));
    document.getElementById('set-notif-ach').addEventListener('change', (e) => savePref('notifyAchievements', e.target.checked));
    document.getElementById('set-notif-proj').addEventListener('change', (e) => savePref('notifyProjects', e.target.checked));
    document.getElementById('set-density').addEventListener('change', (e) => savePref('density', e.target.value));
    document.getElementById('set-doc-view').addEventListener('change', (e) => savePref('defaultDocView', e.target.value));
    document.getElementById('set-reduced-motion').addEventListener('change', (e) => savePref('reducedMotion', e.target.checked));

    container.querySelectorAll('[data-theme-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const themeId = btn.dataset.themePick;
        const themeObj = THEMES.find((t) => t.id === themeId);
        updateWorkspace(user.id, (w) => {
          w.settings = w.settings || {};
          w.settings.theme = themeId;
          return w;
        });
        applyUserPreferences(getWorkspace(user.id));
        container.querySelectorAll('[data-theme-pick]').forEach((el) => {
          const active = el.dataset.themePick === themeId;
          el.classList.toggle('active', active);
          el.setAttribute('aria-pressed', String(active));
        });
        showToast(`Theme switched to ${themeObj ? themeObj.name : themeId}.`, 'success');
      });
    });

    document.getElementById('clear-sample-btn').addEventListener('click', () => {
      Modal.confirm({
        title: 'Remove Sample Records',
        message: 'Delete all sample-labeled records from your workspace? Your own uploaded files and entries will remain untouched.',
        confirmLabel: 'Remove Sample Data',
        onConfirm: async () => {
          const sampleDocIds = (ws.documents || []).filter((d) => d.isSample).map((d) => d.id);
          for (const id of sampleDocIds) await VaultDB.deleteFile(id);
          updateWorkspace(user.id, (w) => {
            w.documents = w.documents.filter((d) => !d.isSample);
            w.achievements = w.achievements.filter((a) => !a.isSample);
            w.resources = w.resources.filter((r) => !r.isSample);
            w.projects = w.projects.filter((p) => !p.isSample);
            logActivity(w, 'cleanup', 'Learning', 'Removed sample demonstration records.');
            return w;
          });
          showToast('Sample records removed.', 'success');
          renderWorkspaceShell('settings', user);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Global Quick Add & Mobile Drawer Controls
     ------------------------------------------------------------------------ */
  function openQuickAddMenu(user) {
    Modal.open({
      title: 'Quick Add',
      subtitle: 'Jump straight into creating a new record in your GrowthSpace.',
      bodyHtml: `
        <div class="cards-grid-2">
          <button type="button" class="btn btn-outline" id="qa-menu-doc">Upload Document</button>
          <button type="button" class="btn btn-outline" id="qa-menu-ach">Add Achievement</button>
          <button type="button" class="btn btn-outline" id="qa-menu-res">Create Note / Resource</button>
          <button type="button" class="btn btn-outline" id="qa-menu-prj">Start Project</button>
        </div>
      `,
      onOpen: () => {
        document.getElementById('qa-menu-doc').addEventListener('click', () => openUploadModal(user));
        document.getElementById('qa-menu-ach').addEventListener('click', () => openAchievementModal(user));
        document.getElementById('qa-menu-res').addEventListener('click', () => openResourceModal(user));
        document.getElementById('qa-menu-prj').addEventListener('click', () => openProjectModal(user));
      }
    });
  }

  function closeMobileSidebar() {
    document.getElementById('workspace-sidebar').classList.remove('is-open');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  }

  /* ------------------------------------------------------------------------
     Bootstrap & Event Listeners
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', async () => {
    ensureDemoSeedData();
    ensureDemoRecruiterAccount();
    bindLogoFallbacks();

    const activeUser = getCurrentUser();
    if (activeUser) {
      const ws = getWorkspace(activeUser.id);
      if (ws && ws.documents) {
        await seedSampleBlobsForDocuments(ws.documents);
      }
    }

    // Modal close events
    document.getElementById('modal-close-btn').addEventListener('click', () => Modal.close());
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') Modal.close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') Modal.close();
    });

    // Public mobile nav toggle
    document.getElementById('public-mobile-toggle').addEventListener('click', () => {
      const menu = document.getElementById('public-mobile-menu');
      const isHidden = menu.classList.toggle('hidden');
      document.getElementById('public-mobile-toggle').setAttribute('aria-expanded', String(!isHidden));
    });

    // Workspace mobile sidebar toggles
    document.getElementById('sidebar-open-btn').addEventListener('click', () => {
      document.getElementById('workspace-sidebar').classList.add('is-open');
      document.getElementById('sidebar-backdrop').classList.remove('hidden');
    });
    document.getElementById('sidebar-close-btn').addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

    // Quick Add in topbar
    document.getElementById('topbar-quick-add-btn').addEventListener('click', () => {
      const u = getCurrentUser();
      if (!u) return;
      if (u.accountType === 'recruiter') navigate('recruiter-discover');
      else openQuickAddMenu(u);
    });

    // Delegated Sign Out listener (works everywhere, clears session & reloads immediately)
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('.sign-out-trigger');
      if (trigger) {
        e.preventDefault();
        signOutAndReload();
      }
    });

    // Prevent bfcache back-navigation from restoring private workspace after sign-out
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        renderCurrentRoute();
      }
    });

    window.addEventListener('hashchange', renderCurrentRoute);
    renderCurrentRoute();
  });
})();
