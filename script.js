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
  function collectPublicDirectory(viewerUser = null, simulatedRole = null) {
    const users = getUsers();
    const workspaces = getWorkspaces();
    const publicProfiles = [];
    const publicItems = [];

    for (const u of users) {
      if (u.accountType === 'recruiter') continue;
      if (viewerUser && !simulatedRole && viewerUser.id !== u.id && isUserBlocked(u.id, viewerUser.id)) continue;

      const rawWs = workspaces[u.id];
      if (!rawWs || !rawWs.profile) continue;
      const ws = hydrateWorkspaceRecord(rawWs, u);

      const pubAchievements = (ws.achievements || []).filter((a) => canViewerAccess(u.id, a.visibility, viewerUser, simulatedRole));
      const pubProjects = (ws.projects || []).filter((p) => canViewerAccess(u.id, p.visibility, viewerUser, simulatedRole));
      const pubResources = (ws.resources || []).filter((r) => canViewerAccess(u.id, r.visibility, viewerUser, simulatedRole));
      const pubMilestones = (ws.milestones || []).filter((m) => canViewerAccess(u.id, m.visibility, viewerUser, simulatedRole));
      const pubPortfolioCount =
        pubAchievements.filter((a) => a.inPortfolio).length +
        pubProjects.filter((p) => p.inPortfolio).length;

      const profileAccessible = canViewerAccess(u.id, ws.profile.visibility || (ws.profile.isPublic ? 'everyone' : 'only_me'), viewerUser, simulatedRole);
      if (profileAccessible && (ws.settings.discoveryVisible !== false || (viewerUser && viewerUser.id === u.id))) {
        publicProfiles.push({
          userId: u.id,
          username: u.username || ws.profile.username,
          profile: ws.profile,
          isSample: Boolean(u.isCommunityShowcase),
          pubCounts: {
            achievements: pubAchievements.length,
            projects: pubProjects.length,
            resources: pubResources.length,
            milestones: pubMilestones.length,
            portfolio: pubPortfolioCount
          }
        });
      }

      for (const r of pubResources) {
        publicItems.push({
          kind: 'resource',
          itemId: r.id,
          key: `${u.id}:res:${r.id}`,
          ownerId: u.id,
          ownerName: ws.profile.fullName,
          ownerUsername: u.username || ws.profile.username,
          ownerPublic: profileAccessible,
          visibility: normalizeVisibility(r.visibility, 'only_me'),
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
          itemId: p.id,
          key: `${u.id}:prj:${p.id}`,
          ownerId: u.id,
          ownerName: ws.profile.fullName,
          ownerUsername: u.username || ws.profile.username,
          ownerPublic: profileAccessible,
          visibility: normalizeVisibility(p.visibility, 'only_me'),
          title: p.title,
          subtitle: `${p.category} • ${p.status}`,
          description: p.description,
          category: p.category,
          techStack: p.techStack || [],
          githubUrl: p.githubUrl || '',
          demoUrl: p.demoUrl || '',
          date: p.completionDate || p.startDate || p.createdAt,
          inPortfolio: Boolean(p.inPortfolio),
          isSample: Boolean(p.isSample)
        });
      }

      for (const a of pubAchievements) {
        publicItems.push({
          kind: 'achievement',
          itemId: a.id,
          key: `${u.id}:ach:${a.id}`,
          ownerId: u.id,
          ownerName: ws.profile.fullName,
          ownerUsername: u.username || ws.profile.username,
          ownerPublic: profileAccessible,
          visibility: normalizeVisibility(a.visibility, 'only_me'),
          title: a.title,
          subtitle: `${a.category} • ${a.organisation || 'Milestone'}`,
          description: a.description,
          category: a.category,
          date: a.date || a.createdAt,
          inPortfolio: Boolean(a.inPortfolio),
          isSample: Boolean(a.isSample)
        });
      }

      for (const m of pubMilestones) {
        publicItems.push({
          kind: 'milestone',
          itemId: m.id,
          key: `${u.id}:mls:${m.id}`,
          ownerId: u.id,
          ownerName: ws.profile.fullName,
          ownerUsername: u.username || ws.profile.username,
          ownerPublic: profileAccessible,
          visibility: normalizeVisibility(m.visibility, 'only_me'),
          title: m.title,
          subtitle: `${m.dimension || 'Growth'} Milestone`,
          description: m.description,
          category: m.dimension || 'Learning',
          date: m.date || m.createdAt,
          inPortfolio: false,
          isSample: Boolean(m.isSample)
        });
      }
    }

    return { publicProfiles, publicItems };
  }

  /* ------------------------------------------------------------------------
     Social Engagement, Comments, Attribution & Detail Modal Helpers
     ------------------------------------------------------------------------ */
  function resolveTargetRecord(targetKey) {
    if (!targetKey || !targetKey.includes(':')) return null;
    const [ownerId, kindCode, itemId] = targetKey.split(':');
    const owner = getUsers().find((u) => u.id === ownerId);
    const ws = owner ? getWorkspace(ownerId) : null;
    if (!owner || !ws) return null;

    let item = null;
    let kind = '';
    if (kindCode === 'res') {
      kind = 'resource';
      item = (ws.resources || []).find((x) => x.id === itemId);
    } else if (kindCode === 'prj') {
      kind = 'project';
      item = (ws.projects || []).find((x) => x.id === itemId);
    } else if (kindCode === 'ach') {
      kind = 'achievement';
      item = (ws.achievements || []).find((x) => x.id === itemId);
    } else if (kindCode === 'mls') {
      kind = 'milestone';
      item = (ws.milestones || []).find((x) => x.id === itemId);
    }
    if (!item) return null;
    return { owner, ws, kind, kindCode, item, targetKey };
  }

  function getItemEngagementSummary(targetKey, ownerWs) {
    const s = getSocialStore();
    const reacts = (s.reactions && s.reactions[targetKey]) ? s.reactions[targetKey] : [];
    const comments = (s.comments || []).filter((c) => c.targetKey === targetKey && !c.deleted);
    const questions = (s.questions || []).filter((q) => q.targetKey === targetKey);
    const settings = (ownerWs && ownerWs.settings) || {};
    return {
      reacts,
      comments,
      questions,
      showLikeCounts: settings.showLikeCounts !== false,
      showCommentCounts: settings.showCommentCounts !== false,
      showReactionDetails: settings.showReactionDetails !== false,
      allowComments: settings.allowComments !== false,
      allowReactions: settings.allowReactions !== false
    };
  }

  function renderEngagementBarHtml(targetKey, kind, ownerId, viewerUser, ownerWs = null) {
    const ws = ownerWs || getWorkspace(ownerId);
    const eng = getItemEngagementSummary(targetKey, ws);
    const viewerId = viewerUser ? viewerUser.id : null;
    const myReact = viewerId ? eng.reacts.find((r) => r.userId === viewerId) : null;
    const isLiked = Boolean(myReact);
    const isStudent = viewerUser && viewerUser.accountType !== 'recruiter';

    return `
      <div class="engage-bar">
        ${eng.allowReactions ? `
          <button type="button" class="engage-btn gs-like-btn ${isLiked ? 'is-active' : ''}" data-target-key="${escapeHtml(targetKey)}">
            <span>${isLiked ? '♥' : '♡'}</span>
            <span>${myReact ? (myReact.type === 'like' ? 'Liked' : myReact.type) : 'Like'}</span>
            ${eng.showLikeCounts ? `<span>(${eng.reacts.length})</span>` : ''}
          </button>
        ` : ''}
        <button type="button" class="engage-btn gs-detail-btn" data-target-key="${escapeHtml(targetKey)}">
          <span>💬</span>
          <span>${eng.allowComments ? 'Discuss' : 'View'}</span>
          ${eng.showCommentCounts ? `<span>(${eng.comments.length})</span>` : ''}
        </button>
        ${(kind === 'resource' && isStudent && viewerId !== ownerId) ? `
          <button type="button" class="engage-btn gs-save-vault-btn" data-target-key="${escapeHtml(targetKey)}">
            <span>＋ Save to Vault</span>
          </button>
        ` : ''}
        ${((kind === 'project' || kind === 'resource') && viewerUser && viewerId !== ownerId) ? `
          <button type="button" class="engage-btn gs-ask-creator-btn" data-target-key="${escapeHtml(targetKey)}">
            <span>? Ask Creator</span>
          </button>
        ` : ''}
      </div>
    `;
  }

  function toggleReactionOnTarget(targetKey, reactionType, viewerUser) {
    if (!viewerUser) {
      showToast('Please sign in to react to content.', 'warning');
      navigate('login');
      return false;
    }
    const resolved = resolveTargetRecord(targetKey);
    if (!resolved) return false;
    if (!canViewerAccess(resolved.owner.id, resolved.item.visibility, viewerUser)) {
      showToast('You do not have permission to interact with this content.', 'error');
      return false;
    }
    const eng = getItemEngagementSummary(targetKey, resolved.ws);
    if (!eng.allowReactions) {
      showToast('Reactions are disabled by the creator.', 'warning');
      return false;
    }

    const s = getSocialStore();
    s.reactions = s.reactions || {};
    const list = s.reactions[targetKey] || [];
    const existingIdx = list.findIndex((r) => r.userId === viewerUser.id);

    let addedOrUpdated = false;
    if (existingIdx >= 0 && list[existingIdx].type === reactionType) {
      list.splice(existingIdx, 1);
    } else if (existingIdx >= 0) {
      list[existingIdx].type = reactionType;
      list[existingIdx].createdAt = new Date().toISOString();
      addedOrUpdated = true;
    } else {
      list.push({ userId: viewerUser.id, type: reactionType, createdAt: new Date().toISOString() });
      addedOrUpdated = true;
    }
    s.reactions[targetKey] = list;
    saveSocialStore(s);

    if (addedOrUpdated) {
      const title = resolved.item.title || 'item';
      const label = reactionType === 'like' ? 'liked' : `reacted (${reactionType}) to`;
      pushNotification({
        recipientId: resolved.owner.id,
        actorId: viewerUser.id,
        type: reactionType === 'like' ? 'like' : 'reaction',
        title: reactionType === 'like' ? 'New Like' : 'New Reaction',
        message: `${viewerUser.fullName} ${label} your ${resolved.kind} "${title}".`,
        targetRoute: resolved.owner.accountType === 'recruiter' ? 'recruiter-notifications' : 'activity',
        targetKey,
        targetOwnerId: resolved.owner.id,
        prefKey: 'notifyLikes'
      });
    }
    return true;
  }

  function saveResourceToMyVault(targetKey, viewerUser) {
    if (!viewerUser || viewerUser.accountType === 'recruiter') {
      showToast('Only student accounts can save resources to a Vault.', 'warning');
      return;
    }
    const resolved = resolveTargetRecord(targetKey);
    if (!resolved || resolved.kind !== 'resource') return;
    if (!canViewerAccess(resolved.owner.id, resolved.item.visibility, viewerUser)) {
      showToast('You do not have permission to save this resource.', 'error');
      return;
    }
    if (resolved.owner.id === viewerUser.id) {
      showToast('This resource is already yours.');
      return;
    }

    const r = resolved.item;
    updateWorkspace(viewerUser.id, (w) => {
      w.savedResources = w.savedResources || [];
      const already = w.savedResources.some((sr) => sr.originalResourceId === r.id && sr.originalCreatorId === resolved.owner.id);
      if (already) {
        showToast('Already saved in your Vault (Saved from Community).');
        return w;
      }
      w.savedResources.unshift({
        id: uid('savedres'),
        title: r.title,
        type: r.type,
        subject: r.subject,
        content: r.content,
        url: r.url || '',
        tags: r.tags || [],
        savedAt: new Date().toISOString(),
        originalResourceId: r.id,
        originalCreatorId: resolved.owner.id,
        originalCreatorName: resolved.ws.profile.fullName,
        originalCreatorUsername: resolved.owner.username || resolved.ws.profile.username || ''
      });
      logActivity(w, 'save-vault', 'Learning', `Saved "${r.title}" from ${resolved.ws.profile.fullName} to Vault (attribution preserved).`);
      return w;
    });
    showToast(`Saved to your Vault with attribution to ${resolved.ws.profile.fullName}!`, 'success');
  }

  function bindEngagementEvents(container, viewerUser, onRefresh) {
    container.querySelectorAll('.gs-like-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (toggleReactionOnTarget(btn.dataset.targetKey, 'like', viewerUser)) {
          if (typeof onRefresh === 'function') onRefresh();
        }
      });
    });

    container.querySelectorAll('.gs-detail-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openContentDetailModal(btn.dataset.targetKey, viewerUser, onRefresh);
      });
    });

    container.querySelectorAll('.gs-save-vault-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        saveResourceToMyVault(btn.dataset.targetKey, viewerUser);
      });
    });

    container.querySelectorAll('.gs-ask-creator-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openAskCreatorModal(btn.dataset.targetKey, viewerUser);
      });
    });
  }

  function openAskCreatorModal(targetKey, viewerUser) {
    if (!viewerUser) {
      showToast('Please sign in to ask the creator a question.', 'warning');
      navigate('login');
      return;
    }
    const resolved = resolveTargetRecord(targetKey);
    if (!resolved) return;
    if (!canViewerAccess(resolved.owner.id, resolved.item.visibility, viewerUser)) {
      showToast('You do not have access to this content.', 'error');
      return;
    }

    Modal.open({
      title: `Ask ${resolved.ws.profile.fullName}`,
      subtitle: `Question about ${resolved.kind}: "${resolved.item.title}"`,
      bodyHtml: `
        <form id="ask-creator-form">
          <div class="form-group">
            <label class="form-label" for="ask-q-input">Your Question *</label>
            <textarea id="ask-q-input" class="form-control" required placeholder="Ask about methodology, tech stack, study approach, or resources..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Send Question to Creator</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('ask-creator-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const qText = document.getElementById('ask-q-input').value.trim();
          if (!qText) return;
          const s = getSocialStore();
          s.questions.unshift({
            id: uid('q'),
            targetKey,
            targetTitle: resolved.item.title,
            targetType: resolved.kind,
            ownerId: resolved.owner.id,
            authorId: viewerUser.id,
            question: qText,
            answer: '',
            createdAt: new Date().toISOString(),
            answeredAt: ''
          });
          saveSocialStore(s);

          pushNotification({
            recipientId: resolved.owner.id,
            actorId: viewerUser.id,
            type: 'question',
            title: 'New Question on Your Work',
            message: `${viewerUser.fullName} asked a question on "${resolved.item.title}".`,
            targetRoute: 'feedback',
            targetKey,
            targetOwnerId: resolved.owner.id,
            prefKey: 'notifyQuestions'
          });

          Modal.close();
          showToast('Question sent to the creator!', 'success');
        });
      }
    });
  }

  function openReportModal({ targetType, targetKey = '', targetUserId = '', viewerUser }) {
    if (!viewerUser) {
      showToast('Please sign in to submit a safety report.', 'warning');
      return;
    }
    Modal.open({
      title: 'Safety & Moderation Report',
      subtitle: 'Help keep GrowthSpace respectful and safe.',
      bodyHtml: `
        <form id="safety-report-form">
          <div class="form-group">
            <label class="form-label" for="report-reason">Reason *</label>
            <select id="report-reason" class="form-control">
              <option value="Spam or promotional">Spam or promotional</option>
              <option value="Harassment or disrespectful behaviour">Harassment or disrespectful behaviour</option>
              <option value="Plagiarism or missing attribution">Plagiarism or missing attribution</option>
              <option value="Inappropriate or misleading content">Inappropriate or misleading content</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="report-details">Additional Details</label>
            <textarea id="report-details" class="form-control" placeholder="Describe the issue briefly..."></textarea>
          </div>
          <button type="submit" class="btn btn-danger btn-full">Submit Report</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('safety-report-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const s = getSocialStore();
          s.reports.unshift({
            id: uid('rep'),
            reporterId: viewerUser.id,
            targetType,
            targetKey,
            targetUserId,
            reason: document.getElementById('report-reason').value,
            details: document.getElementById('report-details').value.trim(),
            createdAt: new Date().toISOString()
          });
          saveSocialStore(s);
          Modal.close();
          showToast('Report recorded. You can also block users from their profile or Settings → Privacy & Safety.', 'success');
        });
      }
    });
  }

  function openContentDetailModal(targetKey, viewerUser, onAfterUpdate = null) {
    const resolved = resolveTargetRecord(targetKey);
    if (!resolved) {
      showToast('This content could not be found.', 'error');
      return;
    }
    if (!canViewerAccess(resolved.owner.id, resolved.item.visibility, viewerUser)) {
      showToast('You do not have permission to view this private or restricted content.', 'error');
      return;
    }

    if (resolved.kind === 'project') recordInsightView(resolved.owner.id, viewerUser ? viewerUser.id : null, 'project');
    if (resolved.kind === 'resource') recordInsightView(resolved.owner.id, viewerUser ? viewerUser.id : null, 'resource');

    const { owner, ws, kind, item } = resolved;
    const usersById = Object.fromEntries(getUsers().map((u) => [u.id, u]));
    const eng = getItemEngagementSummary(targetKey, ws);
    const visInfo = visibilityMeta(item.visibility);
    const viewerId = viewerUser ? viewerUser.id : null;
    const myReact = viewerId ? eng.reacts.find((r) => r.userId === viewerId) : null;
    const topComments = eng.comments.filter((c) => !c.parentId);
    const repliesByParent = {};
    eng.comments.filter((c) => c.parentId).forEach((r) => {
      repliesByParent[r.parentId] = repliesByParent[r.parentId] || [];
      repliesByParent[r.parentId].push(r);
    });

    const reactionBreakdown = ['like', 'celebrate', 'insightful', 'helpful'].map((rt) => ({
      type: rt,
      count: eng.reacts.filter((r) => r.type === rt).length
    }));

    Modal.open({
      title: item.title,
      subtitle: `${kind.toUpperCase()} by ${ws.profile.fullName} (@${owner.username || ws.profile.username}) • ${visInfo.label}`,
      large: true,
      bodyHtml: `
        <div class="flex-between mb-2">
          <div class="flex-center">
            <span class="badge ${visInfo.badge}">${escapeHtml(visInfo.label)}</span>
            ${item.category ? `<span class="badge badge-neutral">${escapeHtml(item.category)}</span>` : ''}
            ${item.status ? `<span class="badge badge-teal">${escapeHtml(item.status)}</span>` : ''}
            ${item.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
          </div>
          ${viewerUser && viewerId !== owner.id ? `
            <div class="flex-center">
              ${kind === 'resource' && viewerUser.accountType !== 'recruiter' ? `<button type="button" class="btn btn-outline btn-sm" id="detail-save-vault-btn">＋ Save to My Vault</button>` : ''}
              ${(kind === 'project' || kind === 'resource') ? `<button type="button" class="btn btn-outline btn-sm" id="detail-ask-btn">Ask Creator</button>` : ''}
              <button type="button" class="btn btn-ghost btn-sm" id="detail-report-btn" style="color:#B9382C;">Report</button>
            </div>
          ` : ''}
        </div>

        ${item.coverImage ? `<img src="${escapeHtml(item.coverImage)}" alt="${escapeHtml(item.title)}" style="max-height:220px; width:100%; object-fit:cover; border-radius:12px; margin-bottom:1rem;" />` : ''}

        <p style="white-space:pre-line;">${escapeHtml(item.description || item.content || '')}</p>

        ${kind === 'project' ? `
          ${(item.techStack || []).length ? `<div class="flex-center mb-2">${item.techStack.map((t) => `<span class="badge badge-creation">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
          ${item.documentation ? `<div class="card card-lavender mb-2" style="padding:0.9rem;"><strong>Documentation Notes:</strong><p class="text-sm mt-1" style="margin-bottom:0;">${escapeHtml(item.documentation)}</p></div>` : ''}
          <div class="flex-center mb-2">
            ${item.githubUrl ? `<a href="${escapeHtml(item.githubUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">GitHub Repository &rarr;</a>` : ''}
            ${item.demoUrl ? `<a href="${escapeHtml(item.demoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Live Demo &rarr;</a>` : ''}
          </div>
          ${(item.teamMembers || []).length ? `
            <div class="mb-2 text-sm">
              <strong>Team &amp; Roles:</strong> ${item.teamMembers.map((m) => `${escapeHtml(m.name)} (${escapeHtml(m.role || 'Contributor')})`).join(', ')}
            </div>
          ` : ''}
          ${(item.contributions || []).length ? `
            <div class="mb-2 text-sm">
              <strong>Contributions:</strong>
              <ul style="margin:0.3rem 0 0 1.2rem;">
                ${item.contributions.map((c) => `<li><strong>${escapeHtml(c.memberName)}:</strong> ${escapeHtml(c.summary)}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        ` : ''}

        ${item.url ? `<p><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="fw-600">Open Resource URL &rarr;</a></p>` : ''}

        <div class="divider"></div>

        ${eng.allowReactions ? `
          <div class="mb-2">
            <div class="text-sm fw-600 mb-1">Reactions</div>
            <div class="flex-center">
              ${reactionBreakdown.map((rb) => {
                const active = myReact && myReact.type === rb.type;
                const labelMap = { like: '♥ Like', celebrate: '🎉 Celebrate', insightful: '💡 Insightful', helpful: '🙌 Helpful' };
                return `
                  <button type="button" class="engage-btn detail-react-btn ${active ? 'is-active' : ''}" data-react-type="${rb.type}">
                    <span>${labelMap[rb.type]}</span>
                    ${eng.showLikeCounts ? `<span>(${rb.count})</span>` : ''}
                  </button>
                `;
              }).join('')}
            </div>
            ${(eng.showReactionDetails && eng.reacts.length) ? `
              <div class="text-muted mt-1" style="font-size:0.78rem;">
                Reacted by: ${eng.reacts.slice(0, 6).map((r) => escapeHtml((usersById[r.userId] || {}).fullName || 'Member')).join(', ')}${eng.reacts.length > 6 ? ` +${eng.reacts.length - 6} more` : ''}
              </div>
            ` : ''}
          </div>
        ` : `<p class="text-muted text-sm">Reactions are disabled for this item.</p>`}

        ${eng.questions.length ? `
          <div class="mb-2">
            <div class="text-sm fw-600 mb-1">Creator Q&amp;A (${eng.questions.length})</div>
            ${eng.questions.map((q) => {
              const asker = usersById[q.authorId];
              return `
                <div class="comment-item mb-1">
                  <div class="text-sm"><strong>${escapeHtml(asker ? asker.fullName : 'Student')} asked:</strong> ${escapeHtml(q.question)}</div>
                  ${q.answer ? `<div class="text-sm mt-1" style="color:var(--dim-creation);"><strong>${escapeHtml(ws.profile.fullName)} answered:</strong> ${escapeHtml(q.answer)}</div>` : '<div class="text-muted" style="font-size:0.76rem;">Awaiting creator answer</div>'}
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}

        <div class="divider"></div>

        <div>
          <div class="flex-between mb-1">
            <h4 style="margin:0;">Comments &amp; Discussion ${eng.showCommentCounts ? `(${eng.comments.length})` : ''}</h4>
          </div>

          ${eng.allowComments && viewerUser ? `
            <form id="detail-comment-form" class="mb-2">
              <div class="flex-center" style="align-items:stretch;">
                <input id="detail-comment-input" type="text" class="form-control" required placeholder="Add a constructive comment..." style="flex:1;" />
                <button type="submit" class="btn btn-primary btn-sm">Post</button>
              </div>
            </form>
          ` : (!eng.allowComments ? '<p class="text-muted text-sm">Comments are disabled by the creator.</p>' : '<p class="text-muted text-sm"><a href="#login">Sign in</a> to join the discussion.</p>')}

          <div class="comment-thread">
            ${topComments.length ? topComments.map((c) => {
              const author = usersById[c.authorId];
              const canDelete = viewerId && (viewerId === c.authorId || viewerId === owner.id);
              const replies = repliesByParent[c.id] || [];
              return `
                <div class="comment-item">
                  <div class="flex-between">
                    <strong class="text-sm">${escapeHtml(author ? author.fullName : 'Member')}</strong>
                    <span class="text-muted" style="font-size:0.75rem;">${formatDateTime(c.createdAt)}</span>
                  </div>
                  <p class="text-sm" style="margin:0.35rem 0;">${escapeHtml(c.text)}</p>
                  <div class="flex-center">
                    ${eng.allowComments && viewerUser ? `<button type="button" class="btn btn-ghost btn-sm detail-reply-btn" data-cid="${escapeHtml(c.id)}">Reply</button>` : ''}
                    ${canDelete ? `<button type="button" class="btn btn-ghost btn-sm detail-del-comment-btn" data-cid="${escapeHtml(c.id)}" style="color:#B9382C;">Delete</button>` : ''}
                    ${viewerUser && viewerId !== c.authorId ? `<button type="button" class="btn btn-ghost btn-sm detail-report-comment-btn" data-cid="${escapeHtml(c.id)}" data-uid="${escapeHtml(c.authorId)}">Report</button>` : ''}
                  </div>
                  ${replies.map((rep) => {
                    const rAuth = usersById[rep.authorId];
                    const rCanDel = viewerId && (viewerId === rep.authorId || viewerId === owner.id);
                    return `
                      <div class="comment-reply">
                        <div class="flex-between">
                          <strong class="text-sm">${escapeHtml(rAuth ? rAuth.fullName : 'Member')}</strong>
                          <span class="text-muted" style="font-size:0.74rem;">${formatDateTime(rep.createdAt)}</span>
                        </div>
                        <p class="text-sm" style="margin:0.25rem 0;">${escapeHtml(rep.text)}</p>
                        ${rCanDel ? `<button type="button" class="btn btn-ghost btn-sm detail-del-comment-btn" data-cid="${escapeHtml(rep.id)}" style="color:#B9382C;">Delete</button>` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
              `;
            }).join('') : '<p class="text-muted text-sm" style="margin:0;">No comments yet. Start a thoughtful conversation.</p>'}
          </div>
        </div>
      `,
      onOpen: () => {
        document.querySelectorAll('.detail-react-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (toggleReactionOnTarget(targetKey, btn.dataset.reactType, viewerUser)) {
              openContentDetailModal(targetKey, viewerUser, onAfterUpdate);
              if (typeof onAfterUpdate === 'function') onAfterUpdate();
            }
          });
        });

        const saveBtn = document.getElementById('detail-save-vault-btn');
        if (saveBtn) saveBtn.addEventListener('click', () => saveResourceToMyVault(targetKey, viewerUser));

        const askBtn = document.getElementById('detail-ask-btn');
        if (askBtn) askBtn.addEventListener('click', () => openAskCreatorModal(targetKey, viewerUser));

        const repBtn = document.getElementById('detail-report-btn');
        if (repBtn) repBtn.addEventListener('click', () => openReportModal({ targetType: kind, targetKey, targetUserId: owner.id, viewerUser }));

        const commentForm = document.getElementById('detail-comment-form');
        if (commentForm) {
          commentForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = document.getElementById('detail-comment-input').value.trim();
            if (!text) return;
            const s = getSocialStore();
            s.comments.push({
              id: uid('cmt'),
              targetKey,
              targetType: kind,
              ownerId: owner.id,
              authorId: viewerUser.id,
              text,
              parentId: null,
              createdAt: new Date().toISOString(),
              deleted: false
            });
            saveSocialStore(s);

            pushNotification({
              recipientId: owner.id,
              actorId: viewerUser.id,
              type: 'comment',
              title: 'New Comment',
              message: `${viewerUser.fullName} commented on your ${kind} "${item.title}".`,
              targetRoute: 'activity',
              targetKey,
              targetOwnerId: owner.id,
              prefKey: 'notifyComments'
            });

            openContentDetailModal(targetKey, viewerUser, onAfterUpdate);
            if (typeof onAfterUpdate === 'function') onAfterUpdate();
          });
        }

        document.querySelectorAll('.detail-reply-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const parentId = btn.dataset.cid;
            const replyText = window.prompt('Write your reply:');
            if (!replyText || !replyText.trim()) return;
            const s = getSocialStore();
            const parent = s.comments.find((c) => c.id === parentId);
            s.comments.push({
              id: uid('cmt'),
              targetKey,
              targetType: kind,
              ownerId: owner.id,
              authorId: viewerUser.id,
              text: replyText.trim(),
              parentId,
              createdAt: new Date().toISOString(),
              deleted: false
            });
            saveSocialStore(s);

            pushNotification({
              recipientId: parent ? parent.authorId : owner.id,
              actorId: viewerUser.id,
              type: 'reply',
              title: 'New Reply',
              message: `${viewerUser.fullName} replied to a comment on "${item.title}".`,
              targetRoute: 'activity',
              targetKey,
              targetOwnerId: owner.id,
              prefKey: 'notifyComments'
            });

            openContentDetailModal(targetKey, viewerUser, onAfterUpdate);
            if (typeof onAfterUpdate === 'function') onAfterUpdate();
          });
        });

        document.querySelectorAll('.detail-del-comment-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const cid = btn.dataset.cid;
            const s = getSocialStore();
            const target = s.comments.find((c) => c.id === cid);
            if (target) target.deleted = true;
            saveSocialStore(s);
            openContentDetailModal(targetKey, viewerUser, onAfterUpdate);
            if (typeof onAfterUpdate === 'function') onAfterUpdate();
          });
        });

        document.querySelectorAll('.detail-report-comment-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            openReportModal({ targetType: 'comment', targetKey: btn.dataset.cid, targetUserId: btn.dataset.uid, viewerUser });
          });
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Explore Page (Public & Workspace Unified)
     ------------------------------------------------------------------------ */
  function renderExplorePage(container, insideWorkspace = false) {
    const currentUser = getCurrentUser();
    const { publicProfiles, publicItems } = collectPublicDirectory(currentUser);
    const currentWs = currentUser ? getWorkspace(currentUser.id) : null;
    const isStudent = currentUser && currentUser.accountType !== 'recruiter';
    const bookmarks = new Set(currentWs ? (currentWs.bookmarks || []) : []);

    const mainTab = uiState.exploreMainTab || 'work';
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
        const hay = `${item.title} ${item.description} ${item.subtitle} ${item.ownerName} ${(item.tags || []).join(' ')} ${(item.techStack || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const filteredProfiles = publicProfiles.filter((entry) => {
      if (tab !== 'all' && tab !== 'profiles' && tab !== 'portfolios') return false;
      if (!q) return true;
      const p = entry.profile;
      const hay = `${p.fullName} ${entry.username || ''} ${p.headline} ${p.institution} ${p.major} ${(p.skills || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });

    const social = getSocialStore();
    const oppQ = uiState.oppSearch.trim().toLowerCase();
    const oppType = uiState.oppType || 'all';
    const filteredOpps = (social.opportunities || []).filter((o) => {
      if (oppType !== 'all' && o.type !== oppType) return false;
      if (oppQ && !`${o.title} ${o.organisation} ${o.description} ${o.type} ${o.source}`.toLowerCase().includes(oppQ)) return false;
      return true;
    });

    const wrapStart = insideWorkspace ? '' : '<section class="section-block"><div class="container">';
    const wrapEnd = insideWorkspace ? '' : '</div></section>';

    container.innerHTML = `
      ${wrapStart}
        <div class="${insideWorkspace ? '' : 'section-heading'}" style="${insideWorkspace ? 'margin-bottom:1.15rem;' : ''}">
          ${insideWorkspace ? '' : '<span class="section-kicker">Community, Portfolios &amp; Opportunities</span>'}
          <div class="flex-between">
            <div>
              <h2>Explore &amp; Opportunity Hub</h2>
              <p class="text-muted" style="margin:0;">Discover permitted student work based on content privacy settings, and track student opportunities.</p>
            </div>
            <div class="pill-tabs">
              <button type="button" class="pill-tab ${mainTab === 'work' ? 'active' : ''}" data-explore-main="work">Explore Work</button>
              <button type="button" class="pill-tab ${mainTab === 'opportunities' ? 'active' : ''}" data-explore-main="opportunities">Opportunity Hub (${filteredOpps.length})</button>
            </div>
          </div>
        </div>

        ${mainTab === 'work' ? `
          <div class="page-toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                ${ICONS.search}
                <input type="search" id="explore-search-input" class="form-control" placeholder="Search permitted resources, projects, students..." value="${escapeHtml(uiState.exploreSearch)}" />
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
            <h3 class="mb-1" style="font-size:1.05rem;">Discoverable Student Profiles &amp; Portfolios (${filteredProfiles.length})</h3>
            <div class="cards-grid-3 mb-3">
              ${filteredProfiles.map(({ userId, username, profile, isSample, pubCounts }) => `
                <div class="card card-hover">
                  <div class="flex-between mb-1">
                    <div class="flex-center">
                      <div class="avatar">${profile.avatarDataUrl ? `<img src="${escapeHtml(profile.avatarDataUrl)}" alt="${escapeHtml(profile.fullName)}" />` : escapeHtml(getInitials(profile.fullName))}</div>
                      <div>
                        <div class="fw-600" style="color:var(--indigo);">${escapeHtml(profile.fullName)}</div>
                        <div class="text-muted" style="font-size:0.78rem;">@${escapeHtml(username || 'student')} &bull; ${escapeHtml(profile.major || profile.institution || 'Student')}</div>
                      </div>
                    </div>
                    ${isSample ? '<span class="badge badge-sample">Sample</span>' : `<span class="badge ${visibilityMeta(profile.visibility).badge}">${escapeHtml(visibilityMeta(profile.visibility).label)}</span>`}
                  </div>
                  <p class="text-sm" style="margin-bottom:0.75rem;">${escapeHtml(profile.bio || profile.headline || 'GrowthSpace student profile')}</p>
                  <div class="flex-center mb-2">
                    <span class="badge badge-learning">${pubCounts.resources} Resources</span>
                    <span class="badge badge-creation">${pubCounts.projects} Projects</span>
                    <span class="badge badge-achievements">${pubCounts.achievements} Achievements</span>
                  </div>
                  <a href="#public-profile/${escapeHtml(userId)}" class="btn btn-outline btn-sm btn-full">View Profile &amp; Portfolio</a>
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${tab !== 'profiles' ? `
            <h3 class="mb-1" style="font-size:1.05rem;">Published Work &amp; Resources (${filteredItems.length})</h3>
            ${filteredItems.length ? `
              <div class="cards-grid-3">
                ${filteredItems.map((item) => {
                  const badgeCls = item.kind === 'resource' ? 'badge-learning' : item.kind === 'project' ? 'badge-creation' : item.kind === 'milestone' ? 'badge-violet' : 'badge-achievements';
                  const isSaved = bookmarks.has(item.key);
                  const visInfo = visibilityMeta(item.visibility);
                  return `
                    <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.7rem;">
                      <div>
                        <div class="flex-between mb-1">
                          <span class="badge ${badgeCls}">${escapeHtml(item.kind.toUpperCase())}</span>
                          <div class="flex-center">
                            <span class="badge ${visInfo.badge}">${escapeHtml(visInfo.label)}</span>
                            ${item.inPortfolio ? '<span class="badge badge-violet">Portfolio</span>' : ''}
                            ${item.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                          </div>
                        </div>
                        <h4 style="margin-bottom:0.25rem;">${escapeHtml(item.title)}</h4>
                        <div class="text-muted mb-1" style="font-size:0.78rem;">${escapeHtml(item.subtitle)} &bull; ${formatDate(item.date)}</div>
                        <p class="text-sm" style="margin-bottom:0.6rem;">${escapeHtml(item.description)}</p>
                        ${(item.techStack || []).length ? `<div class="flex-center mb-1">${item.techStack.slice(0, 4).map((t) => `<span class="badge badge-neutral">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                        ${item.url ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="text-sm fw-600">Open Reference Link &rarr;</a>` : ''}
                        <div class="text-muted mt-1" style="font-size:0.78rem;">
                          Created by ${item.ownerPublic
                            ? `<a href="#public-profile/${escapeHtml(item.ownerId)}" class="fw-600">${escapeHtml(item.ownerName)}</a>`
                            : escapeHtml(item.ownerName)}
                          ${currentUser ? ` &bull; <button type="button" class="btn btn-ghost btn-sm explore-bookmark-btn" data-key="${escapeHtml(item.key)}" style="padding:0.1rem 0.4rem; font-size:0.76rem;">${isSaved ? '★ Bookmarked' : '☆ Bookmark'}</button>` : ''}
                        </div>
                      </div>
                      ${renderEngagementBarHtml(item.key, item.kind, item.ownerId, currentUser)}
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="empty-state">
                <div class="empty-state-icon">${ICONS.explore}</div>
                <h3>No matching permitted items</h3>
                <p class="text-muted">Try clearing your search or category filter.</p>
              </div>
            `}
          ` : ''}
        ` : `
          <div class="page-toolbar">
            <div class="toolbar-filters">
              <div class="search-input-wrap">
                ${ICONS.search}
                <input type="search" id="opp-search-input" class="form-control" placeholder="Search internships, hackathons, scholarships..." value="${escapeHtml(uiState.oppSearch)}" />
              </div>
              <select id="opp-type-filter" class="form-control">
                <option value="all">All Opportunity Types</option>
                ${['Internship', 'Hackathon', 'Workshop', 'Scholarship', 'Competition'].map((t) => `<option value="${t}" ${oppType === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            ${isStudent ? `<button type="button" id="add-opportunity-btn" class="btn btn-primary btn-sm">+ Share Opportunity</button>` : ''}
          </div>

          ${filteredOpps.length ? `
            <div class="cards-grid-3">
              ${filteredOpps.map((o) => `
                <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.7rem;">
                  <div>
                    <div class="flex-between mb-1">
                      <span class="badge badge-violet">${escapeHtml(o.type)}</span>
                      <div class="flex-center">
                        <span class="badge badge-teal">${escapeHtml(o.status)}</span>
                        ${o.isSample ? '<span class="badge badge-sample">Illustrative Sample</span>' : ''}
                      </div>
                    </div>
                    <h4>${escapeHtml(o.title)}</h4>
                    <div class="text-muted text-sm mb-1">${escapeHtml(o.organisation)}</div>
                    <p class="text-sm">${escapeHtml(o.description)}</p>
                    <div class="text-muted" style="font-size:0.78rem;">
                      Deadline: <strong>${escapeHtml(o.deadline ? formatDate(o.deadline) : 'Not specified')}</strong><br/>
                      Source: ${escapeHtml(o.source || 'Student submitted')} &bull; Updated: ${escapeHtml(formatDate(o.lastUpdated))}
                    </div>
                  </div>
                  <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
                    ${o.sourceUrl ? `<a href="${escapeHtml(o.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Source &rarr;</a>` : '<span></span>'}
                    ${isStudent ? `<button type="button" class="btn btn-primary btn-sm opp-add-planner-btn" data-opp-id="${escapeHtml(o.id)}">+ Add to Planner</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="empty-state">
              <div class="empty-state-icon">${ICONS.explore}</div>
              <h3>No opportunities available</h3>
              <p class="text-muted">No matching opportunities found. Students can add verified opportunities with source and deadline info.</p>
            </div>
          `}
        `}
      ${wrapEnd}
    `;

    container.querySelectorAll('[data-explore-main]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.exploreMainTab = btn.dataset.exploreMain;
        renderExplorePage(container, insideWorkspace);
      });
    });

    if (mainTab === 'work') {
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
              showToast('Bookmark removed.');
            } else {
              ws.bookmarks.push(key);
              logActivity(ws, 'bookmark', 'Sharing', 'Bookmarked a community resource from Explore.');
              showToast('Bookmarked in Shared Resources!', 'success');
            }
            return ws;
          });
          renderExplorePage(container, insideWorkspace);
        });
      });

      bindEngagementEvents(container, currentUser, () => renderExplorePage(container, insideWorkspace));
    } else {
      const oppSearchEl = document.getElementById('opp-search-input');
      if (oppSearchEl) {
        oppSearchEl.addEventListener('input', (e) => {
          uiState.oppSearch = e.target.value;
          renderExplorePage(container, insideWorkspace);
          const next = document.getElementById('opp-search-input');
          if (next) {
            next.focus();
            next.setSelectionRange(next.value.length, next.value.length);
          }
        });
      }
      const oppTypeEl = document.getElementById('opp-type-filter');
      if (oppTypeEl) {
        oppTypeEl.addEventListener('change', (e) => {
          uiState.oppType = e.target.value;
          renderExplorePage(container, insideWorkspace);
        });
      }
      const addOppBtn = document.getElementById('add-opportunity-btn');
      if (addOppBtn) {
        addOppBtn.addEventListener('click', () => openAddOpportunityModal(currentUser, () => renderExplorePage(container, insideWorkspace)));
      }
      container.querySelectorAll('.opp-add-planner-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const opp = (getSocialStore().opportunities || []).find((x) => x.id === btn.dataset.oppId);
          if (!opp || !currentUser) return;
          updateWorkspace(currentUser.id, (w) => {
            w.plannerTasks.unshift({
              id: uid('tsk'),
              title: opp.title,
              type: 'Deadline',
              course: opp.organisation || opp.type,
              dueDate: opp.deadline || new Date().toISOString().slice(0, 10),
              priority: 'High',
              status: 'Upcoming',
              remind: true,
              createdAt: new Date().toISOString()
            });
            logActivity(w, 'planner', 'Learning', `Added opportunity deadline "${opp.title}" to Academic Planner.`);
            return w;
          });
          showToast('Added deadline to your Academic Planner!', 'success');
        });
      });
    }
  }

  function openAddOpportunityModal(user, onSaved) {
    Modal.open({
      title: 'Share Verified Student Opportunity',
      subtitle: 'Include an accurate deadline, source, and last updated date.',
      bodyHtml: `
        <form id="opp-form">
          <div class="form-group">
            <label class="form-label" for="opp-title">Opportunity Title *</label>
            <input id="opp-title" type="text" class="form-control" required placeholder="e.g., Summer Undergraduate Research Program" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="opp-type">Type *</label>
              <select id="opp-type" class="form-control">
                ${['Internship', 'Hackathon', 'Workshop', 'Scholarship', 'Competition'].map((t) => `<option value="${t}">${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="opp-org">Organisation *</label>
              <input id="opp-org" type="text" class="form-control" required placeholder="e.g., National Science Foundation" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="opp-deadline">Application Deadline</label>
              <input id="opp-deadline" type="date" class="form-control" />
            </div>
            <div class="form-group">
              <label class="form-label" for="opp-status">Status</label>
              <select id="opp-status" class="form-control">
                <option value="Open">Open</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Closing Soon">Closing Soon</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="opp-source">Source Name *</label>
              <input id="opp-source" type="text" class="form-control" required placeholder="e.g., University Career Portal" />
            </div>
            <div class="form-group">
              <label class="form-label" for="opp-url">Official URL</label>
              <input id="opp-url" type="url" class="form-control" placeholder="https://..." />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="opp-desc">Description *</label>
            <textarea id="opp-desc" class="form-control" required placeholder="Eligibility, key focus areas, and notes..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Publish Opportunity</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('opp-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = document.getElementById('opp-title').value.trim();
          const org = document.getElementById('opp-org').value.trim();
          const source = document.getElementById('opp-source').value.trim();
          const desc = document.getElementById('opp-desc').value.trim();
          if (!title || !org || !source || !desc) return;
          const s = getSocialStore();
          s.opportunities.unshift({
            id: uid('opp'),
            title,
            type: document.getElementById('opp-type').value,
            organisation: org,
            deadline: document.getElementById('opp-deadline').value,
            status: document.getElementById('opp-status').value,
            source,
            sourceUrl: document.getElementById('opp-url').value.trim(),
            lastUpdated: new Date().toISOString().slice(0, 10),
            description: desc,
            createdBy: user.id,
            isSample: false
          });
          saveSocialStore(s);
          Modal.close();
          showToast('Opportunity published to Opportunity Hub!', 'success');
          if (typeof onSaved === 'function') onSaved();
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Public Student Profile Page (Strict 4-Level Privacy & Social Enforcement)
     ------------------------------------------------------------------------ */
  function renderPublicProfilePage(container, targetUserId) {
    const users = getUsers();
    const user = users.find((u) => u.id === targetUserId);
    const ws = user ? getWorkspace(user.id) : null;
    const viewer = getCurrentUser();

    if (!user || !ws || !ws.profile || user.accountType === 'recruiter' || !canViewerAccess(user.id, ws.profile.visibility || (ws.profile.isPublic ? 'everyone' : 'only_me'), viewer)) {
      container.innerHTML = `
        <section class="section-block">
          <div class="container" style="max-width:640px;">
            <div class="empty-state">
              <div class="empty-state-icon">${ICONS.profile}</div>
              <h2>Profile Is Private or Restricted</h2>
              <p>You do not have permission to view this student profile under its current privacy settings.</p>
              <a href="#explore" class="btn btn-primary">Back to Explore</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    recordInsightView(user.id, viewer ? viewer.id : null, 'profile');

    const p = ws.profile;
    const pubAchievements = (ws.achievements || []).filter((a) => canViewerAccess(user.id, a.visibility, viewer));
    const pubProjects = (ws.projects || []).filter((pr) => canViewerAccess(user.id, pr.visibility, viewer));
    const pubResources = (ws.resources || []).filter((r) => canViewerAccess(user.id, r.visibility, viewer));
    const portfolioAllowed = canViewerAccess(user.id, p.portfolioVisibility || p.visibility, viewer);
    const portfolioAchievements = portfolioAllowed ? pubAchievements.filter((a) => a.inPortfolio) : [];
    const portfolioProjects = portfolioAllowed ? pubProjects.filter((pr) => pr.inPortfolio) : [];

    const isSelf = viewer && viewer.id === user.id;
    const isStudentViewer = viewer && viewer.accountType !== 'recruiter';
    const following = viewer ? isFollowing(viewer.id, user.id) : false;
    const connStatus = viewer ? getConnectionStatus(viewer.id, user.id) : 'none';
    const mutuals = viewer ? getMutualConnections(viewer.id, user.id) : [];
    const followersCount = (getSocialStore().follows || []).filter((f) => f.followingId === user.id).length;
    const connectionsCount = getConnectedUserIds(user.id).length;

    container.innerHTML = `
      <section class="section-block">
        <div class="container" style="max-width:1040px;">
          <div class="mb-2 flex-between">
            <a href="${viewer && viewer.accountType === 'recruiter' ? '#recruiter-discover' : '#explore'}" class="btn btn-ghost btn-sm">&larr; Back</a>
            <div class="flex-center">
              ${user.isCommunityShowcase ? '<span class="badge badge-sample">Illustrative Sample Profile</span>' : ''}
              <span class="badge ${visibilityMeta(p.visibility).badge}">${escapeHtml(visibilityMeta(p.visibility).label)}</span>
              ${viewer && !isSelf ? `<button type="button" class="btn btn-ghost btn-sm" id="pub-report-user-btn" style="color:#B9382C;">Report</button>` : ''}
              ${viewer && !isSelf ? `<button type="button" class="btn btn-ghost btn-sm" id="pub-block-user-btn" style="color:#B9382C;">Block</button>` : ''}
            </div>
          </div>

          <div class="card mb-3">
            <div class="flex-between" style="align-items:flex-start;">
              <div class="flex-center" style="gap:1.25rem; align-items:flex-start;">
                <div class="avatar avatar-xl">${p.avatarDataUrl ? `<img src="${escapeHtml(p.avatarDataUrl)}" alt="${escapeHtml(p.fullName)}" />` : escapeHtml(getInitials(p.fullName))}</div>
                <div>
                  <h1 style="font-size:1.75rem; margin-bottom:0.2rem;">${escapeHtml(p.fullName)}</h1>
                  <div class="text-muted text-sm mb-1">@${escapeHtml(user.username || p.username || 'student')} &bull; ${followersCount} Followers &bull; ${connectionsCount} Connections ${mutuals.length ? `&bull; ${mutuals.length} Mutual` : ''}</div>
                  <p class="fw-600" style="color:var(--violet); margin-bottom:0.35rem;">${escapeHtml(p.headline || p.major || 'Student')}</p>
                  <p class="text-sm text-muted" style="margin-bottom:0.65rem;">
                    ${[p.institution ? `${p.institution}${p.collegeVerified ? ' (Verified)' : ' (Self-reported)'}` : '', p.academicYear, p.location].filter(Boolean).map(escapeHtml).join(' • ')}
                  </p>
                  <p style="max-width:680px; margin-bottom:0.75rem;">${escapeHtml(p.bio || '')}</p>
                  <div class="flex-center">
                    ${(p.skills || []).map((s) => `<span class="badge badge-violet">${escapeHtml(s)}</span>`).join('')}
                    ${(p.interests || []).map((i) => `<span class="badge badge-neutral">${escapeHtml(i)}</span>`).join('')}
                  </div>
                </div>
              </div>

              ${viewer && !isSelf ? `
                <div class="flex-center">
                  <button type="button" id="pub-follow-btn" class="btn btn-sm ${following ? 'btn-secondary' : 'btn-outline'}">${following ? 'Following' : '+ Follow'}</button>
                  ${isStudentViewer ? (
                    connStatus === 'connected' ? '<span class="badge badge-teal">Connected</span>' :
                    connStatus === 'pending_sent' ? '<span class="badge badge-neutral">Request Sent</span>' :
                    connStatus === 'pending_received' ? `<button type="button" id="pub-accept-conn-btn" class="btn btn-primary btn-sm">Accept Connection</button>` :
                    `<button type="button" id="pub-connect-btn" class="btn btn-primary btn-sm">Connect</button>`
                  ) : ''}
                </div>
              ` : ''}
            </div>
          </div>

          ${(ws.skillEvidence || []).length ? `
            <div class="card mb-3">
              <h3 class="mb-1" style="font-size:1rem;">Skill Evidence Map</h3>
              <div class="cards-grid-3">
                ${ws.skillEvidence.map((se) => `
                  <div style="padding:0.65rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                    <span class="badge badge-violet">${escapeHtml(se.skill)}</span>
                    <div class="text-sm mt-1 fw-600">${escapeHtml(se.note || se.evidenceType)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="pill-tabs mb-2">
            <button type="button" class="pill-tab ${uiState.publicProfileTab === 'overview' ? 'active' : ''}" data-pub-tab="overview">Portfolio (${portfolioAchievements.length + portfolioProjects.length})</button>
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
    const rerender = () => renderPublicProfilePage(container, targetUserId);

    const renderProjectCard = (pr) => `
      <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.6rem;">
        <div>
          <div class="flex-between mb-1">
            <span class="badge badge-creation">${escapeHtml(pr.category)}</span>
            <span class="badge badge-teal">${escapeHtml(pr.status)}</span>
          </div>
          <h4>${escapeHtml(pr.title)}</h4>
          <p class="text-sm">${escapeHtml(pr.description)}</p>
          ${(pr.techStack || []).length ? `<div class="flex-center mb-1">${pr.techStack.map((t) => `<span class="badge badge-neutral">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
        </div>
        ${renderEngagementBarHtml(`${user.id}:prj:${pr.id}`, 'project', user.id, viewer, ws)}
      </div>
    `;

    const renderAchCard = (a) => `
      <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.6rem;">
        <div>
          <div class="flex-between mb-1"><span class="badge badge-achievements">${escapeHtml(a.category)}</span><span class="text-muted" style="font-size:0.78rem;">${formatDate(a.date)}</span></div>
          <h4>${escapeHtml(a.title)}</h4>
          <p class="text-sm">${escapeHtml(a.description)}</p>
          <div class="text-muted" style="font-size:0.78rem;">Issued by ${escapeHtml(a.organisation || '—')}</div>
        </div>
        ${renderEngagementBarHtml(`${user.id}:ach:${a.id}`, 'achievement', user.id, viewer, ws)}
      </div>
    `;

    const renderResCard = (r) => `
      <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.6rem;">
        <div>
          <div class="flex-between mb-1"><span class="badge badge-learning">${escapeHtml(r.type)}</span><span class="text-muted">${escapeHtml(r.subject)}</span></div>
          <h4>${escapeHtml(r.title)}</h4>
          <p class="text-sm">${escapeHtml(r.content)}</p>
          ${r.url ? `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" class="text-sm fw-600">Open Link &rarr;</a>` : ''}
        </div>
        ${renderEngagementBarHtml(`${user.id}:res:${r.id}`, 'resource', user.id, viewer, ws)}
      </div>
    `;

    if (tab === 'overview') {
      if (!portfolioAchievements.length && !portfolioProjects.length) {
        tabBox.innerHTML = `<div class="empty-state"><h3>No Permitted Portfolio Items</h3><p class="text-muted">No portfolio items are visible for your current access level.</p></div>`;
      } else {
        tabBox.innerHTML = `
          ${portfolioProjects.length ? `<h3 class="mb-1">Featured Projects</h3><div class="cards-grid-2 mb-3">${portfolioProjects.map(renderProjectCard).join('')}</div>` : ''}
          ${portfolioAchievements.length ? `<h3 class="mb-1">Featured Achievements</h3><div class="cards-grid-2">${portfolioAchievements.map(renderAchCard).join('')}</div>` : ''}
        `;
      }
    } else if (tab === 'achievements') {
      tabBox.innerHTML = pubAchievements.length ? `<div class="cards-grid-2">${pubAchievements.map(renderAchCard).join('')}</div>` : `<div class="empty-state"><h3>No Permitted Achievements</h3></div>`;
    } else if (tab === 'projects') {
      tabBox.innerHTML = pubProjects.length ? `<div class="cards-grid-2">${pubProjects.map(renderProjectCard).join('')}</div>` : `<div class="empty-state"><h3>No Permitted Projects</h3></div>`;
    } else if (tab === 'resources') {
      tabBox.innerHTML = pubResources.length ? `<div class="cards-grid-2">${pubResources.map(renderResCard).join('')}</div>` : `<div class="empty-state"><h3>No Permitted Resources</h3></div>`;
    }

    bindEngagementEvents(tabBox, viewer, rerender);

    container.querySelectorAll('[data-pub-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.publicProfileTab = btn.dataset.pubTab;
        rerender();
      });
    });

    const followBtn = document.getElementById('pub-follow-btn');
    if (followBtn && viewer) {
      followBtn.addEventListener('click', () => {
        const s = getSocialStore();
        const idx = s.follows.findIndex((f) => f.followerId === viewer.id && f.followingId === user.id);
        if (idx >= 0) {
          s.follows.splice(idx, 1);
          showToast(`Unfollowed ${p.fullName}.`);
        } else {
          s.follows.push({ followerId: viewer.id, followingId: user.id, createdAt: new Date().toISOString() });
          pushNotification({
            recipientId: user.id,
            actorId: viewer.id,
            type: 'follow',
            title: 'New Follower',
            message: `${viewer.fullName} started following you.`,
            targetRoute: 'people',
            targetOwnerId: viewer.id,
            prefKey: 'notifyFollowers'
          });
          showToast(`Following ${p.fullName}!`, 'success');
        }
        saveSocialStore(s);
        rerender();
      });
    }

    const connBtn = document.getElementById('pub-connect-btn');
    if (connBtn && viewer) {
      connBtn.addEventListener('click', () => {
        const s = getSocialStore();
        s.connectionRequests.push({ id: uid('creq'), fromId: viewer.id, toId: user.id, status: 'pending', createdAt: new Date().toISOString() });
        saveSocialStore(s);
        pushNotification({
          recipientId: user.id,
          actorId: viewer.id,
          type: 'connection_request',
          title: 'Connection Request',
          message: `${viewer.fullName} sent you a connection request.`,
          targetRoute: 'people',
          targetOwnerId: viewer.id,
          prefKey: 'notifyConnections'
        });
        showToast('Connection request sent!', 'success');
        rerender();
      });
    }

    const accBtn = document.getElementById('pub-accept-conn-btn');
    if (accBtn && viewer) {
      accBtn.addEventListener('click', () => {
        const s = getSocialStore();
        const req = s.connectionRequests.find((r) => r.fromId === user.id && r.toId === viewer.id && r.status === 'pending');
        if (req) req.status = 'accepted';
        saveSocialStore(s);
        pushNotification({
          recipientId: user.id,
          actorId: viewer.id,
          type: 'connection_accepted',
          title: 'Connection Accepted',
          message: `${viewer.fullName} accepted your connection request.`,
          targetRoute: 'people',
          targetOwnerId: viewer.id,
          prefKey: 'notifyConnections'
        });
        showToast(`Connected with ${p.fullName}!`, 'success');
        rerender();
      });
    }

    const repUserBtn = document.getElementById('pub-report-user-btn');
    if (repUserBtn) repUserBtn.addEventListener('click', () => openReportModal({ targetType: 'profile', targetUserId: user.id, viewerUser: viewer }));

    const blockBtn = document.getElementById('pub-block-user-btn');
    if (blockBtn && viewer) {
      blockBtn.addEventListener('click', () => {
        Modal.confirm({
          title: `Block ${p.fullName}`,
          message: 'Blocked users cannot see your content, follow you, or comment on your posts, and their content will be hidden from you.',
          confirmLabel: 'Block User',
          onConfirm: () => {
            const s = getSocialStore();
            if (!s.blocks.some((b) => b.blockerId === viewer.id && b.blockedId === user.id)) {
              s.blocks.push({ blockerId: viewer.id, blockedId: user.id, createdAt: new Date().toISOString() });
            }
            s.follows = s.follows.filter((f) => !(f.followerId === viewer.id && f.followingId === user.id) && !(f.followerId === user.id && f.followingId === viewer.id));
            s.connectionRequests = s.connectionRequests.filter((r) => !((r.fromId === viewer.id && r.toId === user.id) || (r.fromId === user.id && r.toId === viewer.id)));
            saveSocialStore(s);
            showToast(`${p.fullName} has been blocked.`);
            navigate('people');
          }
        });
      });
    }
  }

  /* ------------------------------------------------------------------------
     Private Workspace Shell
     ------------------------------------------------------------------------ */
  const ROUTE_TITLES = {
    dashboard: ['Dashboard', 'Your GrowthSpace overview & quick actions'],
    activity: ['Activity & Notifications', 'Interactive notifications & chronological action log'],
    vault: ['Vault & Collections', 'Folder-organised documents, saved resources & collections'],
    documents: ['Documents', 'Unified library of all your uploaded files'],
    achievements: ['Achievements', 'Academic honours, certifications, hackathons & milestones'],
    resources: ['Notes & Resources', 'Study materials, notes & published learning guides'],
    projects: ['Projects & Collaboration', 'Manage solo & team builds, roles, links & feedback'],
    'growth-journey': ['Growth Journey & Reports', 'Semester-wise timeline, growth reports & comparison'],
    portfolio: ['Portfolio & Resume', 'Curate portfolio work, view insights & build your resume'],
    profile: ['Public Profile & Story', 'Profile, Skill Evidence Map, Privacy Preview & My Story'],
    'shared-resources': ['Shared Resources', 'Published items & community bookmarks'],
    people: ['People & Connections', 'Search students, manage followers & connection requests'],
    explore: ['Explore & Opportunities', 'Discover permitted student work & Opportunity Hub'],
    communities: ['Study Circles & Communities', 'Join subject study circles & college spaces'],
    planner: ['Academic Planner', 'Assignments, examinations, events & deadline reminders'],
    'share-studio': ['GrowthSpace Share Studio', 'Generate and download branded visual growth cards'],
    feedback: ['Feedback & Discussions', 'Peer feedback studio & Ask the Creator Q&A'],
    settings: ['Settings', 'Account, privacy, notifications, engagement, appearance & data'],
    'recruiter-dashboard': ['Recruiter Dashboard', 'Discover talent and manage your candidate pipeline'],
    'recruiter-discover': ['Discover Students', 'Explore students with discoverable public profiles'],
    'recruiter-search': ['Search & Filters', 'Filter candidates by college, department, skills & interests'],
    'recruiter-saved': ['Saved Candidates', 'Your private shortlist & candidate notes'],
    'recruiter-portfolios': ['Public Portfolios', 'Explore published student projects & achievements'],
    'recruiter-notifications': ['Notifications', 'Updates from your recruiter workspace']
  };

  function renderWorkspaceShell(route, user) {
    const publicShell = document.getElementById('public-shell');
    const workspaceShell = document.getElementById('workspace-shell');
    publicShell.classList.add('hidden');
    document.getElementById('public-main').innerHTML = '';
    workspaceShell.classList.remove('hidden');

    const ws = getWorkspace(user.id);
    applyUserPreferences(ws);

    const isRecruiter = user.accountType === 'recruiter';
    document.getElementById('student-sidebar-nav').classList.toggle('hidden', isRecruiter);
    document.getElementById('recruiter-sidebar-nav').classList.toggle('hidden', !isRecruiter);
    document.getElementById('sidebar-storage-mini').classList.toggle('hidden', isRecruiter);

    document.querySelectorAll('.nav-icon[data-icon]').forEach((el) => {
      if (!el.innerHTML) el.innerHTML = ICONS[el.dataset.icon] || '';
    });
    document.querySelectorAll('.sidebar-link').forEach((link) => {
      const linkRoute = link.dataset.route;
      const isMatch = linkRoute === route || (route === 'documents' && linkRoute === 'vault') || (route === 'shared-resources' && linkRoute === 'explore');
      link.classList.toggle('active', isMatch);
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

    const unreadCount = getUnreadNotificationCount(user.id) + (ws.activities || []).filter((a) => !a.read).length;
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
    if (quickAdd) {
      quickAdd.innerHTML = isRecruiter
        ? `${ICONS.search}<span>Find Students</span>`
        : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>Quick Add</span>`;
    }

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
      else if (route === 'people') renderPeopleView(content, user, ws);
      else if (route === 'explore') renderExplorePage(content, true);
      else if (route === 'communities') renderCommunitiesView(content, user, ws);
      else if (route === 'planner') renderPlannerView(content, user, ws);
      else if (route === 'share-studio') renderShareStudioView(content, user, ws, metrics);
      else if (route === 'feedback') renderFeedbackView(content, user, ws);
      else if (route === 'settings') renderSettingsView(content, user, ws, metrics);
      else renderDashboardView(content, user, ws, metrics);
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
    const notesMap = ws.recruiterNotes || {};

    if (route === 'recruiter-dashboard') {
      const savedCandidates = candidates.filter((c) => savedIds.includes(c.userId));
      const recent = candidates.slice(0, 3);
      const unreadNotifs = getUnreadNotificationCount(user.id) + (ws.activities || []).filter((a) => !a.read).length;
      container.innerHTML = `
        <section class="recruiter-welcome card">
          <div><span class="section-kicker">${escapeHtml(ws.profile.company || 'Recruiter Workspace')}</span><h2>Welcome, ${escapeHtml(ws.profile.fullName)}.</h2><p class="text-muted">Discover student talent through work they have chosen to share publicly.</p></div>
          <div class="flex-center">
            <a href="#recruiter-search" class="btn btn-outline">Search &amp; Filters</a>
            <a href="#recruiter-discover" class="btn btn-primary">Discover Students</a>
          </div>
        </section>
        <div class="cards-grid-3 recruiter-stats-grid">
          <div class="card"><span class="text-muted">Discoverable students</span><div class="stat-number">${candidates.length}</div><p class="text-sm text-muted">Public profiles available</p></div>
          <div class="card"><span class="text-muted">Saved candidates</span><div class="stat-number">${savedCandidates.length}</div><p class="text-sm text-muted">In your private shortlist</p></div>
          <div class="card"><span class="text-muted">Unread notifications</span><div class="stat-number">${unreadNotifs}</div><p class="text-sm text-muted">${escapeHtml(ws.profile.company || 'Recruiter account')}</p></div>
        </div>
        <div class="flex-between mb-1"><div><h2>Recently discoverable students</h2><p class="text-muted text-sm">Only student profiles accessible to public/recruiter viewers are shown.</p></div><a href="#recruiter-discover" class="btn btn-ghost btn-sm">View all →</a></div>
        ${recent.length ? `<div class="cards-grid-3">${recent.map((entry) => recruiterCandidateCard(entry, savedIds)).join('')}</div>` : recruiterEmptyState('No public student profiles are available yet','When students choose to make their profiles discoverable, they will appear here.')}`;
      bindRecruiterSaveButtons(container, user);
      return;
    }

    if (route === 'recruiter-discover' || route === 'recruiter-search') {
      const colleges = Array.from(new Set(candidates.map((c) => c.profile.institution).filter(Boolean))).sort();
      const depts = Array.from(new Set(candidates.map((c) => c.profile.major).filter(Boolean))).sort();
      const allSkills = Array.from(new Set(candidates.flatMap((c) => c.profile.skills || []))).sort();

      const query = uiState.recruiterSearch.trim().toLowerCase();
      const filtered = candidates.filter(({ profile: p, username }) => {
        if (uiState.recruiterCollege !== 'all' && p.institution !== uiState.recruiterCollege) return false;
        if (uiState.recruiterDept !== 'all' && p.major !== uiState.recruiterDept) return false;
        if (uiState.recruiterSkill !== 'all' && !(p.skills || []).includes(uiState.recruiterSkill)) return false;
        const hay = [p.fullName, username || '', p.headline, p.major, p.institution, p.bio, ...(p.skills || []), ...(p.interests || [])].join(' ').toLowerCase();
        return !query || hay.includes(query);
      });

      container.innerHTML = `
        <div class="section-heading" style="text-align:left; margin:0 0 1.25rem; max-width:none;">
          <span class="section-kicker">Talent Discovery</span>
          <h2>${route === 'recruiter-search' ? 'Search &amp; Filter Students' : 'Discover Students'}</h2>
          <p class="text-muted">Filter public student profiles by college, department, skills, and interests. Private records are strictly excluded.</p>
        </div>
        <div class="page-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">${ICONS.search}<input id="recruiter-search-input" class="form-control" type="search" placeholder="Search name, skills, course, university..." value="${escapeHtml(uiState.recruiterSearch)}"></div>
            <select id="rec-filter-college" class="form-control">
              <option value="all">All Colleges</option>
              ${colleges.map((c) => `<option value="${escapeHtml(c)}" ${uiState.recruiterCollege === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
            <select id="rec-filter-dept" class="form-control">
              <option value="all">All Departments</option>
              ${depts.map((d) => `<option value="${escapeHtml(d)}" ${uiState.recruiterDept === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
            </select>
            <select id="rec-filter-skill" class="form-control">
              <option value="all">All Skills</option>
              ${allSkills.map((sk) => `<option value="${escapeHtml(sk)}" ${uiState.recruiterSkill === sk ? 'selected' : ''}>${escapeHtml(sk)}</option>`).join('')}
            </select>
          </div>
          <span class="text-muted text-sm">${filtered.length} public ${filtered.length === 1 ? 'profile' : 'profiles'}</span>
        </div>
        ${filtered.length ? `<div class="cards-grid-3">${filtered.map((entry) => recruiterCandidateCard(entry, savedIds)).join('')}</div>` : recruiterEmptyState('No matching public students','Try adjusting your search or filter selections. Private student profiles are never displayed.')}`;

      const input = document.getElementById('recruiter-search-input');
      input.addEventListener('input', () => {
        uiState.recruiterSearch = input.value;
        const pos = input.selectionStart;
        renderRecruiterWorkspaceRoute(route, container, user, getWorkspace(user.id));
        const next = document.getElementById('recruiter-search-input');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
      document.getElementById('rec-filter-college').addEventListener('change', (e) => { uiState.recruiterCollege = e.target.value; renderRecruiterWorkspaceRoute(route, container, user, getWorkspace(user.id)); });
      document.getElementById('rec-filter-dept').addEventListener('change', (e) => { uiState.recruiterDept = e.target.value; renderRecruiterWorkspaceRoute(route, container, user, getWorkspace(user.id)); });
      document.getElementById('rec-filter-skill').addEventListener('change', (e) => { uiState.recruiterSkill = e.target.value; renderRecruiterWorkspaceRoute(route, container, user, getWorkspace(user.id)); });
      bindRecruiterSaveButtons(container, user);
      return;
    }

    if (route === 'recruiter-saved') {
      const saved = candidates.filter((c) => savedIds.includes(c.userId));
      container.innerHTML = `
        <div class="section-heading" style="text-align:left; margin:0 0 1.25rem; max-width:none;">
          <span class="section-kicker">Your Shortlist</span>
          <h2>Saved Candidates</h2>
          <p class="text-muted">Private shortlist and recruiter notes for this recruiter account.</p>
        </div>
        ${saved.length ? `
          <div class="cards-grid-2">
            ${saved.map((entry) => `
              <div class="card">
                ${recruiterCandidateCard(entry, savedIds)}
                <div class="mt-2">
                  <label class="form-label" for="rec-note-${escapeHtml(entry.userId)}">Private Recruiter Notes</label>
                  <div class="flex-center">
                    <input type="text" class="form-control rec-note-input" id="rec-note-${escapeHtml(entry.userId)}" data-candidate-id="${escapeHtml(entry.userId)}" value="${escapeHtml(notesMap[entry.userId] || '')}" placeholder="Add private evaluation notes..." style="flex:1;" />
                    <button type="button" class="btn btn-outline btn-sm rec-save-note-btn" data-candidate-id="${escapeHtml(entry.userId)}">Save Note</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : recruiterEmptyState('No saved candidates yet','Visit Discover Students and save profiles you would like to review later.')}`;
      bindRecruiterSaveButtons(container, user);
      container.querySelectorAll('.rec-save-note-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.candidateId;
          const noteVal = document.getElementById(`rec-note-${cid}`).value.trim();
          updateWorkspace(user.id, (w) => {
            w.recruiterNotes = w.recruiterNotes || {};
            w.recruiterNotes[cid] = noteVal;
            return w;
          });
          showToast('Candidate note saved.', 'success');
        });
      });
      return;
    }

    if (route === 'recruiter-portfolios') {
      const portfolioCandidates = candidates.filter((entry) => {
        const target = getWorkspace(entry.userId);
        return target && ((target.projects || []).some((x) => normalizeVisibility(x.visibility, 'only_me') === 'everyone' && x.inPortfolio) || (target.achievements || []).some((x) => normalizeVisibility(x.visibility, 'only_me') === 'everyone' && x.inPortfolio));
      });
      container.innerHTML = `<div class="section-heading" style="text-align:left; margin:0 0 1.25rem; max-width:none;"><span class="section-kicker">Student Work Showcase</span><h2>Public Portfolios</h2><p class="text-muted">Browse student profiles with curated work explicitly published to their public portfolio.</p></div>${portfolioCandidates.length ? `<div class="cards-grid-3">${portfolioCandidates.map((entry) => recruiterCandidateCard(entry, savedIds)).join('')}</div>` : recruiterEmptyState('No public portfolios yet','Published student portfolios will appear here when students publish portfolio items.')}`;
      bindRecruiterSaveButtons(container, user);
      return;
    }

    if (route === 'recruiter-notifications') {
      const notifs = getUserNotifications(user.id);
      const activities = ws.activities || [];
      container.innerHTML = `
        <div class="flex-between mb-2">
          <div>
            <h2 style="margin:0;">Recruiter Notifications</h2>
            <p class="text-muted text-sm" style="margin:0;">Updates related to your saved candidates and recruiter account.</p>
          </div>
          <button id="recruiter-mark-read" class="btn btn-outline btn-sm" type="button">Mark All as Read</button>
        </div>
        ${(notifs.length || activities.length) ? `
          <div class="card">
            ${notifs.map((n) => `
              <div class="activity-row notif-card ${n.read ? '' : 'is-unread'}" style="padding:0.9rem; border-radius:10px; margin-bottom:0.5rem;">
                <div>
                  <strong>${escapeHtml(n.title)}</strong>
                  <p class="text-sm" style="margin:0.2rem 0;">${escapeHtml(n.message)}</p>
                  <span class="text-muted" style="font-size:0.76rem;">${formatDateTime(n.createdAt)}</span>
                </div>
                <span class="badge ${n.read ? 'badge-neutral' : 'badge-violet'}">${n.read ? 'Read' : 'New'}</span>
              </div>
            `).join('')}
            ${activities.map((a) => `
              <div class="activity-row">
                <div><strong>${escapeHtml(a.message || 'Workspace update')}</strong><p class="text-muted text-sm" style="margin:0;">${formatDateTime(a.timestamp || a.createdAt)}</p></div>
                <span class="badge ${a.read ? 'badge-neutral' : 'badge-violet'}">${a.read ? 'Read' : 'New'}</span>
              </div>
            `).join('')}
          </div>
        ` : recruiterEmptyState('You are all caught up','Recruiter workspace updates will appear here.')}`;
      const mark = document.getElementById('recruiter-mark-read');
      if (mark) {
        mark.addEventListener('click', () => {
          updateWorkspace(user.id, (current) => {
            (current.activities || []).forEach((a) => { a.read = true; });
            return current;
          });
          const s = getSocialStore();
          (s.notifications || []).forEach((n) => { if (n.recipientId === user.id) n.read = true; });
          saveSocialStore(s);
          renderWorkspaceShell('recruiter-notifications', user);
        });
      }
      return;
    }

    if (route === 'settings') {
      renderRecruiterSettings(container, user, ws);
      return;
    }
    renderRecruiterWorkspaceRoute('recruiter-dashboard', container, user, ws);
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
    const unreadNotifs = getUserNotifications(user.id).filter((n) => !n.read);
    const upcomingTasks = (ws.plannerTasks || []).filter((t) => t.status !== 'Completed').sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')).slice(0, 3);
    const pendingInvites = (getSocialStore().collabInvites || []).filter((inv) => inv.targetUserId === user.id && inv.status === 'pending');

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
                <span class="badge ${visibilityMeta(ws.profile.visibility).badge}">Profile: ${escapeHtml(visibilityMeta(ws.profile.visibility).label)}</span>
                ${unreadNotifs.length ? `<a href="#activity" class="badge badge-coral">${unreadNotifs.length} Unread Notification${unreadNotifs.length > 1 ? 's' : ''}</a>` : ''}
                ${pendingInvites.length ? `<a href="#projects" class="badge badge-creation">${pendingInvites.length} Project Invite${pendingInvites.length > 1 ? 's' : ''}</a>` : ''}
              </div>
            </div>
          </div>

          <div class="quick-actions-row">
            <button type="button" class="btn btn-primary btn-sm" id="qa-upload-doc">+ Upload Document</button>
            <button type="button" class="btn btn-outline btn-sm" id="qa-add-ach">+ Add Achievement</button>
            <button type="button" class="btn btn-outline btn-sm" id="qa-add-res">+ Create Note</button>
            <button type="button" class="btn btn-outline btn-sm" id="qa-add-prj">+ Start Project</button>
            <a href="#share-studio" class="btn btn-outline btn-sm">Share Studio</a>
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
          <div class="stat-card-sub">${metrics.counts.publicItems} shared item(s)</div>
        </div>
      </div>

      <div class="dashboard-grid">
        <div style="display:flex; flex-direction:column; gap:1.25rem;">
          <div class="card">
            <div class="flex-between mb-2">
              <h3 style="margin:0;">Growth Progress</h3>
              <a href="#growth-journey" class="text-sm fw-600">Growth Journey &amp; Reports &rarr;</a>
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
              <h3 style="margin:0;">Upcoming Academic Deadlines</h3>
              <a href="#planner" class="text-sm fw-600">Open Planner &rarr;</a>
            </div>
            ${upcomingTasks.length ? `
              <div style="display:flex; flex-direction:column; gap:0.6rem;">
                ${upcomingTasks.map((t) => `
                  <div style="padding:0.65rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                    <div class="flex-between">
                      <strong class="text-sm">${escapeHtml(t.title)}</strong>
                      <span class="badge badge-learning">${escapeHtml(t.type)}</span>
                    </div>
                    <div class="text-muted" style="font-size:0.76rem;">Due ${formatDate(t.dueDate)} &bull; ${escapeHtml(t.course || 'General')}</div>
                  </div>
                `).join('')}
              </div>
            ` : `<p class="text-muted text-sm" style="margin:0;">No upcoming planner tasks. Add assignments, exams, or deadlines in Academic Planner.</p>`}
          </div>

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
              <a href="#activity" class="text-sm fw-600">Notifications &amp; Log &rarr;</a>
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
        </div>
      </div>
    `;

    document.getElementById('qa-upload-doc').addEventListener('click', () => openUploadModal(user));
    document.getElementById('qa-add-ach').addEventListener('click', () => openAchievementModal(user));
    document.getElementById('qa-add-res').addEventListener('click', () => openResourceModal(user));
    document.getElementById('qa-add-prj').addEventListener('click', () => openProjectModal(user));
  }

  /* ------------------------------------------------------------------------
     2. Activity & Interactive Notifications View (Part 10)
     ------------------------------------------------------------------------ */
  function renderActivityView(container, user, ws) {
    const notifications = getUserNotifications(user.id);
    const activities = ws.activities || [];
    const mainTab = uiState.activityMainTab || 'notifications';
    const filter = uiState.activityFilter;
    const filteredActs = filter === 'all' ? activities : activities.filter((a) => a.dimension === filter);
    const unreadNotifCount = notifications.filter((n) => !n.read).length;
    const unreadActCount = activities.filter((a) => !a.read).length;

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${mainTab === 'notifications' ? 'active' : ''}" data-act-main="notifications">Notifications (${unreadNotifCount} unread)</button>
          <button type="button" class="pill-tab ${mainTab === 'log' ? 'active' : ''}" data-act-main="log">Activity Log (${unreadActCount} new)</button>
        </div>
        <button type="button" id="mark-all-read-btn" class="btn btn-outline btn-sm">Mark All as Read</button>
      </div>

      ${mainTab === 'notifications' ? `
        ${notifications.length ? `
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            ${notifications.map((n) => `
              <div class="card card-hover notif-card ${n.read ? '' : 'is-unread'}" style="cursor:pointer;" data-open-notif="${escapeHtml(n.id)}">
                <div class="flex-between">
                  <div class="flex-center">
                    <span class="badge badge-violet">${escapeHtml(n.title)}</span>
                    ${!n.read ? '<span class="badge badge-coral">Unread</span>' : '<span class="badge badge-neutral">Read</span>'}
                  </div>
                  <div class="flex-center">
                    <span class="text-muted" style="font-size:0.78rem;">${formatDateTime(n.createdAt)}</span>
                    ${!n.read ? `<button type="button" class="btn btn-ghost btn-sm mark-one-notif-btn" data-notif-id="${escapeHtml(n.id)}">Mark Read</button>` : ''}
                  </div>
                </div>
                <p style="margin:0.45rem 0 0; font-weight:600; color:var(--indigo);">${escapeHtml(n.message)}</p>
                <div class="text-muted mt-1" style="font-size:0.78rem;">Click to open ${n.targetKey ? 'the related content' : 'the related page'} &rarr;</div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-state-icon">${ICONS.activity}</div>
            <h3>No notifications yet</h3>
            <p class="text-muted">Likes, reactions, comments, followers, connection requests, collaboration invites, feedback, and creator questions will appear here.</p>
          </div>
        `}
      ` : `
        <div class="pill-tabs mb-2">
          ${['all', 'Learning', 'Achievements', 'Creation', 'Sharing'].map((d) => `
            <button type="button" class="pill-tab ${filter === d ? 'active' : ''}" data-act-filter="${d}">${d === 'all' ? 'All Activity' : d}</button>
          `).join('')}
        </div>

        ${filteredActs.length ? `
          <div class="timeline">
            ${filteredActs.map((a) => `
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
      `}
    `;

    container.querySelectorAll('[data-act-main]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.activityMainTab = btn.dataset.actMain;
        renderActivityView(container, user, getWorkspace(user.id));
      });
    });

    container.querySelectorAll('[data-act-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.activityFilter = btn.dataset.actFilter;
        renderActivityView(container, user, getWorkspace(user.id));
      });
    });

    container.querySelectorAll('.mark-one-notif-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const s = getSocialStore();
        const target = (s.notifications || []).find((n) => n.id === btn.dataset.notifId);
        if (target) target.read = true;
        saveSocialStore(s);
        renderWorkspaceShell('activity', user);
      });
    });

    container.querySelectorAll('[data-open-notif]').forEach((card) => {
      card.addEventListener('click', () => {
        const s = getSocialStore();
        const notif = (s.notifications || []).find((n) => n.id === card.dataset.openNotif);
        if (!notif) return;
        notif.read = true;
        saveSocialStore(s);

        if (notif.targetKey && resolveTargetRecord(notif.targetKey)) {
          const [, kindCode] = notif.targetKey.split(':');
          const destRoute = kindCode === 'prj' ? 'projects' : kindCode === 'res' ? 'resources' : kindCode === 'ach' ? 'achievements' : 'growth-journey';
          navigate(destRoute);
          setTimeout(() => {
            openContentDetailModal(notif.targetKey, user, () => renderWorkspaceShell(destRoute, user));
          }, 40);
        } else {
          navigate(notif.targetRoute || 'activity');
        }
      });
    });

    document.getElementById('mark-all-read-btn').addEventListener('click', () => {
      updateWorkspace(user.id, (w) => {
        (w.activities || []).forEach((a) => { a.read = true; });
        return w;
      });
      const s = getSocialStore();
      (s.notifications || []).forEach((n) => { if (n.recipientId === user.id) n.read = true; });
      saveSocialStore(s);
      showToast('All notifications and activity marked as read.', 'success');
      renderWorkspaceShell('activity', user);
    });
  }

  /* ------------------------------------------------------------------------
     3 & 4. Vault & Documents (Unified Document Records + IndexedDB)
     ------------------------------------------------------------------------ */
  function renderVaultOrDocumentsView(container, user, ws, mode) {
    const folders = ws.folders || [];
    const allDocs = ws.documents || [];
    const savedCommunity = ws.savedResources || [];
    const collections = ws.collections || [];
    const activeTab = mode === 'documents' ? 'documents' : (uiState.vaultTab || 'folders');

    const tabsHtml = `
      <div class="page-toolbar mb-2">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${activeTab === 'folders' ? 'active' : ''}" data-vtab="folders">Vault Folders (${allDocs.length})</button>
          <button type="button" class="pill-tab ${activeTab === 'documents' ? 'active' : ''}" data-vtab="documents">All Documents (${allDocs.length})</button>
          <button type="button" class="pill-tab ${activeTab === 'saved' ? 'active' : ''}" data-vtab="saved">Saved from Community (${savedCommunity.length})</button>
          <button type="button" class="pill-tab ${activeTab === 'collections' ? 'active' : ''}" data-vtab="collections">Personal Collections (${collections.length})</button>
        </div>
        <span class="badge badge-private">Vault files are private by default (Only Me)</span>
      </div>
    `;

    if (activeTab === 'saved') {
      container.innerHTML = `
        ${tabsHtml}
        ${savedCommunity.length ? `
          <div class="cards-grid-3">
            ${savedCommunity.map((sr) => `
              <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.65rem;">
                <div>
                  <div class="flex-between mb-1">
                    <span class="badge badge-learning">${escapeHtml(sr.type || 'Resource')}</span>
                    <span class="badge badge-sharing">Attributed Copy</span>
                  </div>
                  <h4>${escapeHtml(sr.title)}</h4>
                  <div class="text-muted text-sm mb-1">
                    Original Creator: <a href="#public-profile/${escapeHtml(sr.originalCreatorId)}" class="fw-600">${escapeHtml(sr.originalCreatorName)}</a>
                    ${sr.originalCreatorUsername ? `(@${escapeHtml(sr.originalCreatorUsername)})` : ''}
                  </div>
                  <p class="text-sm">${escapeHtml(sr.content)}</p>
                  ${sr.url ? `<a href="${escapeHtml(sr.url)}" target="_blank" rel="noopener noreferrer" class="text-sm fw-600">Open Original Source &rarr;</a>` : ''}
                </div>
                <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.6rem;">
                  <span class="text-muted" style="font-size:0.75rem;">Saved ${formatDate(sr.savedAt)}</span>
                  <button type="button" class="btn btn-ghost btn-sm remove-saved-res-btn" data-id="${escapeHtml(sr.id)}" style="color:#B9382C;">Remove</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-state-icon">${ICONS.resources}</div>
            <h3>No saved community resources yet</h3>
            <p class="text-muted">Browse Explore &amp; Opportunities and click "Save to Vault" on any published resource. Original creator attribution is always preserved.</p>
            <a href="#explore" class="btn btn-primary mt-1">Explore Resources</a>
          </div>
        `}
      `;
      container.querySelectorAll('[data-vtab]').forEach((b) => b.addEventListener('click', () => {
        uiState.vaultTab = b.dataset.vtab;
        renderWorkspaceShell(b.dataset.vtab === 'documents' ? 'documents' : 'vault', user);
      }));
      container.querySelectorAll('.remove-saved-res-btn').forEach((btn) => btn.addEventListener('click', () => {
        updateWorkspace(user.id, (w) => {
          w.savedResources = (w.savedResources || []).filter((x) => x.id !== btn.dataset.id);
          return w;
        });
        showToast('Removed saved resource from Vault.');
        renderWorkspaceShell('vault', user);
      }));
      return;
    }

    if (activeTab === 'collections') {
      container.innerHTML = `
        ${tabsHtml}
        <div class="flex-between mb-2">
          <p class="text-muted text-sm" style="margin:0;">Group your Vault documents, study notes, and saved community resources into personal study collections.</p>
          <button type="button" id="new-collection-btn" class="btn btn-primary btn-sm">+ New Collection</button>
        </div>
        ${collections.length ? `
          <div class="cards-grid-2">
            ${collections.map((col) => {
              const docItems = (col.docIds || []).map((id) => allDocs.find((d) => d.id === id)).filter(Boolean);
              const savedItems = (col.savedIds || []).map((id) => savedCommunity.find((s) => s.id === id)).filter(Boolean);
              return `
                <div class="card card-hover">
                  <div class="flex-between mb-1">
                    <h3 style="margin:0;">${escapeHtml(col.name)}</h3>
                    <span class="badge badge-violet">${docItems.length + savedItems.length} Items</span>
                  </div>
                  <p class="text-sm">${escapeHtml(col.description || 'Personal study collection')}</p>
                  <div style="display:flex; flex-direction:column; gap:0.4rem; margin-bottom:0.8rem;">
                    ${docItems.map((d) => `<div class="text-sm"><span class="badge badge-learning">Doc</span> ${escapeHtml(d.name)}</div>`).join('')}
                    ${savedItems.map((sr) => `<div class="text-sm"><span class="badge badge-sharing">By ${escapeHtml(sr.originalCreatorName)}</span> ${escapeHtml(sr.title)}</div>`).join('')}
                    ${(!docItems.length && !savedItems.length) ? '<span class="text-muted text-sm">Empty collection — click Manage Items to add files or saved resources.</span>' : ''}
                  </div>
                  <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
                    <button type="button" class="btn btn-outline btn-sm manage-col-btn" data-id="${escapeHtml(col.id)}">Manage Items</button>
                    <button type="button" class="btn btn-ghost btn-sm del-col-btn" data-id="${escapeHtml(col.id)}" style="color:#B9382C;">Delete</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-state-icon">${ICONS.vault}</div>
            <h3>No personal collections yet</h3>
            <p class="text-muted">Create collections like "Midterm Prep" or "Capstone References" to organise files and saved resources.</p>
          </div>
        `}
      `;
      container.querySelectorAll('[data-vtab]').forEach((b) => b.addEventListener('click', () => {
        uiState.vaultTab = b.dataset.vtab;
        renderWorkspaceShell(b.dataset.vtab === 'documents' ? 'documents' : 'vault', user);
      }));
      document.getElementById('new-collection-btn').addEventListener('click', () => {
        Modal.open({
          title: 'Create Personal Collection',
          bodyHtml: `
            <form id="new-col-form">
              <div class="form-group"><label class="form-label" for="col-name">Collection Name *</label><input id="col-name" class="form-control" required placeholder="e.g., Data Structures Exam Kit" /></div>
              <div class="form-group"><label class="form-label" for="col-desc">Description</label><textarea id="col-desc" class="form-control" placeholder="What is this collection for?"></textarea></div>
              <button type="submit" class="btn btn-primary btn-full">Create Collection</button>
            </form>
          `,
          onOpen: () => {
            document.getElementById('new-col-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const name = document.getElementById('col-name').value.trim();
              if (!name) return;
              updateWorkspace(user.id, (w) => {
                w.collections = w.collections || [];
                w.collections.unshift({ id: uid('col'), name, description: document.getElementById('col-desc').value.trim(), docIds: [], savedIds: [], createdAt: new Date().toISOString() });
                return w;
              });
              Modal.close();
              showToast(`Collection "${name}" created.`, 'success');
              renderWorkspaceShell('vault', user);
            });
          }
        });
      });
      container.querySelectorAll('.manage-col-btn').forEach((btn) => btn.addEventListener('click', () => {
        const col = collections.find((c) => c.id === btn.dataset.id);
        if (!col) return;
        Modal.open({
          title: `Manage "${col.name}"`,
          bodyHtml: `
            <form id="col-items-form">
              <h4 class="mb-1">Vault Documents</h4>
              <div class="mb-2" style="max-height:140px; overflow:auto; border:1px solid var(--border); border-radius:8px; padding:0.5rem;">
                ${allDocs.length ? allDocs.map((d) => `<label class="checkbox-inline" style="display:flex; margin-bottom:0.3rem;"><input type="checkbox" name="col-doc" value="${escapeHtml(d.id)}" ${(col.docIds || []).includes(d.id) ? 'checked' : ''} /><span>${escapeHtml(d.name)}</span></label>`).join('') : '<span class="text-muted text-sm">No documents uploaded.</span>'}
              </div>
              <h4 class="mb-1">Saved Community Resources (Attributed)</h4>
              <div class="mb-2" style="max-height:140px; overflow:auto; border:1px solid var(--border); border-radius:8px; padding:0.5rem;">
                ${savedCommunity.length ? savedCommunity.map((sr) => `<label class="checkbox-inline" style="display:flex; margin-bottom:0.3rem;"><input type="checkbox" name="col-saved" value="${escapeHtml(sr.id)}" ${(col.savedIds || []).includes(sr.id) ? 'checked' : ''} /><span>${escapeHtml(sr.title)} (by ${escapeHtml(sr.originalCreatorName)})</span></label>`).join('') : '<span class="text-muted text-sm">No saved community resources yet.</span>'}
              </div>
              <button type="submit" class="btn btn-primary btn-full">Save Collection Items</button>
            </form>
          `,
          onOpen: () => {
            document.getElementById('col-items-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const docIds = Array.from(document.querySelectorAll('input[name="col-doc"]:checked')).map((x) => x.value);
              const savedIds = Array.from(document.querySelectorAll('input[name="col-saved"]:checked')).map((x) => x.value);
              updateWorkspace(user.id, (w) => {
                const target = (w.collections || []).find((c) => c.id === col.id);
                if (target) { target.docIds = docIds; target.savedIds = savedIds; }
                return w;
              });
              Modal.close();
              showToast('Collection updated.', 'success');
              renderWorkspaceShell('vault', user);
            });
          }
        });
      }));
      container.querySelectorAll('.del-col-btn').forEach((btn) => btn.addEventListener('click', () => {
        updateWorkspace(user.id, (w) => {
          w.collections = (w.collections || []).filter((c) => c.id !== btn.dataset.id);
          return w;
        });
        showToast('Collection deleted.');
        renderWorkspaceShell('vault', user);
      }));
      return;
    }

    const effectiveMode = activeTab === 'documents' ? 'documents' : 'vault';
    const viewMode = uiState.docViewMode || (ws.settings && ws.settings.defaultDocView) || 'grid';
    const currentFolder = effectiveMode === 'vault' ? uiState.vaultFolderId : 'all';

    let docs = allDocs.filter((d) => {
      if (effectiveMode === 'vault' && currentFolder !== 'all' && d.folderId !== currentFolder) return false;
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

    if (effectiveMode === 'vault') {
      container.innerHTML = `
        ${tabsHtml}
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
      container.innerHTML = `${tabsHtml}${mainPanelHtml}`;
    }

    container.querySelectorAll('[data-vtab]').forEach((b) => {
      b.addEventListener('click', () => {
        uiState.vaultTab = b.dataset.vtab;
        renderWorkspaceShell(b.dataset.vtab === 'documents' ? 'documents' : 'vault', user);
      });
    });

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
      const visInfo = visibilityMeta(a.visibility);
      return `
        <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.7rem;">
          <div>
            <div class="flex-between mb-1">
              <span class="badge badge-achievements">${escapeHtml(a.category)}</span>
              <div class="flex-center">
                ${a.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                <span class="badge ${visInfo.badge}">${escapeHtml(visInfo.label)}</span>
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
              <button type="button" class="btn btn-ghost btn-sm ach-share-btn" data-id="${escapeHtml(a.id)}">Share Card</button>
              <button type="button" class="btn btn-ghost btn-sm gs-detail-btn" data-target-key="${escapeHtml(user.id)}:ach:${escapeHtml(a.id)}">Details</button>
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

    container.querySelectorAll('.ach-share-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.shareStudioPreset = `${user.id}:ach:${btn.dataset.id}`;
        navigate('share-studio');
      });
    });

    bindEngagementEvents(container, user, () => renderWorkspaceShell('achievements', user));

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
                ${VISIBILITY_OPTIONS.map((o) => {
                  const cur = normalizeVisibility(existing ? existing.visibility : (ws.settings.defaultContentVisibility || 'only_me'));
                  return `<option value="${o.value}" ${cur === o.value ? 'selected' : ''}>${o.label}</option>`;
                }).join('')}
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
          ${items.map((r) => {
            const visInfo = visibilityMeta(r.visibility);
            return `
            <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.7rem;">
              <div>
                <div class="flex-between mb-1">
                  <span class="badge badge-learning">${escapeHtml(r.type)}</span>
                  <div class="flex-center">
                    ${r.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                    <span class="badge ${visInfo.badge}">${escapeHtml(visInfo.label)}</span>
                  </div>
                </div>
                <h4>${escapeHtml(r.title)}</h4>
                <div class="text-muted mb-1" style="font-size:0.78rem;">Subject: <strong>${escapeHtml(r.subject || 'General')}</strong> &bull; ${formatDate(r.updatedAt || r.createdAt)}</div>
                <p class="text-sm" style="white-space:pre-line;">${escapeHtml(r.content)}</p>
                ${r.url ? `<p class="text-sm"><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" class="fw-600">Open Resource Link &rarr;</a></p>` : ''}
                ${(r.tags || []).length ? `<div class="flex-center">${r.tags.map((t) => `<span class="badge badge-neutral">#${escapeHtml(t)}</span>`).join('')}</div>` : ''}
              </div>
              <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
                <select class="form-control res-vis-select" data-id="${escapeHtml(r.id)}" style="width:auto; padding:0.25rem 0.5rem; font-size:0.78rem;">
                  ${VISIBILITY_OPTIONS.map((o) => `<option value="${o.value}" ${normalizeVisibility(r.visibility) === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
                </select>
                <div class="flex-center">
                  <button type="button" class="btn btn-ghost btn-sm gs-detail-btn" data-target-key="${escapeHtml(user.id)}:res:${escapeHtml(r.id)}">Details</button>
                  <button type="button" class="btn btn-outline btn-sm res-edit-btn" data-id="${escapeHtml(r.id)}">Edit</button>
                  <button type="button" class="btn btn-ghost btn-sm res-del-btn" data-id="${escapeHtml(r.id)}" style="color:#B9382C;">Delete</button>
                </div>
              </div>
            </div>
          `;
          }).join('')}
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

    container.querySelectorAll('.res-vis-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.dataset.id;
        const nextVis = sel.value;
        updateWorkspace(user.id, (w) => {
          const r = w.resources.find((x) => x.id === id);
          if (r) {
            r.visibility = nextVis;
            logActivity(w, 'res-vis', 'Sharing', `Updated "${r.title}" visibility to ${visibilityMeta(nextVis).label}.`);
          }
          return w;
        });
        showToast(`Visibility set to ${visibilityMeta(nextVis).label}.`, 'success');
        renderWorkspaceShell('resources', user);
      });
    });

    bindEngagementEvents(container, user, () => renderWorkspaceShell('resources', user));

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
              ${VISIBILITY_OPTIONS.map((o) => {
                const cur = normalizeVisibility(existing ? existing.visibility : (ws.settings.defaultContentVisibility || 'only_me'));
                return `<option value="${o.value}" ${cur === o.value ? 'selected' : ''}>${o.label} — ${o.desc}</option>`;
              }).join('')}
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
    const social = getSocialStore();
    const pendingInvites = (social.collabInvites || []).filter((inv) => inv.targetUserId === user.id && inv.status === 'pending');
    const sharedProjects = [];
    // Include accepted collaborative projects owned by other students
    (social.collabInvites || []).filter((inv) => inv.targetUserId === user.id && inv.status === 'accepted').forEach((inv) => {
      const ownerWs = getWorkspace(inv.ownerId);
      const prj = ownerWs && (ownerWs.projects || []).find((p) => p.id === inv.projectId);
      if (prj) sharedProjects.push({ ...prj, _sharedFromOwnerId: inv.ownerId, _sharedOwnerName: ownerWs.profile.fullName, _myRole: inv.role });
    });

    let projects = ws.projects || [];
    if (uiState.projStatus !== 'all') projects = projects.filter((p) => p.status === uiState.projStatus);
    if (uiState.projCategory !== 'all') projects = projects.filter((p) => p.category === uiState.projCategory);
    if (uiState.projSearch.trim()) {
      const q = uiState.projSearch.trim().toLowerCase();
      projects = projects.filter((p) => `${p.title} ${p.description} ${p.category} ${(p.techStack || []).join(' ')} ${(p.collaborators || []).join(' ')}`.toLowerCase().includes(q));
    }

    container.innerHTML = `
      ${pendingInvites.length ? `
        <div class="card card-lavender mb-3">
          <h3 style="margin-bottom:0.65rem;">Pending Collaboration Invitations (${pendingInvites.length})</h3>
          <div style="display:flex; flex-direction:column; gap:0.6rem;">
            ${pendingInvites.map((inv) => {
              const owner = getUsers().find((u) => u.id === inv.ownerId);
              return `
                <div class="flex-between" style="padding:0.75rem; background:var(--white); border:1px solid var(--border); border-radius:var(--radius-sm);">
                  <div>
                    <strong>${escapeHtml(inv.projectTitle)}</strong>
                    <div class="text-muted text-sm">Invited by ${escapeHtml(owner ? owner.fullName : 'Student')} &bull; Role: ${escapeHtml(inv.role || 'Collaborator')}</div>
                  </div>
                  <div class="flex-center">
                    <button type="button" class="btn btn-primary btn-sm accept-collab-btn" data-inv-id="${escapeHtml(inv.id)}">Accept</button>
                    <button type="button" class="btn btn-outline btn-sm decline-collab-btn" data-inv-id="${escapeHtml(inv.id)}">Decline</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="page-toolbar">
        <div class="toolbar-filters">
          <div class="search-input-wrap">
            ${ICONS.search}
            <input type="search" id="proj-search-input" class="form-control" placeholder="Search projects, tech stack..." value="${escapeHtml(uiState.projSearch)}" />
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
            const visInfo = visibilityMeta(p.visibility);
            return `
              <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.8rem;">
                <div>
                  ${p.coverImage ? `<img src="${escapeHtml(p.coverImage)}" alt="${escapeHtml(p.title)}" style="max-height:140px; width:100%; object-fit:cover; border-radius:10px; margin-bottom:0.7rem;" />` : ''}
                  <div class="flex-between mb-1">
                    <div class="flex-center">
                      <span class="badge badge-creation">${escapeHtml(p.category)}</span>
                      <span class="badge ${p.status === 'Completed' ? 'badge-teal' : p.status === 'In Progress' ? 'badge-violet' : 'badge-neutral'}">${escapeHtml(p.status)}</span>
                    </div>
                    <div class="flex-center">
                      ${p.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}
                      <span class="badge ${visInfo.badge}">${escapeHtml(visInfo.label)}</span>
                    </div>
                  </div>
                  <h3>${escapeHtml(p.title)}</h3>
                  <p class="text-sm">${escapeHtml(p.description)}</p>
                  ${(p.techStack || []).length ? `<div class="flex-center mb-1">${p.techStack.map((t) => `<span class="badge badge-neutral">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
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
                  ${(p.teamMembers || []).length ? `<div class="text-muted text-sm mt-1">Team: ${p.teamMembers.map((m) => `${escapeHtml(m.name)} (${escapeHtml(m.role)})`).join(', ')}</div>` : ((p.collaborators || []).length ? `<div class="text-muted text-sm mt-1">Collaborators: ${p.collaborators.map(escapeHtml).join(', ')}</div>` : '')}
                  ${(p.githubUrl || p.demoUrl) ? `
                    <div class="flex-center mt-1">
                      ${p.githubUrl ? `<a href="${escapeHtml(p.githubUrl)}" target="_blank" rel="noopener noreferrer" class="text-sm fw-600">GitHub &rarr;</a>` : ''}
                      ${p.demoUrl ? `<a href="${escapeHtml(p.demoUrl)}" target="_blank" rel="noopener noreferrer" class="text-sm fw-600">Live Demo &rarr;</a>` : ''}
                    </div>
                  ` : ''}
                  ${(linkedDocs.length || linkedAchs.length) ? `
                    <div class="flex-center mt-1">
                      ${linkedDocs.map((d) => `<span class="badge badge-learning">Doc: ${escapeHtml(d.name)}</span>`).join('')}
                      ${linkedAchs.map((a) => `<span class="badge badge-achievements">Milestone: ${escapeHtml(a.title)}</span>`).join('')}
                    </div>
                  ` : ''}
                </div>
                <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.7rem;">
                  <div class="flex-center">
                    <button type="button" class="btn btn-ghost btn-sm proj-invite-btn" data-id="${escapeHtml(p.id)}">+ Invite</button>
                    <button type="button" class="btn btn-ghost btn-sm proj-contrib-btn" data-id="${escapeHtml(p.id)}">+ Contribution</button>
                    <button type="button" class="btn btn-ghost btn-sm proj-feedback-btn" data-id="${escapeHtml(p.id)}">Feedback</button>
                    <button type="button" class="btn btn-ghost btn-sm proj-share-btn" data-id="${escapeHtml(p.id)}">Share Card</button>
                  </div>
                  <div class="flex-center">
                    <button type="button" class="btn btn-ghost btn-sm gs-detail-btn" data-target-key="${escapeHtml(user.id)}:prj:${escapeHtml(p.id)}">Details</button>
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
          <p class="text-muted">Create a solo or collaborative project and link your Vault documents, tech stack, and achievements.</p>
          <button type="button" id="empty-add-proj-btn" class="btn btn-primary mt-1">+ Start a Project</button>
        </div>
      `}

      ${sharedProjects.length ? `
        <h3 class="mt-3 mb-1">Shared Team Projects (${sharedProjects.length})</h3>
        <div class="cards-grid-2">
          ${sharedProjects.map((sp) => `
            <div class="card">
              <div class="flex-between mb-1">
                <span class="badge badge-creation">Team Role: ${escapeHtml(sp._myRole || 'Collaborator')}</span>
                <span class="badge badge-teal">${escapeHtml(sp.status)}</span>
              </div>
              <h4>${escapeHtml(sp.title)}</h4>
              <div class="text-muted text-sm mb-1">Lead: ${escapeHtml(sp._sharedOwnerName)}</div>
              <p class="text-sm">${escapeHtml(sp.description)}</p>
              <button type="button" class="btn btn-outline btn-sm shared-contrib-btn" data-owner-id="${escapeHtml(sp._sharedFromOwnerId)}" data-prj-id="${escapeHtml(sp.id)}">+ Log My Contribution</button>
            </div>
          `).join('')}
        </div>
      ` : ''}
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

    container.querySelectorAll('.accept-collab-btn').forEach((btn) => btn.addEventListener('click', () => {
      const s = getSocialStore();
      const inv = (s.collabInvites || []).find((x) => x.id === btn.dataset.invId);
      if (!inv) return;
      inv.status = 'accepted';
      saveSocialStore(s);

      updateWorkspace(inv.ownerId, (w) => {
        const prj = (w.projects || []).find((p) => p.id === inv.projectId);
        if (prj) {
          prj.teamMembers = prj.teamMembers || [];
          if (!prj.teamMembers.some((m) => m.userId === user.id)) {
            prj.teamMembers.push({ userId: user.id, name: user.fullName, role: inv.role || 'Collaborator' });
          }
          prj.collaborators = prj.collaborators || [];
          if (!prj.collaborators.includes(user.fullName)) prj.collaborators.push(user.fullName);
        }
        return w;
      });

      pushNotification({
        recipientId: inv.ownerId,
        actorId: user.id,
        type: 'collab_accepted',
        title: 'Collaboration Accepted',
        message: `${user.fullName} accepted your invitation to collaborate on "${inv.projectTitle}".`,
        targetRoute: 'projects',
        targetKey: `${inv.ownerId}:prj:${inv.projectId}`,
        targetOwnerId: inv.ownerId,
        prefKey: 'notifyCollab'
      });

      showToast(`Joined project "${inv.projectTitle}"!`, 'success');
      renderWorkspaceShell('projects', user);
    }));

    container.querySelectorAll('.decline-collab-btn').forEach((btn) => btn.addEventListener('click', () => {
      const s = getSocialStore();
      const inv = (s.collabInvites || []).find((x) => x.id === btn.dataset.invId);
      if (inv) inv.status = 'declined';
      saveSocialStore(s);
      showToast('Invitation declined.');
      renderWorkspaceShell('projects', user);
    }));

    container.querySelectorAll('.proj-invite-btn').forEach((btn) => btn.addEventListener('click', () => {
      const prj = (ws.projects || []).find((p) => p.id === btn.dataset.id);
      if (!prj) return;
      const peers = getUsers().filter((u) => u.id !== user.id && u.accountType !== 'recruiter' && !isUserBlocked(user.id, u.id));
      Modal.open({
        title: `Invite Collaborator to "${prj.title}"`,
        bodyHtml: `
          <form id="invite-collab-form">
            <div class="form-group">
              <label class="form-label" for="collab-peer">Select Student *</label>
              <select id="collab-peer" class="form-control" required>
                ${peers.length ? peers.map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.fullName)} (@${escapeHtml(u.username || 'student')})</option>`).join('') : '<option value="">No other student accounts available</option>'}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="collab-role">Project Role *</label>
              <input id="collab-role" class="form-control" required value="Co-Creator & Developer" placeholder="e.g., Frontend Lead, Research Analyst" />
            </div>
            <button type="submit" class="btn btn-primary btn-full" ${peers.length ? '' : 'disabled'}>Send Collaboration Invitation</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('invite-collab-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const targetId = document.getElementById('collab-peer').value;
            const role = document.getElementById('collab-role').value.trim();
            if (!targetId || !role) return;
            const s = getSocialStore();
            s.collabInvites.unshift({
              id: uid('cinv'),
              projectId: prj.id,
              projectTitle: prj.title,
              ownerId: user.id,
              targetUserId: targetId,
              role,
              status: 'pending',
              createdAt: new Date().toISOString()
            });
            saveSocialStore(s);

            pushNotification({
              recipientId: targetId,
              actorId: user.id,
              type: 'collab_invite',
              title: 'Collaboration Invitation',
              message: `${user.fullName} invited you to join project "${prj.title}" as ${role}.`,
              targetRoute: 'projects',
              targetOwnerId: user.id,
              prefKey: 'notifyCollab'
            });
            Modal.close();
            showToast('Collaboration invitation sent!', 'success');
          });
        }
      });
    }));

    const openContributionModal = (ownerId, prjId) => {
      Modal.open({
        title: 'Log Individual Contribution',
        bodyHtml: `
          <form id="contrib-form">
            <div class="form-group">
              <label class="form-label" for="contrib-summary">What did you contribute? *</label>
              <textarea id="contrib-summary" class="form-control" required placeholder="e.g., Implemented responsive dashboard cards and IndexedDB file caching."></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-full">Add Contribution</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('contrib-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const summary = document.getElementById('contrib-summary').value.trim();
            if (!summary) return;
            updateWorkspace(ownerId, (w) => {
              const p = (w.projects || []).find((x) => x.id === prjId);
              if (p) {
                p.contributions = p.contributions || [];
                p.contributions.push({ id: uid('ctb'), userId: user.id, memberName: user.fullName, summary, createdAt: new Date().toISOString() });
              }
              return w;
            });
            if (ownerId !== user.id) {
              pushNotification({
                recipientId: ownerId,
                actorId: user.id,
                type: 'collab_update',
                title: 'Project Contribution Added',
                message: `${user.fullName} logged a new contribution on your team project.`,
                targetRoute: 'projects',
                targetKey: `${ownerId}:prj:${prjId}`,
                targetOwnerId: ownerId,
                prefKey: 'notifyCollab'
              });
            }
            Modal.close();
            showToast('Contribution recorded!', 'success');
            renderWorkspaceShell('projects', user);
          });
        }
      });
    };

    container.querySelectorAll('.proj-contrib-btn').forEach((btn) => btn.addEventListener('click', () => openContributionModal(user.id, btn.dataset.id)));
    container.querySelectorAll('.shared-contrib-btn').forEach((btn) => btn.addEventListener('click', () => openContributionModal(btn.dataset.ownerId, btn.dataset.prjId)));

    container.querySelectorAll('.proj-feedback-btn').forEach((btn) => btn.addEventListener('click', () => {
      const prj = (ws.projects || []).find((p) => p.id === btn.dataset.id);
      if (!prj) return;
      openRequestFeedbackModal(user, 'project', prj.id, prj.title);
    }));

    container.querySelectorAll('.proj-share-btn').forEach((btn) => btn.addEventListener('click', () => {
      uiState.shareStudioPreset = `${user.id}:prj:${btn.dataset.id}`;
      navigate('share-studio');
    }));

    bindEngagementEvents(container, user, () => renderWorkspaceShell('projects', user));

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
      subtitle: 'Link tech stack, GitHub/Demo URLs, documentation, team members & visibility.',
      large: true,
      bodyHtml: `
        <form id="proj-modal-form">
          <div class="form-group">
            <label class="form-label" for="proj-title">Project Title *</label>
            <input id="proj-title" type="text" class="form-control" required value="${escapeHtml(existing ? existing.title : '')}" placeholder="e.g., Smart Energy Management System" />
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
            <textarea id="proj-desc" class="form-control" required placeholder="Describe goals, architecture, and outcomes...">${escapeHtml(existing ? existing.description : '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="proj-tech">Technology Stack (comma-separated)</label>
              <input id="proj-tech" type="text" class="form-control" value="${escapeHtml(existing ? (existing.techStack || []).join(', ') : '')}" placeholder="e.g., JavaScript, Python, SQL" />
            </div>
            <div class="form-group">
              <label class="form-label" for="proj-cover">Cover Image URL (optional)</label>
              <input id="proj-cover" type="url" class="form-control" value="${escapeHtml(existing ? (existing.coverImage || '') : '')}" placeholder="https://..." />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="proj-github">GitHub Repository Link (optional)</label>
              <input id="proj-github" type="url" class="form-control" value="${escapeHtml(existing ? (existing.githubUrl || '') : '')}" placeholder="https://github.com/..." />
            </div>
            <div class="form-group">
              <label class="form-label" for="proj-demo">Live Demo Link (optional)</label>
              <input id="proj-demo" type="url" class="form-control" value="${escapeHtml(existing ? (existing.demoUrl || '') : '')}" placeholder="https://..." />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="proj-docs-notes">Project Documentation / Summary Notes</label>
            <textarea id="proj-docs-notes" class="form-control" placeholder="Architecture notes, setup steps, or key findings...">${escapeHtml(existing ? (existing.documentation || '') : '')}</textarea>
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
                ${VISIBILITY_OPTIONS.map((o) => {
                  const cur = normalizeVisibility(existing ? existing.visibility : (ws.settings.defaultContentVisibility || 'only_me'));
                  return `<option value="${o.value}" ${cur === o.value ? 'selected' : ''}>${o.label}</option>`;
                }).join('')}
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
            techStack: document.getElementById('proj-tech').value.split(',').map((t) => t.trim()).filter(Boolean),
            coverImage: document.getElementById('proj-cover').value.trim(),
            githubUrl: document.getElementById('proj-github').value.trim(),
            demoUrl: document.getElementById('proj-demo').value.trim(),
            documentation: document.getElementById('proj-docs-notes').value.trim(),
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
                teamMembers: [{ userId: user.id, name: user.fullName, role: 'Project Lead' }],
                contributions: [],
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
     8. Growth Journey, Reports & Personal Comparison View
     ------------------------------------------------------------------------ */
  function renderGrowthJourneyView(container, user, ws, metrics) {
    const semesters = ws.semesters || [];
    const milestones = ws.milestones || [];
    const jTab = uiState.journeyTab || 'timeline';

    const matchesSemester = (dateStr, itemSemId, sem) => {
      if (itemSemId) return itemSemId === sem.id;
      if (!dateStr || !sem.startDate || !sem.endDate) return false;
      const d = dateStr.slice(0, 10);
      return d >= sem.startDate && d <= sem.endDate;
    };

    const getSemesterSnapshot = (sem) => {
      const achs = (ws.achievements || []).filter((a) => matchesSemester(a.date, a.semesterId, sem));
      const projs = (ws.projects || []).filter((p) => matchesSemester(p.completionDate || p.startDate, p.semesterId, sem));
      const res = (ws.resources || []).filter((r) => matchesSemester(r.createdAt, null, sem));
      const docs = (ws.documents || []).filter((d) => matchesSemester(d.uploadedAt, null, sem));
      const mls = milestones.filter((m) => matchesSemester(m.date, m.semesterId, sem));
      const shared = achs.filter((a) => isSharedVisibility(a.visibility)).length + projs.filter((p) => isSharedVisibility(p.visibility)).length + res.filter((r) => isSharedVisibility(r.visibility)).length;
      return { achs, projs, res, docs, mls, shared, completedProjs: projs.filter((p) => p.status === 'Completed').length };
    };

    const semAId = uiState.compareSemA || (semesters[0] ? semesters[0].id : '');
    const semBId = uiState.compareSemB || (semesters[1] ? semesters[1].id : (semesters[0] ? semesters[0].id : ''));
    const semA = semesters.find((s) => s.id === semAId) || semesters[0];
    const semB = semesters.find((s) => s.id === semBId) || semesters[semesters.length - 1];

    container.innerHTML = `
      <div class="card card-lavender mb-3">
        <div class="flex-between">
          <div>
            <span class="badge badge-violet mb-1">Signature Growth Journey</span>
            <h2 style="margin-bottom:0.25rem;">Level ${metrics.currentLevel.level} &mdash; ${metrics.currentLevel.name}</h2>
            <p class="text-sm" style="margin:0;">Strictly calculated from ${metrics.counts.docs} documents, ${metrics.counts.resources} resources, ${metrics.counts.achievements} achievements, ${metrics.counts.projects} projects, and ${metrics.counts.publicItems} shared items (${metrics.totalPoints} pts total).</p>
          </div>
          <div class="flex-center">
            <button type="button" id="add-milestone-btn" class="btn btn-outline btn-sm">+ Add Milestone</button>
            <button type="button" id="add-semester-btn" class="btn btn-primary btn-sm">+ Configure Semester</button>
          </div>
        </div>
        <div class="mt-2">
          <div class="progress-track"><div class="progress-fill" style="width:${metrics.levelProgress}%;"></div></div>
        </div>
      </div>

      <div class="page-toolbar">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${jTab === 'timeline' ? 'active' : ''}" data-jtab="timeline">Semester Timeline</button>
          <button type="button" class="pill-tab ${jTab === 'reports' ? 'active' : ''}" data-jtab="reports">Growth Reports</button>
          <button type="button" class="pill-tab ${jTab === 'compare' ? 'active' : ''}" data-jtab="compare">Personal Comparison</button>
          <button type="button" class="pill-tab ${jTab === 'badges' ? 'active' : ''}" data-jtab="badges">Badges (${metrics.unlockedBadgesCount}/${metrics.badges.length})</button>
        </div>
      </div>

      ${jTab === 'timeline' ? `
        <div class="timeline">
          ${semesters.map((sem) => {
            const snap = getSemesterSnapshot(sem);
            return `
              <div class="timeline-item card">
                <span class="timeline-dot"></span>
                <div class="flex-between mb-1">
                  <div>
                    <h3 style="margin:0;">${escapeHtml(sem.name)}</h3>
                    <span class="text-muted" style="font-size:0.82rem;">${escapeHtml(sem.period || `${sem.startDate} to ${sem.endDate}`)}</span>
                  </div>
                  <div class="flex-center">
                    <span class="badge badge-achievements">${snap.achs.length} Achievements</span>
                    <span class="badge badge-creation">${snap.projs.length} Projects</span>
                    <span class="badge badge-learning">${snap.res.length + snap.docs.length} Learning Items</span>
                    <span class="badge badge-sharing">${snap.shared} Shared</span>
                    <button type="button" class="btn btn-outline btn-sm sem-edit-btn" data-id="${escapeHtml(sem.id)}">Edit</button>
                  </div>
                </div>

                ${(snap.achs.length || snap.projs.length || snap.res.length || snap.mls.length) ? `
                  <div class="cards-grid-2 mt-2">
                    ${snap.achs.map((a) => `
                      <div style="padding:0.7rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                        <span class="badge badge-achievements">Achievement</span>
                        <div class="fw-600 mt-1">${escapeHtml(a.title)}</div>
                        <div class="text-muted" style="font-size:0.78rem;">${formatDate(a.date)}</div>
                      </div>
                    `).join('')}
                    ${snap.projs.map((p) => `
                      <div style="padding:0.7rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                        <span class="badge badge-creation">Project &bull; ${escapeHtml(p.status)}</span>
                        <div class="fw-600 mt-1">${escapeHtml(p.title)}</div>
                        <div class="text-muted" style="font-size:0.78rem;">${formatDate(p.completionDate || p.startDate)}</div>
                      </div>
                    `).join('')}
                    ${snap.res.map((r) => `
                      <div style="padding:0.7rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                        <span class="badge badge-learning">${escapeHtml(r.type)}</span>
                        <div class="fw-600 mt-1">${escapeHtml(r.title)}</div>
                        <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(r.subject)}</div>
                      </div>
                    `).join('')}
                    ${snap.mls.map((m) => `
                      <div style="padding:0.7rem; border:1px solid var(--border); border-radius:var(--radius-sm);">
                        <div class="flex-between">
                          <span class="badge badge-violet">Milestone &bull; ${escapeHtml(m.dimension)}</span>
                          <button type="button" class="btn btn-ghost btn-sm gs-detail-btn" data-target-key="${escapeHtml(user.id)}:mls:${escapeHtml(m.id)}">Discuss</button>
                        </div>
                        <div class="fw-600 mt-1">${escapeHtml(m.title)}</div>
                        <div class="text-muted" style="font-size:0.78rem;">${formatDate(m.date)}</div>
                      </div>
                    `).join('')}
                  </div>
                ` : `<p class="text-muted text-sm" style="margin:0.4rem 0 0;">No records mapped to this semester period yet.</p>`}
              </div>
            `;
          }).join('')}
        </div>
      ` : jTab === 'reports' ? `
        <div class="flex-between mb-2">
          <p class="text-muted text-sm" style="margin:0;">Semester-wise analytical report computed strictly from your actual saved records.</p>
          <button type="button" id="print-report-btn" class="btn btn-outline btn-sm">Print Growth Report</button>
        </div>
        <div class="cards-grid-2">
          ${semesters.map((sem) => {
            const snap = getSemesterSnapshot(sem);
            return `
              <div class="card">
                <div class="flex-between mb-1">
                  <h3 style="margin:0;">${escapeHtml(sem.name)}</h3>
                  <span class="text-muted text-sm">${escapeHtml(sem.period)}</span>
                </div>
                <div class="divider" style="margin:0.75rem 0;"></div>
                <div class="flex-between text-sm mb-1"><span>Learning (Documents + Notes)</span><strong>${snap.docs.length + snap.res.length}</strong></div>
                <div class="flex-between text-sm mb-1"><span>Achievements Recorded</span><strong>${snap.achs.length}</strong></div>
                <div class="flex-between text-sm mb-1"><span>Projects (Completed / Total)</span><strong>${snap.completedProjs} / ${snap.projs.length}</strong></div>
                <div class="flex-between text-sm mb-1"><span>Growth Milestones</span><strong>${snap.mls.length}</strong></div>
                <div class="flex-between text-sm mb-1"><span>Published / Shared Records</span><strong>${snap.shared}</strong></div>
                <div class="flex-between text-sm"><span>Skill Evidence Links (Total)</span><strong>${(ws.skillEvidence || []).length}</strong></div>
              </div>
            `;
          }).join('')}
        </div>
      ` : jTab === 'compare' ? `
        <div class="card mb-2">
          <h3 class="mb-1">Personal Semester Growth Comparison</h3>
          <p class="text-muted text-sm">Compare your own growth across academic periods—focused strictly on personal improvement, never student competition.</p>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="cmp-sem-a">Semester A</label>
              <select id="cmp-sem-a" class="form-control">
                ${semesters.map((s) => `<option value="${escapeHtml(s.id)}" ${semA && semA.id === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="cmp-sem-b">Semester B</label>
              <select id="cmp-sem-b" class="form-control">
                ${semesters.map((s) => `<option value="${escapeHtml(s.id)}" ${semB && semB.id === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          ${semA && semB ? (() => {
            const a = getSemesterSnapshot(semA);
            const b = getSemesterSnapshot(semB);
            const rows = [
              ['Learning Items', a.docs.length + a.res.length, b.docs.length + b.res.length],
              ['Achievements', a.achs.length, b.achs.length],
              ['Total Projects', a.projs.length, b.projs.length],
              ['Completed Projects', a.completedProjs, b.completedProjs],
              ['Shared Items', a.shared, b.shared]
            ];
            return `
              <div class="doc-table-wrap">
                <table class="doc-table">
                  <thead><tr><th>Metric</th><th>${escapeHtml(semA.name)}</th><th>${escapeHtml(semB.name)}</th><th>Change (B - A)</th></tr></thead>
                  <tbody>
                    ${rows.map(([lbl, va, vb]) => {
                      const diff = vb - va;
                      return `<tr><td><strong>${lbl}</strong></td><td>${va}</td><td>${vb}</td><td><span class="badge ${diff > 0 ? 'badge-creation' : diff < 0 ? 'badge-neutral' : 'badge-learning'}">${diff > 0 ? `+${diff}` : diff}</span></td></tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `;
          })() : '<p class="text-muted">Configure at least one semester to compare progress.</p>'}
        </div>
      ` : `
        <div class="card">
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
      `}
    `;

    container.querySelectorAll('[data-jtab]').forEach((btn) => btn.addEventListener('click', () => {
      uiState.journeyTab = btn.dataset.jtab;
      renderGrowthJourneyView(container, user, getWorkspace(user.id), metrics);
    }));
    document.getElementById('add-semester-btn').addEventListener('click', () => openSemesterModal(user));
    document.getElementById('add-milestone-btn').addEventListener('click', () => openMilestoneModal(user));
    container.querySelectorAll('.sem-edit-btn').forEach((btn) => btn.addEventListener('click', () => openSemesterModal(user, btn.dataset.id)));
    const printReport = document.getElementById('print-report-btn');
    if (printReport) printReport.addEventListener('click', () => window.print());
    const cmpA = document.getElementById('cmp-sem-a');
    const cmpB = document.getElementById('cmp-sem-b');
    if (cmpA) cmpA.addEventListener('change', () => { uiState.compareSemA = cmpA.value; renderGrowthJourneyView(container, user, getWorkspace(user.id), metrics); });
    if (cmpB) cmpB.addEventListener('change', () => { uiState.compareSemB = cmpB.value; renderGrowthJourneyView(container, user, getWorkspace(user.id), metrics); });
    bindEngagementEvents(container, user, () => renderWorkspaceShell('growth-journey', user));
  }

  function openMilestoneModal(user) {
    const ws = getWorkspace(user.id);
    Modal.open({
      title: 'Add Growth Milestone',
      subtitle: 'Record a personal reflection or academic milestone along your Growth Journey.',
      bodyHtml: `
        <form id="mls-form">
          <div class="form-group"><label class="form-label" for="mls-title">Milestone Title *</label><input id="mls-title" class="form-control" required placeholder="e.g., Completed First Full-Stack Capstone" /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="mls-dim">Dimension</label><select id="mls-dim" class="form-control"><option value="Learning">Learning</option><option value="Achievements">Achievements</option><option value="Creation">Creation</option><option value="Sharing">Sharing</option></select></div>
            <div class="form-group"><label class="form-label" for="mls-date">Date *</label><input id="mls-date" type="date" class="form-control" required value="${new Date().toISOString().slice(0, 10)}" /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="mls-sem">Semester</label><select id="mls-sem" class="form-control">${(ws.semesters || []).map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="mls-vis">Visibility</label><select id="mls-vis" class="form-control">${VISIBILITY_OPTIONS.map((o) => `<option value="${o.value}">${o.label}</option>`).join('')}</select></div>
          </div>
          <div class="form-group"><label class="form-label" for="mls-desc">Reflection / Notes</label><textarea id="mls-desc" class="form-control" placeholder="What made this milestone meaningful?"></textarea></div>
          <button type="submit" class="btn btn-primary btn-full">Save Milestone</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('mls-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = document.getElementById('mls-title').value.trim();
          if (!title) return;
          updateWorkspace(user.id, (w) => {
            w.milestones = w.milestones || [];
            w.milestones.unshift({
              id: uid('mls'),
              title,
              dimension: document.getElementById('mls-dim').value,
              date: document.getElementById('mls-date').value,
              semesterId: document.getElementById('mls-sem').value,
              visibility: document.getElementById('mls-vis').value,
              description: document.getElementById('mls-desc').value.trim(),
              createdAt: new Date().toISOString()
            });
            logActivity(w, 'milestone', document.getElementById('mls-dim').value, `Added growth milestone "${title}".`);
            return w;
          });
          Modal.close();
          showToast('Growth milestone saved!', 'success');
          renderWorkspaceShell('growth-journey', user);
        });
      }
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
     9. Portfolio, Insights & Editable Resume Builder (Updates 18, 19)
     ------------------------------------------------------------------------ */
  function buildResumeDefaultsFromWorkspace(user, ws) {
    const p = ws.profile;
    const selectedProjs = (ws.projects || []).filter((pr) => pr.inPortfolio);
    const projsForResume = selectedProjs.length ? selectedProjs : (ws.projects || []).slice(0, 4);
    const selectedAchs = (ws.achievements || []).filter((a) => a.inPortfolio);
    const achsForResume = selectedAchs.length ? selectedAchs : (ws.achievements || []).slice(0, 4);
    const skills = Array.from(new Set([...(p.skills || []), ...(ws.skillEvidence || []).map((se) => se.skill)]));
    const courses = Array.from(new Set((ws.resources || []).map((r) => r.subject).filter(Boolean)));

    return {
      fullName: p.fullName || '',
      email: user.email || '',
      location: p.location || '',
      headline: p.headline || p.major || '',
      summary: p.bio || '',
      education: `${p.major || 'Undergraduate Studies'}${p.institution ? ` — ${p.institution}` : ''}${p.graduationYear ? ` (Expected ${p.graduationYear})` : ''}`,
      skillsText: skills.join(', '),
      coursesText: courses.join(', '),
      projectsText: projsForResume.map((pr) => `${pr.title} (${pr.status}${pr.techStack && pr.techStack.length ? ` • ${pr.techStack.join(', ')}` : ''}): ${pr.description}`).join('\n'),
      achievementsText: achsForResume.map((a) => `${a.title} — ${a.organisation || a.category} (${formatDate(a.date)})`).join('\n')
    };
  }

  function renderPortfolioView(container, user, ws) {
    const achievements = ws.achievements || [];
    const projects = ws.projects || [];
    const selectedAchs = achievements.filter((a) => a.inPortfolio);
    const selectedProjs = projects.filter((p) => p.inPortfolio);
    const pTab = uiState.portfolioTab || 'portfolio';
    const portVis = normalizeVisibility(ws.profile.portfolioVisibility || ws.profile.visibility, 'everyone');

    const social = getSocialStore();
    const ins = (social.insights && social.insights[user.id]) || { profileViews: 0, projectViews: 0, resourceViews: 0 };
    const totalLikes = [...projects, ...achievements, ...(ws.resources || [])].reduce((sum, item) => {
      const k = item.subject ? `${user.id}:res:${item.id}` : (item.status ? `${user.id}:prj:${item.id}` : `${user.id}:ach:${item.id}`);
      return sum + ((social.reactions && social.reactions[k]) ? social.reactions[k].length : 0);
    }, 0);
    const totalComments = (social.comments || []).filter((c) => c.ownerId === user.id && !c.deleted).length;

    const resume = ws.resumeDraft || buildResumeDefaultsFromWorkspace(user, ws);

    container.innerHTML = `
      <div class="page-toolbar no-print">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${pTab === 'portfolio' ? 'active' : ''}" data-ptab="portfolio">Curated Portfolio</button>
          <button type="button" class="pill-tab ${pTab === 'insights' ? 'active' : ''}" data-ptab="insights">Portfolio Insights</button>
          <button type="button" class="pill-tab ${pTab === 'resume' ? 'active' : ''}" data-ptab="resume">Resume Builder</button>
        </div>
        <div class="flex-center">
          <select id="portfolio-vis-select" class="form-control" style="width:auto;" title="Portfolio section visibility">
            ${VISIBILITY_OPTIONS.map((o) => `<option value="${o.value}" ${portVis === o.value ? 'selected' : ''}>Portfolio: ${o.label}</option>`).join('')}
          </select>
          <button type="button" id="curate-portfolio-btn" class="btn btn-primary btn-sm">Curate Items</button>
          <button type="button" id="print-portfolio-btn" class="btn btn-outline btn-sm">Print / PDF</button>
        </div>
      </div>

      ${pTab === 'portfolio' ? `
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
            <div class="flex-center">
              <span class="badge ${visibilityMeta(portVis).badge}">Portfolio: ${escapeHtml(visibilityMeta(portVis).label)}</span>
              <a href="#public-profile/${escapeHtml(user.id)}" class="btn btn-outline btn-sm no-print">Public View</a>
            </div>
          </div>
          ${ws.profile.bio ? `<p class="mt-2" style="margin-bottom:0;">${escapeHtml(ws.profile.bio)}</p>` : ''}
        </div>

        ${(!selectedProjs.length && !selectedAchs.length) ? `
          <div class="empty-state">
            <div class="empty-state-icon">${ICONS.portfolio}</div>
            <h3>Your portfolio is waiting to be curated</h3>
            <p class="text-muted">Click "Curate Items" above to select your best projects, certifications, and milestones.</p>
          </div>
        ` : `
          ${selectedProjs.length ? `
            <h3 class="mb-1">Selected Projects (${selectedProjs.length})</h3>
            <div class="cards-grid-2 mb-3">
              ${selectedProjs.map((p) => {
                const v = visibilityMeta(p.visibility);
                return `
                  <div class="card">
                    <div class="flex-between mb-1">
                      <span class="badge badge-creation">${escapeHtml(p.category)}</span>
                      <div class="flex-center">
                        <span class="badge badge-neutral">${escapeHtml(p.status)}</span>
                        <span class="badge ${v.badge}">${escapeHtml(v.label)}</span>
                      </div>
                    </div>
                    <h4>${escapeHtml(p.title)}</h4>
                    <p class="text-sm">${escapeHtml(p.description)}</p>
                    ${(p.techStack || []).length ? `<div class="flex-center mb-1">${p.techStack.map((t) => `<span class="badge badge-neutral">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
                    <div class="text-muted" style="font-size:0.78rem;">${formatDate(p.startDate)} ${p.completionDate ? `→ ${formatDate(p.completionDate)}` : ''}</div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}

          ${selectedAchs.length ? `
            <h3 class="mb-1">Selected Achievements &amp; Certifications (${selectedAchs.length})</h3>
            <div class="cards-grid-2">
              ${selectedAchs.map((a) => {
                const v = visibilityMeta(a.visibility);
                return `
                  <div class="card">
                    <div class="flex-between mb-1">
                      <span class="badge badge-achievements">${escapeHtml(a.category)}</span>
                      <span class="badge ${v.badge}">${escapeHtml(v.label)}</span>
                    </div>
                    <h4>${escapeHtml(a.title)}</h4>
                    <p class="text-sm">${escapeHtml(a.description)}</p>
                    <div class="text-muted" style="font-size:0.78rem;">${escapeHtml(a.organisation || '')} &bull; ${formatDate(a.date)}</div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        `}
      ` : pTab === 'insights' ? `
        <div class="stats-grid">
          <div class="card stat-card"><div class="stat-card-top"><span>Profile Views</span></div><div class="stat-card-value">${ins.profileViews || 0}</div><div class="stat-card-sub">From permitted viewers</div></div>
          <div class="card stat-card"><div class="stat-card-top"><span>Project Engagement Views</span></div><div class="stat-card-value">${ins.projectViews || 0}</div><div class="stat-card-sub">Detail modal opens</div></div>
          <div class="card stat-card"><div class="stat-card-top"><span>Resource Views</span></div><div class="stat-card-value">${ins.resourceViews || 0}</div><div class="stat-card-sub">Published notes opened</div></div>
          <div class="card stat-card"><div class="stat-card-top"><span>Likes &amp; Comments</span></div><div class="stat-card-value">${totalLikes} / ${totalComments}</div><div class="stat-card-sub">Likes / Comments received</div></div>
        </div>
        <div class="card">
          <h3>Privacy-Respecting Portfolio Insights</h3>
          <p class="text-muted text-sm" style="margin:0;">Insights aggregate real interaction counts within this browser session without exposing private visitor identities. Only items with permitted visibility can receive engagement.</p>
        </div>
      ` : `
        <div class="cards-grid-2" style="align-items:start;">
          <div class="card no-print">
            <div class="flex-between mb-2">
              <h3 style="margin:0;">Edit Resume Content</h3>
              <button type="button" id="reset-resume-from-records" class="btn btn-outline btn-sm">Sync from GrowthSpace Records</button>
            </div>
            <p class="text-muted text-sm">Generated from your saved Profile, Skill Evidence Map, Courses, Projects, and Achievements. Edit freely before downloading.</p>
            <form id="resume-editor-form">
              <div class="form-row">
                <div class="form-group"><label class="form-label" for="resm-name">Full Name</label><input id="resm-name" class="form-control" value="${escapeHtml(resume.fullName)}" /></div>
                <div class="form-group"><label class="form-label" for="resm-email">Email</label><input id="resm-email" class="form-control" value="${escapeHtml(resume.email)}" /></div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label" for="resm-headline">Headline</label><input id="resm-headline" class="form-control" value="${escapeHtml(resume.headline)}" /></div>
                <div class="form-group"><label class="form-label" for="resm-loc">Location</label><input id="resm-loc" class="form-control" value="${escapeHtml(resume.location)}" /></div>
              </div>
              <div class="form-group"><label class="form-label" for="resm-edu">Education</label><input id="resm-edu" class="form-control" value="${escapeHtml(resume.education)}" /></div>
              <div class="form-group"><label class="form-label" for="resm-summary">Summary</label><textarea id="resm-summary" class="form-control">${escapeHtml(resume.summary)}</textarea></div>
              <div class="form-group"><label class="form-label" for="resm-skills">Skills</label><input id="resm-skills" class="form-control" value="${escapeHtml(resume.skillsText)}" /></div>
              <div class="form-group"><label class="form-label" for="resm-courses">Courses &amp; Subjects</label><input id="resm-courses" class="form-control" value="${escapeHtml(resume.coursesText)}" /></div>
              <div class="form-group"><label class="form-label" for="resm-projects">Projects (one per line)</label><textarea id="resm-projects" class="form-control" style="min-height:110px;">${escapeHtml(resume.projectsText)}</textarea></div>
              <div class="form-group"><label class="form-label" for="resm-achs">Achievements (one per line)</label><textarea id="resm-achs" class="form-control">${escapeHtml(resume.achievementsText)}</textarea></div>
              <div class="flex-center">
                <button type="submit" class="btn btn-primary btn-sm">Save Resume Draft</button>
                <button type="button" id="download-resume-html-btn" class="btn btn-outline btn-sm">Download HTML Resume</button>
              </div>
            </form>
          </div>

          <div class="resume-sheet" id="resume-preview-sheet">
            <h1 style="margin-bottom:0.2rem; font-size:1.65rem;">${escapeHtml(resume.fullName || 'Student Name')}</h1>
            <div style="font-size:0.9rem; color:#5B5773;">${escapeHtml([resume.headline, resume.location, resume.email].filter(Boolean).join(' • '))}</div>
            ${resume.summary ? `<div class="resume-section"><h3>Profile Summary</h3><p style="margin:0;">${escapeHtml(resume.summary)}</p></div>` : ''}
            ${resume.education ? `<div class="resume-section"><h3>Education</h3><p style="margin:0;">${escapeHtml(resume.education)}</p></div>` : ''}
            ${resume.skillsText ? `<div class="resume-section"><h3>Skills</h3><p style="margin:0;">${escapeHtml(resume.skillsText)}</p></div>` : ''}
            ${resume.coursesText ? `<div class="resume-section"><h3>Relevant Coursework</h3><p style="margin:0;">${escapeHtml(resume.coursesText)}</p></div>` : ''}
            ${resume.projectsText ? `<div class="resume-section"><h3>Projects</h3><ul>${resume.projectsText.split('\n').filter(Boolean).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul></div>` : ''}
            ${resume.achievementsText ? `<div class="resume-section"><h3>Achievements &amp; Certifications</h3><ul>${resume.achievementsText.split('\n').filter(Boolean).map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul></div>` : ''}
          </div>
        </div>
      `}
    `;

    container.querySelectorAll('[data-ptab]').forEach((btn) => btn.addEventListener('click', () => {
      uiState.portfolioTab = btn.dataset.ptab;
      renderPortfolioView(container, user, getWorkspace(user.id));
    }));

    document.getElementById('portfolio-vis-select').addEventListener('change', (e) => {
      updateWorkspace(user.id, (w) => {
        w.profile.portfolioVisibility = e.target.value;
        logActivity(w, 'portfolio-vis', 'Sharing', `Updated Portfolio visibility to ${visibilityMeta(e.target.value).label}.`);
        return w;
      });
      showToast(`Portfolio visibility set to ${visibilityMeta(e.target.value).label}.`, 'success');
      renderWorkspaceShell('portfolio', user);
    });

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
                  <span class="badge ${visibilityMeta(p.visibility).badge}">${escapeHtml(visibilityMeta(p.visibility).label)}</span>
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
                  <span class="badge ${visibilityMeta(a.visibility).badge}">${escapeHtml(visibilityMeta(a.visibility).label)}</span>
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

    if (pTab === 'resume') {
      const readResumeInputs = () => ({
        fullName: document.getElementById('resm-name').value.trim(),
        email: document.getElementById('resm-email').value.trim(),
        headline: document.getElementById('resm-headline').value.trim(),
        location: document.getElementById('resm-loc').value.trim(),
        education: document.getElementById('resm-edu').value.trim(),
        summary: document.getElementById('resm-summary').value.trim(),
        skillsText: document.getElementById('resm-skills').value.trim(),
        coursesText: document.getElementById('resm-courses').value.trim(),
        projectsText: document.getElementById('resm-projects').value.trim(),
        achievementsText: document.getElementById('resm-achs').value.trim()
      });

      document.getElementById('resume-editor-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const draft = readResumeInputs();
        updateWorkspace(user.id, (w) => { w.resumeDraft = draft; return w; });
        showToast('Resume draft saved!', 'success');
        renderPortfolioView(container, user, getWorkspace(user.id));
      });

      document.getElementById('reset-resume-from-records').addEventListener('click', () => {
        const fresh = buildResumeDefaultsFromWorkspace(user, getWorkspace(user.id));
        updateWorkspace(user.id, (w) => { w.resumeDraft = fresh; return w; });
        showToast('Resume refreshed from your current GrowthSpace records.', 'success');
        renderPortfolioView(container, user, getWorkspace(user.id));
      });

      document.getElementById('download-resume-html-btn').addEventListener('click', () => {
        const sheet = document.getElementById('resume-preview-sheet');
        if (!sheet) return;
        const htmlDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(resume.fullName)} — Resume</title><style>body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;color:#211C3A;line-height:1.55;}h1{margin-bottom:4px;}h3{border-bottom:1px solid #ddd;padding-bottom:4px;margin-top:20px;}</style></head><body>${sheet.innerHTML}</body></html>`;
        const blob = new Blob([htmlDoc], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(resume.fullName || 'GrowthSpace').replace(/\s+/g, '_')}_Resume.html`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    }
  }

  /* ------------------------------------------------------------------------
     10. Profile, Skill Evidence Map, Privacy Preview & My Story (Updates 8, 23)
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
    const skillEvidence = ws.skillEvidence || [];
    const previewAs = uiState.privacyPreviewAs || 'everyone';

    const previewProfileVisible = canViewerAccess(user.id, p.visibility, null, previewAs);
    const previewAchs = (ws.achievements || []).filter((a) => canViewerAccess(user.id, a.visibility, null, previewAs));
    const previewProjs = (ws.projects || []).filter((pr) => canViewerAccess(user.id, pr.visibility, null, previewAs));
    const previewRes = (ws.resources || []).filter((r) => canViewerAccess(user.id, r.visibility, null, previewAs));

    container.innerHTML = `
      <div class="card mb-3">
        <div class="flex-between" style="align-items:flex-start;">
          <div class="flex-center" style="gap:1.25rem; align-items:flex-start;">
            <div class="avatar avatar-xl">${p.avatarDataUrl ? `<img src="${escapeHtml(p.avatarDataUrl)}" alt="${escapeHtml(p.fullName)}" />` : escapeHtml(getInitials(p.fullName))}</div>
            <div>
              <h2 style="margin-bottom:0.2rem;">${escapeHtml(p.fullName)} <span class="text-muted text-sm">@${escapeHtml(user.username || p.username || 'student')}</span></h2>
              <div class="fw-600 mb-1" style="color:var(--violet);">${escapeHtml(p.headline || p.major || 'Student')}</div>
              <div class="text-muted text-sm mb-1">${escapeHtml([p.institution ? `${p.institution}${p.collegeVerified ? ' (Verified)' : ' (Self-reported)'}` : '', p.academicYear, p.graduationYear ? `Class of ${p.graduationYear}` : '', p.location].filter(Boolean).join(' • '))}</div>
              <p style="max-width:650px; margin-bottom:0.75rem;">${escapeHtml(p.bio || 'Add a short biography to introduce yourself.')}</p>
              <div class="flex-center">
                ${(p.skills || []).map((s) => `<span class="badge badge-violet">${escapeHtml(s)}</span>`).join('')}
                ${(p.interests || []).map((i) => `<span class="badge badge-neutral">${escapeHtml(i)}</span>`).join('')}
              </div>
            </div>
          </div>
          <div class="flex-center">
            <select id="profile-vis-select" class="form-control" style="width:auto;">
              ${VISIBILITY_OPTIONS.map((o) => `<option value="${o.value}" ${normalizeVisibility(p.visibility) === o.value ? 'selected' : ''}>Profile: ${o.label}</option>`).join('')}
            </select>
            <a href="#public-profile/${escapeHtml(user.id)}" class="btn btn-outline btn-sm">Open Public Link</a>
            <button type="button" id="edit-profile-btn" class="btn btn-primary btn-sm">Edit Profile</button>
          </div>
        </div>
      </div>

      <!-- Privacy Preview (Update 23) -->
      <div class="card card-lavender mb-3">
        <div class="flex-between mb-2">
          <div>
            <h3 style="margin:0;">Privacy Preview</h3>
            <p class="text-muted text-sm" style="margin:0;">See exactly what different audiences can access under your current per-item visibility settings.</p>
          </div>
          <div class="pill-tabs">
            ${[
              ['everyone', 'Public Visitor'],
              ['followers', 'Follower'],
              ['connections', 'Connection'],
              ['self', 'Only Me (Self)']
            ].map(([val, lbl]) => `<button type="button" class="pill-tab ${previewAs === val ? 'active' : ''}" data-preview-as="${val}">${lbl}</button>`).join('')}
          </div>
        </div>
        <div class="cards-grid-3">
          <div class="card"><div class="text-muted text-sm">Profile Visible</div><strong>${previewProfileVisible ? 'Yes — Profile shown' : 'Hidden (Restricted)'}</strong></div>
          <div class="card"><div class="text-muted text-sm">Visible Achievements &amp; Projects</div><strong>${previewAchs.length} Achievements &bull; ${previewProjs.length} Projects</strong></div>
          <div class="card"><div class="text-muted text-sm">Visible Notes &amp; Resources</div><strong>${previewRes.length} Resources (Vault files always private)</strong></div>
        </div>
      </div>

      <!-- Skill Evidence Map (Update 8) -->
      <div class="card mb-3">
        <div class="flex-between mb-2">
          <div>
            <h3 style="margin:0;">Skill Evidence Map</h3>
            <p class="text-muted text-sm" style="margin:0;">Back up your skills with actual GrowthSpace projects, achievements, courses/resources, or Vault files.</p>
          </div>
          <button type="button" id="add-skill-evidence-btn" class="btn btn-primary btn-sm">+ Link Skill Evidence</button>
        </div>
        ${skillEvidence.length ? `
          <div class="cards-grid-3">
            ${skillEvidence.map((se) => `
              <div class="card" style="padding:1rem;">
                <div class="flex-between mb-1">
                  <span class="badge badge-violet">${escapeHtml(se.skill)}</span>
                  <button type="button" class="btn btn-ghost btn-sm del-skill-ev-btn" data-id="${escapeHtml(se.id)}" style="color:#B9382C;">&times;</button>
                </div>
                <div class="fw-600 text-sm">${escapeHtml(se.note || 'Supporting Record')}</div>
                <div class="text-muted" style="font-size:0.76rem; margin-top:0.2rem;">Evidence Type: ${escapeHtml(se.evidenceType)}</div>
              </div>
            `).join('')}
          </div>
        ` : `<p class="text-muted text-sm" style="margin:0;">No skill evidence linked yet. Connect skills like Java, Data Structures, or Embedded Systems to real records.</p>`}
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
    `;

    document.getElementById('profile-vis-select').addEventListener('change', (e) => {
      const val = e.target.value;
      updateWorkspace(user.id, (w) => {
        w.profile.visibility = val;
        w.profile.isPublic = val !== 'only_me';
        w.profile.explicitPrivateProfile = val === 'only_me';
        logActivity(w, 'profile-vis', 'Sharing', `Updated student profile visibility to ${visibilityMeta(val).label}.`);
        return w;
      });
      showToast(`Profile visibility set to ${visibilityMeta(val).label}.`, 'success');
      renderWorkspaceShell('profile', user);
    });

    container.querySelectorAll('[data-preview-as]').forEach((btn) => btn.addEventListener('click', () => {
      uiState.privacyPreviewAs = btn.dataset.previewAs;
      renderProfileView(container, user, getWorkspace(user.id), metrics);
    }));

    document.getElementById('add-skill-evidence-btn').addEventListener('click', () => {
      const options = [
        ...(ws.projects || []).map((x) => ({ type: 'project', id: x.id, label: `Project: ${x.title}` })),
        ...(ws.achievements || []).map((x) => ({ type: 'achievement', id: x.id, label: `Achievement: ${x.title}` })),
        ...(ws.resources || []).map((x) => ({ type: 'resource', id: x.id, label: `Resource/Course: ${x.title}` })),
        ...(ws.documents || []).map((x) => ({ type: 'document', id: x.id, label: `Vault File: ${x.name}` }))
      ];
      Modal.open({
        title: 'Link Skill to Supporting Evidence',
        bodyHtml: `
          <form id="skill-ev-form">
            <div class="form-group"><label class="form-label" for="ske-skill">Skill Name *</label><input id="ske-skill" class="form-control" required placeholder="e.g., Java, Embedded Systems, Problem Solving" /></div>
            <div class="form-group">
              <label class="form-label" for="ske-record">Supporting GrowthSpace Record *</label>
              <select id="ske-record" class="form-control" required>
                ${options.length ? options.map((o) => `<option value="${escapeHtml(o.type)}::${escapeHtml(o.id)}::${escapeHtml(o.label)}">${escapeHtml(o.label)}</option>`).join('') : '<option value="">Create a project, achievement, resource, or document first</option>'}
              </select>
            </div>
            <div class="form-group"><label class="form-label" for="ske-note">How this record demonstrates the skill</label><input id="ske-note" class="form-control" placeholder="e.g., Built REST API and unit tests in Java" /></div>
            <button type="submit" class="btn btn-primary btn-full" ${options.length ? '' : 'disabled'}>Save Skill Evidence</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('skill-ev-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const skill = document.getElementById('ske-skill').value.trim();
            const raw = document.getElementById('ske-record').value;
            if (!skill || !raw) return;
            const [evidenceType, evidenceId, label] = raw.split('::');
            const note = document.getElementById('ske-note').value.trim() || label;
            updateWorkspace(user.id, (w) => {
              w.skillEvidence = w.skillEvidence || [];
              w.skillEvidence.push({ id: uid('ske'), skill, evidenceType, evidenceId, note });
              if (!(w.profile.skills || []).includes(skill)) {
                w.profile.skills = [...(w.profile.skills || []), skill];
              }
              logActivity(w, 'skill', 'Learning', `Linked skill "${skill}" to supporting evidence.`);
              return w;
            });
            Modal.close();
            showToast('Skill evidence linked!', 'success');
            renderWorkspaceShell('profile', user);
          });
        }
      });
    });

    container.querySelectorAll('.del-skill-ev-btn').forEach((btn) => btn.addEventListener('click', () => {
      updateWorkspace(user.id, (w) => {
        w.skillEvidence = (w.skillEvidence || []).filter((x) => x.id !== btn.dataset.id);
        return w;
      });
      renderWorkspaceShell('profile', user);
    }));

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
              <label class="form-label" for="prof-username">Username</label>
              <input id="prof-username" type="text" class="form-control" value="${escapeHtml(user.username || p.username || '')}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-headline">Headline</label>
              <input id="prof-headline" type="text" class="form-control" value="${escapeHtml(p.headline || '')}" placeholder="e.g., CS Student • AI & Design" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-avatar">Profile Picture (optional image upload, max 2 MB)</label>
              <input id="prof-avatar" type="file" accept="image/*" class="form-control" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="prof-bio">Short Biography</label>
            <textarea id="prof-bio" class="form-control">${escapeHtml(p.bio || '')}</textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="prof-inst">College / Institution</label>
              <input id="prof-inst" type="text" class="form-control" value="${escapeHtml(p.institution || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="prof-major">Department / Major</label>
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
          const username = document.getElementById('prof-username').value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || user.username;
          if (!fullName) return;

          updateWorkspace(user.id, (w) => {
            w.profile = {
              ...w.profile,
              fullName,
              username,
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

          const users = getUsers();
          const u = users.find((x) => x.id === user.id);
          if (u) {
            u.fullName = fullName;
            u.username = username;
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
    const pubResources = (ws.resources || []).filter((r) => isSharedVisibility(r.visibility));
    const pubProjects = (ws.projects || []).filter((p) => isSharedVisibility(p.visibility));
    const pubAchievements = (ws.achievements || []).filter((a) => isSharedVisibility(a.visibility));

    const { publicItems } = collectPublicDirectory(user);
    const bookmarkKeys = new Set(ws.bookmarks || []);
    const bookmarkedItems = publicItems.filter((i) => bookmarkKeys.has(i.key));

    container.innerHTML = `
      <div class="card mb-3">
        <div class="flex-between mb-2">
          <div>
            <h3 style="margin:0;">My Shared Records</h3>
            <p class="text-muted text-sm" style="margin:0;">Items shared with Followers, Connections, or Everyone. Switching any item to Only Me hides it immediately.</p>
          </div>
          <a href="#explore" class="btn btn-outline btn-sm">Browse Explore</a>
        </div>

        ${(pubResources.length || pubProjects.length || pubAchievements.length) ? `
          <div class="cards-grid-3">
            ${pubResources.map((r) => `
              <div class="card">
                <span class="badge ${visibilityMeta(r.visibility).badge} mb-1">${escapeHtml(visibilityMeta(r.visibility).label)}</span>
                <h4>${escapeHtml(r.title)}</h4>
                <p class="text-sm">${escapeHtml(r.subject)}</p>
                <button type="button" class="btn btn-outline btn-sm unpublish-btn" data-type="resources" data-id="${escapeHtml(r.id)}">Set to Only Me</button>
              </div>
            `).join('')}
            ${pubProjects.map((p) => `
              <div class="card">
                <span class="badge ${visibilityMeta(p.visibility).badge} mb-1">${escapeHtml(visibilityMeta(p.visibility).label)}</span>
                <h4>${escapeHtml(p.title)}</h4>
                <p class="text-sm">${escapeHtml(p.category)}</p>
                <button type="button" class="btn btn-outline btn-sm unpublish-btn" data-type="projects" data-id="${escapeHtml(p.id)}">Set to Only Me</button>
              </div>
            `).join('')}
            ${pubAchievements.map((a) => `
              <div class="card">
                <span class="badge ${visibilityMeta(a.visibility).badge} mb-1">${escapeHtml(visibilityMeta(a.visibility).label)}</span>
                <h4>${escapeHtml(a.title)}</h4>
                <p class="text-sm">${escapeHtml(a.category)}</p>
                <button type="button" class="btn btn-outline btn-sm unpublish-btn" data-type="achievements" data-id="${escapeHtml(a.id)}">Set to Only Me</button>
              </div>
            `).join('')}
          </div>
        ` : `<p class="text-muted" style="margin:0;">You currently have no shared records. Everything is set to Only Me.</p>`}
      </div>

      <div class="card">
        <h3 class="mb-2">Bookmarked Community Resources (${bookmarkedItems.length})</h3>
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
        ` : `<p class="text-muted" style="margin:0;">Bookmark shared notes and resources from Explore to keep them handy here.</p>`}
      </div>
    `;

    container.querySelectorAll('.unpublish-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const listKey = btn.dataset.type;
        const id = btn.dataset.id;
        updateWorkspace(user.id, (w) => {
          const item = (w[listKey] || []).find((x) => x.id === id);
          if (item) {
            item.visibility = 'only_me';
            logActivity(w, 'unpublish', 'Sharing', `Set "${item.title}" to Only Me.`);
          }
          return w;
        });
        showToast('Item set to Only Me.', 'success');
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
     12. People & Connections View (Updates 2, 3, 22)
     ------------------------------------------------------------------------ */
  function renderPeopleView(container, user, ws) {
    const social = getSocialStore();
    const allUsers = getUsers().filter((u) => u.id !== user.id && u.accountType !== 'recruiter' && !isUserBlocked(user.id, u.id));
    const workspaces = getWorkspaces();
    const students = allUsers.map((u) => ({ user: u, ws: workspaces[u.id] ? hydrateWorkspaceRecord(workspaces[u.id], u) : null }))
      .filter((entry) => entry.ws && entry.ws.profile && canViewerAccess(entry.user.id, entry.ws.profile.visibility, user));

    const colleges = Array.from(new Set(students.map((s) => s.ws.profile.institution).filter(Boolean))).sort();
    const depts = Array.from(new Set(students.map((s) => s.ws.profile.major).filter(Boolean))).sort();
    const allSkills = Array.from(new Set(students.flatMap((s) => s.ws.profile.skills || []))).sort();

    const pTab = uiState.peopleTab || 'discover';
    const q = uiState.peopleSearch.trim().toLowerCase();

    const filteredStudents = students.filter(({ user: u, ws: sws }) => {
      const p = sws.profile;
      if (uiState.peopleCollege !== 'all' && p.institution !== uiState.peopleCollege) return false;
      if (uiState.peopleDept !== 'all' && p.major !== uiState.peopleDept) return false;
      if (uiState.peopleSkill !== 'all' && !(p.skills || []).includes(uiState.peopleSkill)) return false;
      if (q) {
        const hay = [p.fullName, u.username, p.institution, p.major, ...(p.skills || []), ...(p.interests || [])].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const incomingReqs = (social.connectionRequests || []).filter((r) => r.toId === user.id && r.status === 'pending');
    const outgoingReqs = (social.connectionRequests || []).filter((r) => r.fromId === user.id && r.status === 'pending');
    const connectedIds = getConnectedUserIds(user.id);
    const followerIds = (social.follows || []).filter((f) => f.followingId === user.id).map((f) => f.followerId);
    const followingIds = (social.follows || []).filter((f) => f.followerId === user.id).map((f) => f.followingId);
    const usersById = Object.fromEntries(getUsers().map((u) => [u.id, u]));

    const renderPersonCard = ({ user: u, ws: sws }) => {
      const p = sws.profile;
      const following = isFollowing(user.id, u.id);
      const cStatus = getConnectionStatus(user.id, u.id);
      const mutuals = getMutualConnections(user.id, u.id);
      return `
        <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.7rem;">
          <div>
            <div class="flex-between mb-1">
              <div class="flex-center">
                <div class="avatar">${p.avatarDataUrl ? `<img src="${escapeHtml(p.avatarDataUrl)}" alt="${escapeHtml(p.fullName)}" />` : escapeHtml(getInitials(p.fullName))}</div>
                <div>
                  <div class="fw-600" style="color:var(--indigo);">${escapeHtml(p.fullName)}</div>
                  <div class="text-muted" style="font-size:0.76rem;">@${escapeHtml(u.username || 'student')}</div>
                </div>
              </div>
              ${mutuals.length ? `<span class="badge badge-violet">${mutuals.length} Mutual</span>` : ''}
            </div>
            <div class="text-sm text-muted mb-1">${escapeHtml([p.major, p.institution].filter(Boolean).join(' • ') || 'Student')}</div>
            <p class="text-sm">${escapeHtml(p.bio || p.headline || '')}</p>
            <div class="flex-center mb-1">${(p.skills || []).slice(0, 4).map((sk) => `<span class="badge badge-learning">${escapeHtml(sk)}</span>`).join('')}</div>
          </div>
          <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
            <div class="flex-center">
              <button type="button" class="btn btn-sm ${following ? 'btn-secondary' : 'btn-outline'} ppl-follow-btn" data-uid="${escapeHtml(u.id)}">${following ? 'Following' : 'Follow'}</button>
              ${cStatus === 'connected' ? '<span class="badge badge-teal">Connected</span>' :
                cStatus === 'pending_sent' ? '<span class="badge badge-neutral">Pending</span>' :
                cStatus === 'pending_received' ? `<button type="button" class="btn btn-primary btn-sm ppl-accept-btn" data-uid="${escapeHtml(u.id)}">Accept</button>` :
                `<button type="button" class="btn btn-primary btn-sm ppl-connect-btn" data-uid="${escapeHtml(u.id)}">Connect</button>`}
            </div>
            <a href="#public-profile/${escapeHtml(u.id)}" class="btn btn-ghost btn-sm">Profile</a>
          </div>
        </div>
      `;
    };

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${pTab === 'discover' ? 'active' : ''}" data-ptab-ppl="discover">Discover People (${students.length})</button>
          <button type="button" class="pill-tab ${pTab === 'connections' ? 'active' : ''}" data-ptab-ppl="connections">Connections (${connectedIds.length}) &amp; Requests (${incomingReqs.length})</button>
          <button type="button" class="pill-tab ${pTab === 'followers' ? 'active' : ''}" data-ptab-ppl="followers">Followers (${followerIds.length}) &amp; Following (${followingIds.length})</button>
        </div>
      </div>

      ${pTab === 'discover' ? `
        <div class="page-toolbar">
          <div class="toolbar-filters">
            <div class="search-input-wrap">${ICONS.search}<input id="ppl-search-input" type="search" class="form-control" placeholder="Search name, @username, college, department, skills..." value="${escapeHtml(uiState.peopleSearch)}" /></div>
            <select id="ppl-college-filter" class="form-control"><option value="all">All Colleges</option>${colleges.map((c) => `<option value="${escapeHtml(c)}" ${uiState.peopleCollege === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}</select>
            <select id="ppl-dept-filter" class="form-control"><option value="all">All Departments</option>${depts.map((d) => `<option value="${escapeHtml(d)}" ${uiState.peopleDept === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}</select>
            <select id="ppl-skill-filter" class="form-control"><option value="all">All Skills</option>${allSkills.map((sk) => `<option value="${escapeHtml(sk)}" ${uiState.peopleSkill === sk ? 'selected' : ''}>${escapeHtml(sk)}</option>`).join('')}</select>
          </div>
        </div>
        ${filteredStudents.length ? `<div class="cards-grid-3">${filteredStudents.map(renderPersonCard).join('')}</div>` : `<div class="empty-state"><div class="empty-state-icon">${ICONS.people}</div><h3>No matching students found</h3><p class="text-muted">Try adjusting your search or filter selections.</p></div>`}
      ` : pTab === 'connections' ? `
        ${incomingReqs.length ? `
          <div class="card card-lavender mb-3">
            <h3 class="mb-2">Incoming Connection Requests (${incomingReqs.length})</h3>
            ${incomingReqs.map((r) => {
              const sender = usersById[r.fromId];
              return `
                <div class="flex-between mb-1" style="padding:0.7rem; background:var(--white); border:1px solid var(--border); border-radius:var(--radius-sm);">
                  <div><strong>${escapeHtml(sender ? sender.fullName : 'Student')}</strong> <span class="text-muted text-sm">@${escapeHtml(sender ? sender.username : '')}</span></div>
                  <div class="flex-center">
                    <button type="button" class="btn btn-primary btn-sm ppl-accept-req-btn" data-req-id="${escapeHtml(r.id)}">Accept</button>
                    <button type="button" class="btn btn-outline btn-sm ppl-reject-req-btn" data-req-id="${escapeHtml(r.id)}">Reject</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${outgoingReqs.length ? `
          <div class="card mb-3">
            <h3 class="mb-1">Sent Requests (${outgoingReqs.length})</h3>
            <div class="flex-center">${outgoingReqs.map((r) => `<span class="badge badge-neutral">Pending: ${escapeHtml((usersById[r.toId] || {}).fullName || 'Student')}</span>`).join('')}</div>
          </div>
        ` : ''}

        <div class="card">
          <h3 class="mb-2">My Connections (${connectedIds.length})</h3>
          ${connectedIds.length ? `
            <div class="cards-grid-3">
              ${connectedIds.map((cid) => {
                const cu = usersById[cid];
                const cws = workspaces[cid] ? hydrateWorkspaceRecord(workspaces[cid], cu) : null;
                if (!cu || !cws) return '';
                return `
                  <div class="card">
                    <div class="fw-600">${escapeHtml(cu.fullName)}</div>
                    <div class="text-muted text-sm mb-1">${escapeHtml(cws.profile.major || cws.profile.institution || '')}</div>
                    <a href="#public-profile/${escapeHtml(cid)}" class="btn btn-outline btn-sm">View Profile</a>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<p class="text-muted" style="margin:0;">No connections yet. Discover students and send a connection request.</p>`}
        </div>
      ` : `
        <div class="cards-grid-2">
          <div class="card">
            <h3 class="mb-2">Followers (${followerIds.length})</h3>
            ${followerIds.length ? followerIds.map((fid) => {
              const fu = usersById[fid];
              return fu ? `<div class="activity-row"><span><strong>${escapeHtml(fu.fullName)}</strong> <span class="text-muted text-sm">@${escapeHtml(fu.username)}</span></span><a href="#public-profile/${escapeHtml(fid)}" class="btn btn-ghost btn-sm">Profile</a></div>` : '';
            }).join('') : '<p class="text-muted text-sm" style="margin:0;">No followers yet.</p>'}
          </div>
          <div class="card">
            <h3 class="mb-2">Following (${followingIds.length})</h3>
            ${followingIds.length ? followingIds.map((fid) => {
              const fu = usersById[fid];
              return fu ? `<div class="activity-row"><span><strong>${escapeHtml(fu.fullName)}</strong> <span class="text-muted text-sm">@${escapeHtml(fu.username)}</span></span><button type="button" class="btn btn-outline btn-sm ppl-follow-btn" data-uid="${escapeHtml(fid)}">Unfollow</button></div>` : '';
            }).join('') : '<p class="text-muted text-sm" style="margin:0;">You are not following anyone yet.</p>'}
          </div>
        </div>
      `}
    `;

    container.querySelectorAll('[data-ptab-ppl]').forEach((btn) => btn.addEventListener('click', () => {
      uiState.peopleTab = btn.dataset.ptabPpl;
      renderPeopleView(container, user, ws);
    }));

    const sInput = document.getElementById('ppl-search-input');
    if (sInput) {
      sInput.addEventListener('input', (e) => {
        uiState.peopleSearch = e.target.value;
        renderPeopleView(container, user, ws);
        const next = document.getElementById('ppl-search-input');
        if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
      });
      document.getElementById('ppl-college-filter').addEventListener('change', (e) => { uiState.peopleCollege = e.target.value; renderPeopleView(container, user, ws); });
      document.getElementById('ppl-dept-filter').addEventListener('change', (e) => { uiState.peopleDept = e.target.value; renderPeopleView(container, user, ws); });
      document.getElementById('ppl-skill-filter').addEventListener('change', (e) => { uiState.peopleSkill = e.target.value; renderPeopleView(container, user, ws); });
    }

    container.querySelectorAll('.ppl-follow-btn').forEach((btn) => btn.addEventListener('click', () => {
      const targetId = btn.dataset.uid;
      const s = getSocialStore();
      const idx = s.follows.findIndex((f) => f.followerId === user.id && f.followingId === targetId);
      if (idx >= 0) {
        s.follows.splice(idx, 1);
        showToast('Unfollowed.');
      } else {
        s.follows.push({ followerId: user.id, followingId: targetId, createdAt: new Date().toISOString() });
        pushNotification({
          recipientId: targetId,
          actorId: user.id,
          type: 'follow',
          title: 'New Follower',
          message: `${user.fullName} started following you.`,
          targetRoute: 'people',
          targetOwnerId: targetId,
          prefKey: 'notifyFollowers'
        });
        showToast('Following!', 'success');
      }
      saveSocialStore(s);
      renderPeopleView(container, user, ws);
    }));

    container.querySelectorAll('.ppl-connect-btn').forEach((btn) => btn.addEventListener('click', () => {
      const targetId = btn.dataset.uid;
      const s = getSocialStore();
      s.connectionRequests.push({ id: uid('creq'), fromId: user.id, toId: targetId, status: 'pending', createdAt: new Date().toISOString() });
      saveSocialStore(s);
      pushNotification({
        recipientId: targetId,
        actorId: user.id,
        type: 'connection_request',
        title: 'Connection Request',
        message: `${user.fullName} sent you a connection request.`,
        targetRoute: 'people',
        targetOwnerId: targetId,
        prefKey: 'notifyConnections'
      });
      showToast('Connection request sent!', 'success');
      renderPeopleView(container, user, ws);
    }));

    const acceptRequestById = (reqId) => {
      const s = getSocialStore();
      const req = (s.connectionRequests || []).find((r) => r.id === reqId);
      if (!req) return;
      req.status = 'accepted';
      saveSocialStore(s);
      pushNotification({
        recipientId: req.fromId,
        actorId: user.id,
        type: 'connection_accepted',
        title: 'Connection Accepted',
        message: `${user.fullName} accepted your connection request.`,
        targetRoute: 'people',
        targetOwnerId: req.fromId,
        prefKey: 'notifyConnections'
      });
      showToast('Connection accepted!', 'success');
      renderPeopleView(container, user, ws);
    };

    container.querySelectorAll('.ppl-accept-req-btn').forEach((btn) => btn.addEventListener('click', () => acceptRequestById(btn.dataset.reqId)));
    container.querySelectorAll('.ppl-accept-btn').forEach((btn) => btn.addEventListener('click', () => {
      const s = getSocialStore();
      const req = (s.connectionRequests || []).find((r) => r.fromId === btn.dataset.uid && r.toId === user.id && r.status === 'pending');
      if (req) acceptRequestById(req.id);
    }));
    container.querySelectorAll('.ppl-reject-req-btn').forEach((btn) => btn.addEventListener('click', () => {
      const s = getSocialStore();
      const req = (s.connectionRequests || []).find((r) => r.id === btn.dataset.reqId);
      if (req) req.status = 'rejected';
      saveSocialStore(s);
      showToast('Connection request declined.');
      renderPeopleView(container, user, ws);
    }));
  }

  /* ------------------------------------------------------------------------
     13. Study Circles & College Communities View (Updates 14, 15, 21)
     ------------------------------------------------------------------------ */
  function renderCommunitiesView(container, user, ws) {
    const social = getSocialStore();
    const circles = social.studyCircles || [];
    const cTab = uiState.commTab || 'circles';
    const q = uiState.commSearch.trim().toLowerCase();
    const usersById = Object.fromEntries(getUsers().map((u) => [u.id, u]));

    const filteredCircles = circles.filter((c) => !q || `${c.name} ${c.subject} ${c.description}`.toLowerCase().includes(q));
    const activeCircle = uiState.activeCircleId ? circles.find((c) => c.id === uiState.activeCircleId) : null;

    const { publicProfiles } = collectPublicDirectory(user);
    const collegeGroups = {};
    publicProfiles.forEach((entry) => {
      const inst = (entry.profile.institution || '').trim();
      if (!inst) return;
      if (!collegeGroups[inst]) collegeGroups[inst] = { name: inst, verified: Boolean(entry.profile.collegeVerified), members: [] };
      if (entry.profile.collegeVerified) collegeGroups[inst].verified = true;
      collegeGroups[inst].members.push(entry);
    });
    const collegeList = Object.values(collegeGroups).filter((cg) => !q || cg.name.toLowerCase().includes(q));

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${cTab === 'circles' ? 'active' : ''}" data-ctab="circles">Study Circles (${circles.length})</button>
          <button type="button" class="pill-tab ${cTab === 'colleges' ? 'active' : ''}" data-ctab="colleges">College Communities (${collegeList.length})</button>
        </div>
        <div class="toolbar-filters" style="justify-content:flex-end;">
          <div class="search-input-wrap">${ICONS.search}<input id="comm-search-input" type="search" class="form-control" placeholder="Search circles or colleges..." value="${escapeHtml(uiState.commSearch)}" /></div>
          ${cTab === 'circles' ? `<button type="button" id="create-circle-btn" class="btn btn-primary btn-sm">+ Create Study Circle</button>` : ''}
        </div>
      </div>

      ${cTab === 'circles' ? (
        activeCircle ? `
          <div class="card mb-2">
            <div class="flex-between mb-2">
              <button type="button" id="back-circles-btn" class="btn btn-ghost btn-sm">&larr; All Study Circles</button>
              <div class="flex-center">
                <button type="button" class="btn btn-outline btn-sm invite-circle-btn" data-cid="${escapeHtml(activeCircle.id)}">+ Invite Peer</button>
                <button type="button" class="btn btn-sm ${activeCircle.memberIds.includes(user.id) ? 'btn-secondary' : 'btn-primary'} toggle-join-circle-btn" data-cid="${escapeHtml(activeCircle.id)}">${activeCircle.memberIds.includes(user.id) ? 'Leave Circle' : 'Join Circle'}</button>
              </div>
            </div>
            <h2>${escapeHtml(activeCircle.name)}</h2>
            <div class="text-muted text-sm mb-1">${escapeHtml(activeCircle.subject)} &bull; ${activeCircle.memberIds.length} Member(s)</div>
            <p>${escapeHtml(activeCircle.description)}</p>
            ${activeCircle.memberIds.includes(user.id) ? `
              <form id="circle-post-form" class="card card-lavender mb-2">
                <div class="form-group"><label class="form-label" for="cp-text">Share a Discussion or Study Resource *</label><textarea id="cp-text" class="form-control" required placeholder="Share study insights, questions, or tips with the circle..."></textarea></div>
                <div class="form-group"><label class="form-label" for="cp-res">Attach Published Resource Title (optional)</label><select id="cp-res" class="form-control"><option value="">None</option>${(ws.resources || []).map((r) => `<option value="${escapeHtml(r.title)}">${escapeHtml(r.title)} (${escapeHtml(r.subject)})</option>`).join('')}</select></div>
                <button type="submit" class="btn btn-primary btn-sm">Post to Study Circle</button>
              </form>
            ` : '<p class="text-muted text-sm">Join this Study Circle to participate in discussions and share resources.</p>'}
            <h3 class="mb-1">Circle Discussions &amp; Activity (${(activeCircle.posts || []).length})</h3>
            ${(activeCircle.posts || []).length ? (activeCircle.posts || []).map((post) => {
              const auth = usersById[post.authorId];
              return `
                <div class="comment-item mb-1">
                  <div class="flex-between"><strong>${escapeHtml(auth ? auth.fullName : 'Member')}</strong><span class="text-muted" style="font-size:0.75rem;">${formatDateTime(post.createdAt)}</span></div>
                  <p class="text-sm" style="margin:0.35rem 0;">${escapeHtml(post.text)}</p>
                  ${post.resourceTitle ? `<span class="badge badge-learning">Shared Resource: ${escapeHtml(post.resourceTitle)}</span>` : ''}
                </div>
              `;
            }).join('') : '<p class="text-muted text-sm">No discussions posted in this circle yet.</p>'}
          </div>
        ` : (filteredCircles.length ? `
          <div class="cards-grid-2">
            ${filteredCircles.map((c) => {
              const joined = (c.memberIds || []).includes(user.id);
              return `
                <div class="card card-hover" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.75rem;">
                  <div>
                    <div class="flex-between mb-1"><span class="badge badge-learning">${escapeHtml(c.subject)}</span>${c.isSample ? '<span class="badge badge-sample">Sample</span>' : ''}</div>
                    <h3>${escapeHtml(c.name)}</h3>
                    <p class="text-sm">${escapeHtml(c.description)}</p>
                    <div class="text-muted text-sm">${(c.memberIds || []).length} Members &bull; ${(c.posts || []).length} Discussions</div>
                  </div>
                  <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
                    <button type="button" class="btn btn-sm ${joined ? 'btn-outline' : 'btn-primary'} toggle-join-circle-btn" data-cid="${escapeHtml(c.id)}">${joined ? 'Joined ✓' : 'Join Circle'}</button>
                    <button type="button" class="btn btn-outline btn-sm open-circle-btn" data-cid="${escapeHtml(c.id)}">Open Discussions &rarr;</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div class="empty-state"><h3>No Study Circles match</h3></div>`)
      ) : (
        collegeList.length ? `
          <div class="cards-grid-2">
            ${collegeList.map((cg) => `
              <div class="card">
                <div class="flex-between mb-1">
                  <h3 style="margin:0;">${escapeHtml(cg.name)}</h3>
                  <span class="badge ${cg.verified ? 'badge-teal' : 'badge-neutral'}">${cg.verified ? 'Verified Affiliation' : 'Self-reported (Unverified)'}</span>
                </div>
                <p class="text-muted text-sm">${cg.members.length} discoverable student profile(s) from this institution.</p>
                <div style="display:flex; flex-direction:column; gap:0.45rem;">
                  ${cg.members.map((m) => `
                    <div class="flex-between" style="padding:0.45rem 0; border-bottom:1px solid var(--border);">
                      <span><strong>${escapeHtml(m.profile.fullName)}</strong> <span class="text-muted text-sm">&bull; ${escapeHtml(m.profile.major || '')}</span></span>
                      <a href="#public-profile/${escapeHtml(m.userId)}" class="btn btn-ghost btn-sm">Profile</a>
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-state"><h3>No college communities found</h3><p class="text-muted">College communities appear automatically when students share their institution on their profile.</p></div>`
      )}
    `;

    container.querySelectorAll('[data-ctab]').forEach((b) => b.addEventListener('click', () => {
      uiState.commTab = b.dataset.ctab;
      uiState.activeCircleId = null;
      renderCommunitiesView(container, user, ws);
    }));

    const sInput = document.getElementById('comm-search-input');
    if (sInput) sInput.addEventListener('input', (e) => {
      uiState.commSearch = e.target.value;
      renderCommunitiesView(container, user, ws);
      const next = document.getElementById('comm-search-input');
      if (next) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
    });

    const createBtn = document.getElementById('create-circle-btn');
    if (createBtn) createBtn.addEventListener('click', () => {
      Modal.open({
        title: 'Create Study Circle',
        bodyHtml: `
          <form id="new-circle-form">
            <div class="form-group"><label class="form-label" for="sc-name">Circle Name *</label><input id="sc-name" class="form-control" required placeholder="e.g., Operating Systems Study Group" /></div>
            <div class="form-group"><label class="form-label" for="sc-subj">Subject *</label><input id="sc-subj" class="form-control" required placeholder="e.g., Computer Science" /></div>
            <div class="form-group"><label class="form-label" for="sc-desc">Description *</label><textarea id="sc-desc" class="form-control" required placeholder="Topics, goals, and study cadence..."></textarea></div>
            <button type="submit" class="btn btn-primary btn-full">Create Study Circle</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('new-circle-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('sc-name').value.trim();
            const subject = document.getElementById('sc-subj').value.trim();
            const description = document.getElementById('sc-desc').value.trim();
            if (!name || !subject || !description) return;
            const s = getSocialStore();
            const cid = uid('circle');
            s.studyCircles.unshift({ id: cid, name, subject, description, creatorId: user.id, memberIds: [user.id], posts: [], isSample: false });
            saveSocialStore(s);
            uiState.activeCircleId = cid;
            Modal.close();
            showToast(`Study Circle "${name}" created!`, 'success');
            renderCommunitiesView(container, user, ws);
          });
        }
      });
    });

    const backBtn = document.getElementById('back-circles-btn');
    if (backBtn) backBtn.addEventListener('click', () => { uiState.activeCircleId = null; renderCommunitiesView(container, user, ws); });

    container.querySelectorAll('.open-circle-btn').forEach((btn) => btn.addEventListener('click', () => {
      uiState.activeCircleId = btn.dataset.cid;
      renderCommunitiesView(container, user, ws);
    }));

    container.querySelectorAll('.toggle-join-circle-btn').forEach((btn) => btn.addEventListener('click', () => {
      const s = getSocialStore();
      const circle = s.studyCircles.find((c) => c.id === btn.dataset.cid);
      if (!circle) return;
      const idx = circle.memberIds.indexOf(user.id);
      if (idx >= 0) { circle.memberIds.splice(idx, 1); showToast(`Left "${circle.name}".`); }
      else { circle.memberIds.push(user.id); showToast(`Joined "${circle.name}"!`, 'success'); }
      saveSocialStore(s);
      renderCommunitiesView(container, user, ws);
    }));

    container.querySelectorAll('.invite-circle-btn').forEach((btn) => btn.addEventListener('click', () => {
      const circle = circles.find((c) => c.id === btn.dataset.cid);
      const peers = getUsers().filter((u) => u.id !== user.id && u.accountType !== 'recruiter' && !isUserBlocked(user.id, u.id));
      if (!circle || !peers.length) return;
      Modal.open({
        title: `Invite Peer to "${circle.name}"`,
        bodyHtml: `
          <form id="inv-circle-form">
            <div class="form-group"><label class="form-label" for="inv-c-peer">Student</label><select id="inv-c-peer" class="form-control">${peers.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.fullName)}</option>`).join('')}</select></div>
            <button type="submit" class="btn btn-primary btn-full">Send Invitation</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('inv-circle-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const targetId = document.getElementById('inv-c-peer').value;
            pushNotification({
              recipientId: targetId,
              actorId: user.id,
              type: 'circle_invite',
              title: 'Study Circle Invitation',
              message: `${user.fullName} invited you to join Study Circle "${circle.name}".`,
              targetRoute: 'communities',
              targetOwnerId: targetId,
              prefKey: 'notifyCircles'
            });
            Modal.close();
            showToast('Study Circle invitation sent!', 'success');
          });
        }
      });
    }));

    const postForm = document.getElementById('circle-post-form');
    if (postForm && activeCircle) {
      postForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = document.getElementById('cp-text').value.trim();
        if (!text) return;
        const s = getSocialStore();
        const c = s.studyCircles.find((x) => x.id === activeCircle.id);
        if (c) {
          c.posts.unshift({ id: uid('cp'), authorId: user.id, text, resourceTitle: document.getElementById('cp-res').value, createdAt: new Date().toISOString() });
          saveSocialStore(s);
          (c.memberIds || []).forEach((mid) => {
            pushNotification({
              recipientId: mid,
              actorId: user.id,
              type: 'circle_post',
              title: 'Study Circle Activity',
              message: `${user.fullName} posted in "${c.name}".`,
              targetRoute: 'communities',
              targetOwnerId: mid,
              prefKey: 'notifyCircles'
            });
          });
        }
        showToast('Posted to Study Circle!', 'success');
        renderCommunitiesView(container, user, ws);
      });
    }
  }

  /* ------------------------------------------------------------------------
     14. Academic Planner View (Update 17)
     ------------------------------------------------------------------------ */
  function renderPlannerView(container, user, ws) {
    const tasks = [...(ws.plannerTasks || [])].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
    const filter = uiState.plannerFilter || 'all';
    const filtered = tasks.filter((t) => filter === 'all' || t.status === filter || t.type === filter);

    const todayStr = new Date().toISOString().slice(0, 10);
    // Generate reminder notifications for due today / upcoming within 2 days if enabled
    tasks.forEach((t) => {
      if (t.remind && t.status !== 'Completed' && t.dueDate && t.dueDate >= todayStr) {
        const diffDays = Math.round((new Date(t.dueDate) - new Date(todayStr)) / 86400000);
        if (diffDays <= 2) {
          pushNotification({
            recipientId: user.id,
            actorId: '',
            type: 'academic_reminder',
            title: 'Academic Reminder',
            message: `Upcoming ${t.type}: "${t.title}" due ${formatDate(t.dueDate)}.`,
            targetRoute: 'planner',
            targetKey: `planner:${t.id}`,
            targetOwnerId: user.id,
            prefKey: 'notifyAcademicReminders'
          });
        }
      }
    });

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="pill-tabs">
          ${['all', 'Upcoming', 'In Progress', 'Completed', 'Assignment', 'Exam', 'Event'].map((f) => `
            <button type="button" class="pill-tab ${filter === f ? 'active' : ''}" data-pl-filter="${f}">${f === 'all' ? 'All Tasks' : f}</button>
          `).join('')}
        </div>
        <button type="button" id="add-planner-task-btn" class="btn btn-primary btn-sm">+ Add Academic Task</button>
      </div>

      ${filtered.length ? `
        <div class="cards-grid-2">
          ${filtered.map((t) => `
            <div class="card card-hover">
              <div class="flex-between mb-1">
                <div class="flex-center">
                  <span class="badge badge-learning">${escapeHtml(t.type)}</span>
                  <span class="badge ${t.status === 'Completed' ? 'badge-teal' : t.status === 'In Progress' ? 'badge-violet' : 'badge-achievements'}">${escapeHtml(t.status)}</span>
                </div>
                <span class="text-muted text-sm">${escapeHtml(t.priority || 'Normal')} Priority</span>
              </div>
              <h4>${escapeHtml(t.title)}</h4>
              <div class="text-muted text-sm mb-2">Course/Context: ${escapeHtml(t.course || 'General')} &bull; Due: <strong>${formatDate(t.dueDate)}</strong> ${t.remind ? '&bull; 🔔 Reminder On' : ''}</div>
              <div class="flex-between" style="border-top:1px solid var(--border); padding-top:0.65rem;">
                <select class="form-control planner-status-sel" data-id="${escapeHtml(t.id)}" style="width:auto; padding:0.25rem 0.5rem; font-size:0.8rem;">
                  ${['Upcoming', 'In Progress', 'Completed'].map((st) => `<option value="${st}" ${t.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                </select>
                <button type="button" class="btn btn-ghost btn-sm planner-del-btn" data-id="${escapeHtml(t.id)}" style="color:#B9382C;">Delete</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.planner}</div>
          <h3>No academic tasks in this view</h3>
          <p class="text-muted">Keep track of assignments, exams, academic events, and deadlines with reminders.</p>
          <button type="button" id="empty-planner-btn" class="btn btn-primary mt-1">+ Add Assignment / Deadline</button>
        </div>
      `}
    `;

    const openAdd = () => {
      Modal.open({
        title: 'Add Academic Planner Item',
        bodyHtml: `
          <form id="planner-form">
            <div class="form-group"><label class="form-label" for="pl-title">Title *</label><input id="pl-title" class="form-control" required placeholder="e.g., Operating Systems Midterm Exam" /></div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="pl-type">Type</label><select id="pl-type" class="form-control"><option value="Assignment">Assignment</option><option value="Exam">Exam</option><option value="Event">Event</option><option value="Deadline">Deadline</option><option value="Task">Personal Task</option></select></div>
              <div class="form-group"><label class="form-label" for="pl-course">Course / Subject</label><input id="pl-course" class="form-control" placeholder="e.g., CS 301" /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="pl-due">Due Date *</label><input id="pl-due" type="date" class="form-control" required value="${new Date().toISOString().slice(0, 10)}" /></div>
              <div class="form-group"><label class="form-label" for="pl-prio">Priority</label><select id="pl-prio" class="form-control"><option value="High">High</option><option value="Medium" selected>Medium</option><option value="Low">Low</option></select></div>
            </div>
            <div class="form-group"><label class="checkbox-inline"><input type="checkbox" id="pl-remind" checked /><span>Enable deadline reminder notifications</span></label></div>
            <button type="submit" class="btn btn-primary btn-full">Save to Planner</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('planner-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('pl-title').value.trim();
            if (!title) return;
            updateWorkspace(user.id, (w) => {
              w.plannerTasks = w.plannerTasks || [];
              w.plannerTasks.unshift({
                id: uid('tsk'),
                title,
                type: document.getElementById('pl-type').value,
                course: document.getElementById('pl-course').value.trim(),
                dueDate: document.getElementById('pl-due').value,
                priority: document.getElementById('pl-prio').value,
                status: 'Upcoming',
                remind: document.getElementById('pl-remind').checked,
                createdAt: new Date().toISOString()
              });
              logActivity(w, 'planner', 'Learning', `Added "${title}" to Academic Planner.`);
              return w;
            });
            Modal.close();
            showToast('Planner item added!', 'success');
            renderWorkspaceShell('planner', user);
          });
        }
      });
    };

    document.getElementById('add-planner-task-btn').addEventListener('click', openAdd);
    const emp = document.getElementById('empty-planner-btn');
    if (emp) emp.addEventListener('click', openAdd);

    container.querySelectorAll('[data-pl-filter]').forEach((btn) => btn.addEventListener('click', () => {
      uiState.plannerFilter = btn.dataset.plFilter;
      renderPlannerView(container, user, ws);
    }));

    container.querySelectorAll('.planner-status-sel').forEach((sel) => sel.addEventListener('change', () => {
      updateWorkspace(user.id, (w) => {
        const t = (w.plannerTasks || []).find((x) => x.id === sel.dataset.id);
        if (t) t.status = sel.value;
        return w;
      });
      showToast('Task status updated.', 'success');
      renderWorkspaceShell('planner', user);
    }));

    container.querySelectorAll('.planner-del-btn').forEach((btn) => btn.addEventListener('click', () => {
      updateWorkspace(user.id, (w) => {
        w.plannerTasks = (w.plannerTasks || []).filter((x) => x.id !== btn.dataset.id);
        return w;
      });
      renderWorkspaceShell('planner', user);
    }));
  }

  /* ------------------------------------------------------------------------
     15. GrowthSpace Share Studio (Update 7 — Downloadable Visual Cards)
     ------------------------------------------------------------------------ */
  function renderShareStudioView(container, user, ws, metrics) {
    const options = [
      ...(ws.achievements || []).map((a) => ({ key: `${user.id}:ach:${a.id}`, kind: 'Achievement', dim: 'Achievements', color: '#D6A33B', title: a.title, sub: `${a.category} • ${a.organisation || formatDate(a.date)}`, desc: a.description })),
      ...(ws.projects || []).map((p) => ({ key: `${user.id}:prj:${p.id}`, kind: 'Project', dim: 'Creation', color: '#36A579', title: p.title, sub: `${p.category} • ${p.status}`, desc: p.description })),
      ...(ws.milestones || []).map((m) => ({ key: `${user.id}:mls:${m.id}`, kind: 'Growth Milestone', dim: m.dimension || 'Sharing', color: '#9369D8', title: m.title, sub: formatDate(m.date), desc: m.description })),
      ...(ws.resources || []).map((r) => ({ key: `${user.id}:res:${r.id}`, kind: 'Learning Accomplishment', dim: 'Learning', color: '#4389DF', title: r.title, sub: `${r.type} • ${r.subject}`, desc: r.content }))
    ];

    const preset = uiState.shareStudioPreset && options.some((o) => o.key === uiState.shareStudioPreset) ? uiState.shareStudioPreset : (options[0] ? options[0].key : '');

    container.innerHTML = `
      ${options.length ? `
        <div class="share-studio-layout">
          <div class="card">
            <h3>Card Customiser</h3>
            <div class="form-group">
              <label class="form-label" for="ss-record">Select Record *</label>
              <select id="ss-record" class="form-control">
                ${options.map((o) => `<option value="${escapeHtml(o.key)}" ${o.key === preset ? 'selected' : ''}>${escapeHtml(o.kind)}: ${escapeHtml(o.title)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ss-style">Card Palette</label>
              <select id="ss-style" class="form-control">
                <option value="indigo">Deep Indigo &amp; Electric Violet</option>
                <option value="ivory">Warm Ivory Editorial</option>
                <option value="midnight">Midnight Cosmic</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="ss-note">Optional Reflection Caption</label>
              <input id="ss-note" class="form-control" maxlength="100" placeholder="e.g., Grateful for everything learned this semester!" />
            </div>
            <button type="button" id="ss-download-btn" class="btn btn-primary btn-full">Download Branded Card (PNG)</button>
          </div>

          <div class="share-canvas-wrap">
            <canvas id="share-studio-canvas" width="1200" height="675"></canvas>
          </div>
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-state-icon">${ICONS.shareStudio}</div>
          <h3>Add an achievement, project, milestone, or note first</h3>
          <p class="text-muted">Once you have saved records, Share Studio lets you generate branded visual cards to download and share.</p>
        </div>
      `}
    `;

    if (!options.length) return;

    const canvas = document.getElementById('share-studio-canvas');
    const ctx = canvas.getContext('2d');

    const drawCard = () => {
      const selKey = document.getElementById('ss-record').value;
      const styleMode = document.getElementById('ss-style').value;
      const customNote = document.getElementById('ss-note').value.trim();
      const item = options.find((o) => o.key === selKey) || options[0];

      const bg = styleMode === 'ivory' ? '#F7F5F0' : (styleMode === 'midnight' ? '#0D0B1B' : '#211C3A');
      const cardBg = styleMode === 'ivory' ? '#FFFFFF' : '#1A1733';
      const titleCol = styleMode === 'ivory' ? '#211C3A' : '#FFFFFF';
      const bodyCol = styleMode === 'ivory' ? '#5B5773' : '#C6C1DE';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1200, 675);

      // Subtle decorative accent bar
      ctx.fillStyle = item.color;
      ctx.fillRect(0, 0, 1200, 12);

      // Inner card
      ctx.fillStyle = cardBg;
      ctx.strokeStyle = styleMode === 'ivory' ? '#E5E1EE' : '#3E376D';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(64, 58, 1072, 559, 24);
      ctx.fill();
      ctx.stroke();

      // Dimension Pill
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.roundRect(114, 108, 280, 42, 21);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 18px Inter, Arial, sans-serif';
      ctx.fillText(`${item.kind.toUpperCase()} • ${item.dim.toUpperCase()}`, 134, 135);

      // Title
      ctx.fillStyle = titleCol;
      ctx.font = '800 44px Manrope, Arial, sans-serif';
      const words = (item.title || '').split(' ');
      let line = '';
      let y = 218;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > 960) {
          ctx.fillText(line, 114, y);
          line = w;
          y += 54;
          if (y > 330) break;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 114, y);

      // Subtitle
      ctx.fillStyle = '#7957E8';
      ctx.font = '700 22px Inter, Arial, sans-serif';
      ctx.fillText(item.sub || '', 114, y + 48);

      // Description / Reflection
      ctx.fillStyle = bodyCol;
      ctx.font = '400 22px Inter, Arial, sans-serif';
      const descText = (customNote || item.desc || '').slice(0, 175);
      const dWords = descText.split(' ');
      let dLine = '';
      let dy = y + 102;
      for (const dw of dWords) {
        const test = dLine ? `${dLine} ${dw}` : dw;
        if (ctx.measureText(test).width > 960) {
          ctx.fillText(dLine, 114, dy);
          dLine = dw;
          dy += 32;
          if (dy > 505) break;
        } else {
          dLine = test;
        }
      }
      if (dLine) ctx.fillText(dLine, 114, dy);

      // Footer Branding
      ctx.fillStyle = titleCol;
      ctx.font = '700 22px Manrope, Arial, sans-serif';
      ctx.fillText(`${ws.profile.fullName} (@${user.username || 'student'})`, 114, 565);

      ctx.fillStyle = bodyCol;
      ctx.font = '600 18px Inter, Arial, sans-serif';
      ctx.fillText(`GrowthSpace • Level ${metrics.currentLevel.level} ${metrics.currentLevel.name}`, 720, 565);
    };

    drawCard();
    document.getElementById('ss-record').addEventListener('change', drawCard);
    document.getElementById('ss-style').addEventListener('change', drawCard);
    document.getElementById('ss-note').addEventListener('input', drawCard);
    document.getElementById('ss-download-btn').addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = `GrowthSpace_Card_${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('Share Studio card downloaded!', 'success');
    });
  }

  /* ------------------------------------------------------------------------
     16. Feedback Studio & Ask the Creator Q&A View (Updates 10, 16)
     ------------------------------------------------------------------------ */
  function openRequestFeedbackModal(user, targetType = 'portfolio', targetId = 'portfolio', targetTitle = 'My Student Portfolio') {
    Modal.open({
      title: 'Request Constructive Feedback',
      bodyHtml: `
        <form id="req-fb-form">
          <div class="form-group"><label class="form-label" for="fb-prompt">What would you like feedback on? *</label><textarea id="fb-prompt" class="form-control" required placeholder="e.g., Is my project documentation clear for technical reviewers?"></textarea></div>
          <div class="form-group"><label class="form-label" for="fb-vis">Who can respond?</label><select id="fb-vis" class="form-control"><option value="everyone">Everyone</option><option value="connections">Connections Only</option><option value="followers">Followers &amp; Connections</option></select></div>
          <button type="submit" class="btn btn-primary btn-full">Post Feedback Request</button>
        </form>
      `,
      onOpen: () => {
        document.getElementById('req-fb-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const prompt = document.getElementById('fb-prompt').value.trim();
          if (!prompt) return;
          const s = getSocialStore();
          s.feedbackRequests.unshift({
            id: uid('fbr'),
            ownerId: user.id,
            targetType,
            targetId,
            targetTitle,
            prompt,
            visibility: document.getElementById('fb-vis').value,
            createdAt: new Date().toISOString()
          });
          saveSocialStore(s);
          Modal.close();
          showToast('Feedback request published!', 'success');
          if (uiState.currentRoute === 'feedback') renderWorkspaceShell('feedback', user);
        });
      }
    });
  }

  function renderFeedbackView(container, user, ws) {
    const social = getSocialStore();
    const usersById = Object.fromEntries(getUsers().map((u) => [u.id, u]));
    const fTab = uiState.feedbackTab || 'studio';

    const permittedRequests = (social.feedbackRequests || []).filter((fr) => canViewerAccess(fr.ownerId, fr.visibility, user));
    const receivedFeedback = (social.feedbackItems || []).filter((fb) => fb.ownerId === user.id);
    const incomingQuestions = (social.questions || []).filter((q) => q.ownerId === user.id);
    const askedQuestions = (social.questions || []).filter((q) => q.authorId === user.id);

    container.innerHTML = `
      <div class="page-toolbar">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${fTab === 'studio' ? 'active' : ''}" data-ftab="studio">Feedback Studio (${permittedRequests.length})</button>
          <button type="button" class="pill-tab ${fTab === 'received' ? 'active' : ''}" data-ftab="received">Received Feedback (${receivedFeedback.length})</button>
          <button type="button" class="pill-tab ${fTab === 'qa' ? 'active' : ''}" data-ftab="qa">Ask the Creator Q&amp;A (${incomingQuestions.length})</button>
        </div>
        <button type="button" id="new-fb-request-btn" class="btn btn-primary btn-sm">+ Request Feedback</button>
      </div>

      ${fTab === 'studio' ? (
        permittedRequests.length ? `
          <div class="cards-grid-2">
            ${permittedRequests.map((fr) => {
              const owner = usersById[fr.ownerId];
              const count = (social.feedbackItems || []).filter((x) => x.requestId === fr.id).length;
              return `
                <div class="card">
                  <div class="flex-between mb-1"><span class="badge badge-violet">${escapeHtml(fr.targetType.toUpperCase())}</span><span class="badge badge-neutral">${count} Responses</span></div>
                  <h4>${escapeHtml(fr.targetTitle)}</h4>
                  <div class="text-muted text-sm mb-1">Requested by ${escapeHtml(owner ? owner.fullName : 'Student')} &bull; ${formatDate(fr.createdAt)}</div>
                  <p class="text-sm">${escapeHtml(fr.prompt)}</p>
                  ${fr.ownerId !== user.id ? `<button type="button" class="btn btn-outline btn-sm give-fb-btn" data-req-id="${escapeHtml(fr.id)}">Give Constructive Feedback</button>` : '<span class="text-muted text-sm">Your open feedback request</span>'}
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div class="empty-state"><div class="empty-state-icon">${ICONS.feedback}</div><h3>No open feedback requests</h3><p class="text-muted">Request peer feedback on your projects or curated portfolio.</p></div>`
      ) : fTab === 'received' ? (
        receivedFeedback.length ? `
          <div class="cards-grid-2">
            ${receivedFeedback.map((fb) => {
              const giver = usersById[fb.authorId];
              return `
                <div class="card">
                  <div class="flex-between mb-1"><strong>${escapeHtml(fb.targetTitle)}</strong><span class="badge ${fb.resolved ? 'badge-teal' : 'badge-achievements'}">${fb.resolved ? 'Addressed' : 'New'}</span></div>
                  <div class="text-muted text-sm mb-1">From ${escapeHtml(giver ? giver.fullName : 'Peer')} &bull; ${formatDate(fb.createdAt)}</div>
                  <p class="text-sm"><strong>Strengths:</strong> ${escapeHtml(fb.strengths)}</p>
                  <p class="text-sm"><strong>Suggestions:</strong> ${escapeHtml(fb.suggestions)}</p>
                  ${!fb.resolved ? `<button type="button" class="btn btn-outline btn-sm resolve-fb-btn" data-id="${escapeHtml(fb.id)}">Mark Addressed</button>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div class="empty-state"><h3>No feedback received yet</h3></div>`
      ) : `
        <div class="cards-grid-2">
          <div class="card">
            <h3 class="mb-2">Questions on Your Work (${incomingQuestions.length})</h3>
            ${incomingQuestions.length ? incomingQuestions.map((q) => {
              const asker = usersById[q.authorId];
              return `
                <div class="comment-item mb-2">
                  <div class="flex-between"><strong>${escapeHtml(q.targetTitle)}</strong><span class="text-muted" style="font-size:0.75rem;">${formatDate(q.createdAt)}</span></div>
                  <p class="text-sm" style="margin:0.3rem 0;"><strong>${escapeHtml(asker ? asker.fullName : 'Student')}:</strong> ${escapeHtml(q.question)}</p>
                  ${q.answer
                    ? `<p class="text-sm" style="color:var(--dim-creation); margin:0;"><strong>Your Answer:</strong> ${escapeHtml(q.answer)}</p>`
                    : `<div class="flex-center mt-1"><input type="text" class="form-control answer-q-input" id="ans-${escapeHtml(q.id)}" placeholder="Write your answer..." style="flex:1;" /><button type="button" class="btn btn-primary btn-sm answer-q-btn" data-qid="${escapeHtml(q.id)}">Answer</button></div>`}
                </div>
              `;
            }).join('') : '<p class="text-muted text-sm">No questions asked on your projects or resources yet.</p>'}
          </div>
          <div class="card">
            <h3 class="mb-2">Questions You Asked (${askedQuestions.length})</h3>
            ${askedQuestions.length ? askedQuestions.map((q) => {
              const creator = usersById[q.ownerId];
              return `
                <div class="comment-item mb-2">
                  <strong>${escapeHtml(q.targetTitle)}</strong>
                  <div class="text-muted text-sm">To ${escapeHtml(creator ? creator.fullName : 'Creator')}</div>
                  <p class="text-sm" style="margin:0.3rem 0;">${escapeHtml(q.question)}</p>
                  ${q.answer ? `<p class="text-sm" style="color:var(--dim-creation); margin:0;"><strong>Answer:</strong> ${escapeHtml(q.answer)}</p>` : '<span class="badge badge-neutral">Awaiting answer</span>'}
                </div>
              `;
            }).join('') : '<p class="text-muted text-sm">Use "Ask Creator" on any published project or resource in Explore.</p>'}
          </div>
        </div>
      `}
    `;

    container.querySelectorAll('[data-ftab]').forEach((b) => b.addEventListener('click', () => {
      uiState.feedbackTab = b.dataset.ftab;
      renderFeedbackView(container, user, ws);
    }));

    document.getElementById('new-fb-request-btn').addEventListener('click', () => {
      const items = [
        { type: 'portfolio', id: 'portfolio', title: `${ws.profile.fullName}'s Portfolio` },
        ...(ws.projects || []).map((p) => ({ type: 'project', id: p.id, title: p.title }))
      ];
      Modal.open({
        title: 'Choose Project or Portfolio for Feedback',
        bodyHtml: `
          <form id="pick-fb-target">
            <div class="form-group"><label class="form-label" for="fb-target-sel">Target</label><select id="fb-target-sel" class="form-control">${items.map((it) => `<option value="${escapeHtml(it.type)}::${escapeHtml(it.id)}::${escapeHtml(it.title)}">${escapeHtml(it.type.toUpperCase())}: ${escapeHtml(it.title)}</option>`).join('')}</select></div>
            <button type="submit" class="btn btn-primary btn-full">Continue</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('pick-fb-target').addEventListener('submit', (e) => {
            e.preventDefault();
            const [t, id, ttl] = document.getElementById('fb-target-sel').value.split('::');
            openRequestFeedbackModal(user, t, id, ttl);
          });
        }
      });
    });

    container.querySelectorAll('.give-fb-btn').forEach((btn) => btn.addEventListener('click', () => {
      const fr = permittedRequests.find((x) => x.id === btn.dataset.reqId);
      if (!fr) return;
      Modal.open({
        title: `Give Feedback on "${fr.targetTitle}"`,
        bodyHtml: `
          <form id="submit-fb-form">
            <div class="form-group"><label class="form-label" for="fb-str">Strengths *</label><textarea id="fb-str" class="form-control" required placeholder="What works well?"></textarea></div>
            <div class="form-group"><label class="form-label" for="fb-sug">Constructive Suggestions *</label><textarea id="fb-sug" class="form-control" required placeholder="What could make it even clearer or stronger?"></textarea></div>
            <button type="submit" class="btn btn-primary btn-full">Submit Feedback</button>
          </form>
        `,
        onOpen: () => {
          document.getElementById('submit-fb-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const strengths = document.getElementById('fb-str').value.trim();
            const suggestions = document.getElementById('fb-sug').value.trim();
            if (!strengths || !suggestions) return;
            const s = getSocialStore();
            s.feedbackItems.unshift({
              id: uid('fb'),
              requestId: fr.id,
              targetType: fr.targetType,
              targetId: fr.targetId,
              targetTitle: fr.targetTitle,
              ownerId: fr.ownerId,
              authorId: user.id,
              strengths,
              suggestions,
              resolved: false,
              createdAt: new Date().toISOString()
            });
            saveSocialStore(s);

            pushNotification({
              recipientId: fr.ownerId,
              actorId: user.id,
              type: 'feedback',
              title: 'Feedback Received',
              message: `${user.fullName} submitted feedback on "${fr.targetTitle}".`,
              targetRoute: 'feedback',
              targetOwnerId: fr.ownerId,
              prefKey: 'notifyFeedback'
            });
            Modal.close();
            showToast('Feedback sent!', 'success');
            renderFeedbackView(container, user, ws);
          });
        }
      });
    }));

    container.querySelectorAll('.resolve-fb-btn').forEach((btn) => btn.addEventListener('click', () => {
      const s = getSocialStore();
      const fb = (s.feedbackItems || []).find((x) => x.id === btn.dataset.id);
      if (fb) fb.resolved = true;
      saveSocialStore(s);
      renderFeedbackView(container, user, ws);
    }));

    container.querySelectorAll('.answer-q-btn').forEach((btn) => btn.addEventListener('click', () => {
      const qid = btn.dataset.qid;
      const ans = document.getElementById(`ans-${qid}`).value.trim();
      if (!ans) return;
      const s = getSocialStore();
      const q = (s.questions || []).find((x) => x.id === qid);
      if (q) {
        q.answer = ans;
        q.answeredAt = new Date().toISOString();
        saveSocialStore(s);
        pushNotification({
          recipientId: q.authorId,
          actorId: user.id,
          type: 'question_answered',
          title: 'Creator Answered Your Question',
          message: `${user.fullName} answered your question on "${q.targetTitle}".`,
          targetRoute: 'feedback',
          targetKey: q.targetKey,
          targetOwnerId: q.authorId,
          prefKey: 'notifyQuestions'
        });
      }
      showToast('Answer posted!', 'success');
      renderFeedbackView(container, user, ws);
    }));
  }

  /* ------------------------------------------------------------------------
     17. Settings View — Exactly 8 Main Categories (Part 9)
     ------------------------------------------------------------------------ */
  function renderSettingsView(container, user, ws, metrics) {
    const s = ws.settings || {};
    const social = getSocialStore();
    const cat = uiState.settingsTab || 'account';
    const categories = [
      ['account', '1. Account'],
      ['privacy', '2. Privacy & Safety'],
      ['notifications', '3. Notifications'],
      ['engagement', '4. Engagement'],
      ['appearance', '5. Appearance'],
      ['security', '6. Security'],
      ['data', '7. Data & Storage'],
      ['support', '8. Preferences & Support']
    ];

    const myBlocked = (social.blocks || []).filter((b) => b.blockerId === user.id);
    const usersById = Object.fromEntries(getUsers().map((u) => [u.id, u]));

    let panelHtml = '';
    if (cat === 'account') {
      panelHtml = `
        <div class="card">
          <h3>Account Information</h3>
          <p class="text-muted text-sm">Account Type: <span class="badge badge-violet">${user.accountType === 'recruiter' ? 'Recruiter' : 'College Student'}</span> &bull; Front-end browser persistence.</p>
          <form id="set-account-form">
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="set-fullname">Full Name *</label><input id="set-fullname" class="form-control" required value="${escapeHtml(ws.profile.fullName)}" /></div>
              <div class="form-group"><label class="form-label" for="set-username">Username</label><input id="set-username" class="form-control" value="${escapeHtml(user.username || ws.profile.username || '')}" /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="set-email">Email Address *</label><input id="set-email" type="email" class="form-control" required value="${escapeHtml(user.email)}" /></div>
              <div class="form-group"><label class="form-label" for="set-photo">Profile Photo (max 2 MB)</label><input id="set-photo" type="file" accept="image/*" class="form-control" /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label" for="set-inst">${user.accountType === 'recruiter' ? 'Company' : 'College / University'}</label><input id="set-inst" class="form-control" value="${escapeHtml(user.accountType === 'recruiter' ? (ws.profile.company || '') : (ws.profile.institution || ''))}" /></div>
              <div class="form-group"><label class="form-label" for="set-dept">${user.accountType === 'recruiter' ? 'Hiring Role' : 'Department / Major'}</label><input id="set-dept" class="form-control" value="${escapeHtml(user.accountType === 'recruiter' ? (ws.profile.recruiterRole || '') : (ws.profile.major || ''))}" /></div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Save Account Information</button>
          </form>
        </div>
      `;
    } else if (cat === 'privacy') {
      panelHtml = `
        <div class="card mb-2">
          <h3>Privacy &amp; Safety</h3>
          <p class="text-muted text-sm">Vault files always remain private (Only Me). Manage your profile visibility, default new-item visibility, blocked users, and reports.</p>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="set-profile-vis">Profile Visibility</label>
              <select id="set-profile-vis" class="form-control">
                ${VISIBILITY_OPTIONS.map((o) => `<option value="${o.value}" ${normalizeVisibility(ws.profile.visibility) === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="set-default-vis">Default Visibility for New Content</label>
              <select id="set-default-vis" class="form-control">
                ${VISIBILITY_OPTIONS.map((o) => `<option value="${o.value}" ${(s.defaultContentVisibility || 'only_me') === o.value ? 'selected' : ''}>${o.label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="flex-center">
            <a href="#profile" class="btn btn-outline btn-sm">Open Privacy Preview</a>
            <button type="button" id="make-all-private-btn" class="btn btn-outline btn-sm">Set All Content to Only Me</button>
          </div>
        </div>
        <div class="card">
          <h3>Blocked Users (${myBlocked.length}) &amp; Safety Reports</h3>
          ${myBlocked.length ? myBlocked.map((b) => {
            const bu = usersById[b.blockedId];
            return `<div class="activity-row"><span><strong>${escapeHtml(bu ? bu.fullName : 'User')}</strong></span><button type="button" class="btn btn-outline btn-sm unblock-user-btn" data-uid="${escapeHtml(b.blockedId)}">Unblock</button></div>`;
          }).join('') : '<p class="text-muted text-sm">You have not blocked any users.</p>'}
          <p class="text-muted text-sm mt-2" style="margin-bottom:0;">Submitted safety reports: ${(social.reports || []).filter((r) => r.reporterId === user.id).length}</p>
        </div>
      `;
    } else if (cat === 'notifications') {
      const notifToggles = [
        ['notifyLikes', 'Likes and reactions'],
        ['notifyComments', 'Comments and replies'],
        ['notifyFollowers', 'New followers'],
        ['notifyConnections', 'Connection requests & acceptances'],
        ['notifyCollab', 'Collaboration invitations & updates'],
        ['notifyCircles', 'Study Circle activity'],
        ['notifyQuestions', 'Ask the Creator questions & answers'],
        ['notifyFeedback', 'Feedback received'],
        ['notifyAcademicReminders', 'Academic planner reminders']
      ];
      panelHtml = `
        <div class="card">
          <h3>Notification Preferences</h3>
          <p class="text-muted text-sm">Control which events generate notifications in Activity &amp; Notifications.</p>
          ${notifToggles.map(([key, label]) => `
            <div class="form-group" style="margin-bottom:0.65rem;">
              <label class="checkbox-inline"><input type="checkbox" class="set-pref-check" data-pref-key="${key}" ${s[key] !== false ? 'checked' : ''} /><span>${label}</span></label>
            </div>
          `).join('')}
        </div>
      `;
    } else if (cat === 'engagement') {
      const engToggles = [
        ['showLikeCounts', 'Show like and reaction counts on my published content'],
        ['showCommentCounts', 'Show comment counts on my published content'],
        ['showReactionDetails', 'Show reaction breakdown details'],
        ['allowComments', 'Allow comments and replies on my permitted content'],
        ['allowReactions', 'Allow likes and reactions on my permitted content']
      ];
      panelHtml = `
        <div class="card">
          <h3>Engagement Controls</h3>
          <p class="text-muted text-sm">Counts are visible by default, and you can hide counts without disabling engagement itself.</p>
          ${engToggles.map(([key, label]) => `
            <div class="form-group" style="margin-bottom:0.75rem;">
              <label class="checkbox-inline"><input type="checkbox" class="set-pref-check" data-pref-key="${key}" ${s[key] !== false ? 'checked' : ''} /><span>${label}</span></label>
            </div>
          `).join('')}
        </div>
      `;
    } else if (cat === 'appearance') {
      panelHtml = `
        <div class="card">
          <h3>Appearance &amp; Swappable Themes</h3>
          <p class="text-muted text-sm">Choose one of GrowthSpace's five themes and adjust layout density or motion.</p>
          <div class="theme-grid" role="radiogroup" aria-label="Theme selection">
            ${THEMES.map((t) => {
              const isActive = (s.theme || 'classic') === t.id;
              return `
                <button type="button" class="theme-swatch-card ${isActive ? 'active' : ''}" data-theme-pick="${t.id}" aria-pressed="${isActive}">
                  <div class="theme-swatch-bar">${t.swatches.map((hex) => `<span style="background:${hex};"></span>`).join('')}</div>
                  <div class="theme-swatch-name">${escapeHtml(t.name)}</div>
                  <div class="theme-swatch-desc">${escapeHtml(t.desc)}</div>
                </button>
              `;
            }).join('')}
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="set-density">Card Density</label><select id="set-density" class="form-control"><option value="comfortable" ${s.density !== 'compact' ? 'selected' : ''}>Comfortable</option><option value="compact" ${s.density === 'compact' ? 'selected' : ''}>Compact</option></select></div>
            <div class="form-group"><label class="form-label" for="set-doc-view">Default Document View</label><select id="set-doc-view" class="form-control"><option value="grid" ${s.defaultDocView !== 'list' ? 'selected' : ''}>Grid View</option><option value="list" ${s.defaultDocView === 'list' ? 'selected' : ''}>List View</option></select></div>
          </div>
          <label class="checkbox-inline"><input type="checkbox" id="set-reduced-motion" ${s.reducedMotion ? 'checked' : ''} /><span>Reduce interface animations</span></label>
        </div>
      `;
    } else if (cat === 'security') {
      const sess = getSession();
      panelHtml = `
        <div class="card mb-2">
          <h3>Security &amp; Password</h3>
          <p class="text-muted text-sm"><strong>Demo Limitation:</strong> Passwords and sessions are stored locally in browser <code>localStorage</code> for demonstration only—not production cross-device authentication.</p>
          <form id="set-security-form">
            <div class="form-group"><label class="form-label" for="set-new-pass">New Demo Password (min. 6 characters)</label><input id="set-new-pass" type="password" class="form-control" minlength="6" required /></div>
            <button type="submit" class="btn btn-primary btn-sm">Update Password</button>
          </form>
        </div>
        <div class="card">
          <h3>Active Session</h3>
          <p class="text-sm">Signed in as <strong>${escapeHtml(user.email)}</strong> since ${sess ? formatDateTime(sess.loggedInAt) : 'now'} (this browser only).</p>
          <button type="button" class="btn btn-danger sign-out-trigger">Sign Out &amp; Refresh Website</button>
        </div>
      `;
    } else if (cat === 'data') {
      panelHtml = `
        <div class="card">
          <h3>Data &amp; Storage Management</h3>
          <p class="text-sm mb-1">Used: <strong>${formatBytes(metrics.usedBytes)}</strong> of <strong>500 MB</strong> demo capacity (${metrics.counts.docs} uploaded files in IndexedDB)</p>
          <div class="progress-track mb-2"><div class="progress-fill" style="width:${metrics.storagePct.toFixed(1)}%;"></div></div>
          <div class="flex-center">
            <a href="#vault" class="btn btn-outline btn-sm">Manage Vault Files</a>
            <button type="button" id="export-data-btn" class="btn btn-primary btn-sm">Export Workspace JSON</button>
            <button type="button" id="clear-sample-btn" class="btn btn-outline btn-sm">Remove Sample Records</button>
          </div>
        </div>
      `;
    } else {
      panelHtml = `
        <div class="card mb-2">
          <h3>Preferences &amp; Support</h3>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="set-lang">Language</label>
              <select id="set-lang" class="form-control">
                <option value="English" ${(s.language || 'English') === 'English' ? 'selected' : ''}>English</option>
                <option value="English (UK)" ${s.language === 'English (UK)' ? 'selected' : ''}>English (UK)</option>
              </select>
            </div>
            <div class="form-group" style="justify-content:flex-end;">
              <label class="checkbox-inline"><input type="checkbox" class="set-pref-check" data-pref-key="discoveryVisible" ${s.discoveryVisible !== false ? 'checked' : ''} /><span>Appear in People &amp; Student Discovery search</span></label>
            </div>
          </div>
        </div>
        <div class="card mb-2">
          <h3>Help &amp; Report a Problem</h3>
          <p class="text-muted text-sm">Vault files stay private by default. Use per-item visibility (Only Me / Followers / Connections / Everyone) on projects, achievements, notes, and milestones.</p>
          <form id="support-problem-form">
            <div class="form-group"><label class="form-label" for="sup-msg">Report a Bug or Problem</label><textarea id="sup-msg" class="form-control" required placeholder="Describe what happened..."></textarea></div>
            <button type="submit" class="btn btn-outline btn-sm">Log Problem Report</button>
          </form>
        </div>
        <div class="card">
          <h3>About, Terms &amp; Privacy Summary</h3>
          <p class="text-sm text-muted" style="margin:0;">GrowthSpace (Browser Demo). Structured records persist in <code>localStorage</code> and uploaded files persist in <code>IndexedDB</code>. No remote server synchronisation or external tracking is active.</p>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="settings-shell">
        <div class="card settings-nav" role="tablist" aria-label="Settings Categories">
          ${categories.map(([id, label]) => `
            <button type="button" class="settings-nav-btn ${cat === id ? 'active' : ''}" data-set-cat="${id}">${label}</button>
          `).join('')}
        </div>
        <div>${panelHtml}</div>
      </div>
    `;

    container.querySelectorAll('[data-set-cat]').forEach((btn) => btn.addEventListener('click', () => {
      uiState.settingsTab = btn.dataset.setCat;
      renderSettingsView(container, user, getWorkspace(user.id), metrics);
    }));

    const savePref = (key, val) => {
      updateWorkspace(user.id, (w) => {
        w.settings = w.settings || {};
        w.settings[key] = val;
        return w;
      });
      applyUserPreferences(getWorkspace(user.id));
      if (key === 'defaultDocView') uiState.docViewMode = val;
      showToast('Setting saved.', 'success');
    };

    container.querySelectorAll('.set-pref-check').forEach((chk) => chk.addEventListener('change', () => savePref(chk.dataset.prefKey, chk.checked)));

    if (cat === 'account') {
      let pendingPhoto = ws.profile.avatarDataUrl || '';
      const photoEl = document.getElementById('set-photo');
      if (photoEl) photoEl.addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f || f.size > 2 * 1024 * 1024) { if (f) showToast('Photo must be under 2 MB.', 'warning'); return; }
        const r = new FileReader();
        r.onload = () => { pendingPhoto = r.result; };
        r.readAsDataURL(f);
      });
      document.getElementById('set-account-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fullName = document.getElementById('set-fullname').value.trim();
        const username = document.getElementById('set-username').value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || user.username;
        const nextEmail = document.getElementById('set-email').value.trim().toLowerCase();
        const inst = document.getElementById('set-inst').value.trim();
        const dept = document.getElementById('set-dept').value.trim();
        const users = getUsers();
        if (users.some((u) => u.id !== user.id && u.email.toLowerCase() === nextEmail)) { showToast('Email already in use.', 'error'); return; }
        const target = users.find((u) => u.id === user.id);
        if (target) { target.fullName = fullName; target.username = username; target.email = nextEmail; saveUsers(users); writeJSON(STORAGE_KEYS.SESSION, { userId: target.id, email: target.email, loggedInAt: new Date().toISOString() }); }
        updateWorkspace(user.id, (w) => {
          w.profile.fullName = fullName;
          w.profile.username = username;
          w.profile.avatarDataUrl = pendingPhoto;
          if (user.accountType === 'recruiter') { w.profile.company = inst; w.profile.recruiterRole = dept; }
          else { w.profile.institution = inst; w.profile.major = dept; }
          return w;
        });
        showToast('Account settings updated!', 'success');
        renderWorkspaceShell('settings', getCurrentUser());
      });
    } else if (cat === 'privacy') {
      document.getElementById('set-profile-vis').addEventListener('change', (e) => {
        updateWorkspace(user.id, (w) => {
          w.profile.visibility = e.target.value;
          w.profile.isPublic = e.target.value !== 'only_me';
          w.profile.explicitPrivateProfile = e.target.value === 'only_me';
          return w;
        });
        showToast(`Profile visibility set to ${visibilityMeta(e.target.value).label}.`, 'success');
      });
      document.getElementById('set-default-vis').addEventListener('change', (e) => savePref('defaultContentVisibility', e.target.value));
      document.getElementById('make-all-private-btn').addEventListener('click', () => {
        Modal.confirm({
          title: 'Set All Records to Only Me',
          message: 'Hide your profile, achievements, resources, projects, and milestones from everyone else?',
          confirmLabel: 'Make Everything Only Me',
          danger: false,
          onConfirm: () => {
            updateWorkspace(user.id, (w) => {
              w.profile.visibility = 'only_me';
              w.profile.isPublic = false;
              w.profile.explicitPrivateProfile = true;
              w.achievements.forEach((a) => { a.visibility = 'only_me'; });
              w.resources.forEach((r) => { r.visibility = 'only_me'; });
              w.projects.forEach((p) => { p.visibility = 'only_me'; });
              w.milestones.forEach((m) => { m.visibility = 'only_me'; });
              return w;
            });
            showToast('Everything is now set to Only Me.', 'success');
            renderWorkspaceShell('settings', user);
          }
        });
      });
      container.querySelectorAll('.unblock-user-btn').forEach((btn) => btn.addEventListener('click', () => {
        const sObj = getSocialStore();
        sObj.blocks = (sObj.blocks || []).filter((b) => !(b.blockerId === user.id && b.blockedId === btn.dataset.uid));
        saveSocialStore(sObj);
        showToast('User unblocked.');
        renderWorkspaceShell('settings', user);
      }));
    } else if (cat === 'appearance') {
      container.querySelectorAll('[data-theme-pick]').forEach((btn) => btn.addEventListener('click', () => {
        const themeId = btn.dataset.themePick;
        const themeObj = THEMES.find((t) => t.id === themeId);
        savePref('theme', themeId);
        container.querySelectorAll('[data-theme-pick]').forEach((el) => {
          const active = el.dataset.themePick === themeId;
          el.classList.toggle('active', active);
          el.setAttribute('aria-pressed', String(active));
        });
        showToast(`Theme switched to ${themeObj ? themeObj.name : themeId}.`, 'success');
      }));
      document.getElementById('set-density').addEventListener('change', (e) => savePref('density', e.target.value));
      document.getElementById('set-doc-view').addEventListener('change', (e) => savePref('defaultDocView', e.target.value));
      document.getElementById('set-reduced-motion').addEventListener('change', (e) => savePref('reducedMotion', e.target.checked));
    } else if (cat === 'security') {
      document.getElementById('set-security-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const np = document.getElementById('set-new-pass').value;
        if (np.length < 6) return;
        const users = getUsers();
        const target = users.find((u) => u.id === user.id);
        if (target) { target.password = np; saveUsers(users); }
        document.getElementById('set-new-pass').value = '';
        showToast('Demo password updated.', 'success');
      });
    } else if (cat === 'data') {
      document.getElementById('export-data-btn').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({ user, workspace: getWorkspace(user.id) }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `GrowthSpace_Export_${user.username || user.id}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Workspace JSON exported.', 'success');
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
    } else if (cat === 'support') {
      document.getElementById('set-lang').addEventListener('change', (e) => savePref('language', e.target.value));
      document.getElementById('support-problem-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const msg = document.getElementById('sup-msg').value.trim();
        if (!msg) return;
        const sObj = getSocialStore();
        sObj.supportTickets = sObj.supportTickets || [];
        sObj.supportTickets.unshift({ id: uid('sup'), userId: user.id, message: msg, createdAt: new Date().toISOString() });
        saveSocialStore(sObj);
        document.getElementById('sup-msg').value = '';
        showToast('Problem report logged locally. Thank you for the feedback!', 'success');
      });
    }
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
    ensureEnhancedDemoSeedData();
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
