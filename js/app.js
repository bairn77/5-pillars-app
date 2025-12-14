// =================================================================
// BAREFOOT COMMAND - 5 PILLARS (PLAYLIST MANAGER & CLOSE BUTTON)
// =================================================================

// BENS DEFAULT TASKS (THE "FILE")
const BENS_PLAYLISTS = [
    { title: "Morning Review", description: "Check calendar and emails.", points: 50, type: "jobs", playlist: "Morning Routine", isRepeatable: true },
    { title: "Workout", description: "30 Min Cardio.", points: 100, type: "self", playlist: "Morning Routine", isRepeatable: true },
    { title: "Weekly Report", description: "Submit status update.", points: 200, type: "jobs", playlist: "Work Tasks", isRepeatable: true }
];

let editingId = null;
let randomHighlightId = null; 
let currentTab = 'all'; 
let activeSnoozeId = null; 

// --- 1. DATA SYNC ---
function getSyncData(callback) {
    const data = {
        stfc_mission_data: JSON.parse(localStorage.getItem('stfc_mission_data')) || {},
        stfc_custom_missions: JSON.parse(localStorage.getItem('stfc_custom_missions')) || [],
        stfc_standard_edits: JSON.parse(localStorage.getItem('stfc_standard_edits')) || {},
        stfc_points_bank: JSON.parse(localStorage.getItem('stfc_points_bank')) || {total:0, self:0, family:0, community:0, jobs:0, businesses:0},
        stfc_hidden_ids: JSON.parse(localStorage.getItem('stfc_hidden_ids')) || [],
        stfc_theme: localStorage.getItem('stfc_theme') || 'default',
        stfc_notepad: localStorage.getItem('stfc_notepad') || '',
        stfc_mission_history: JSON.parse(localStorage.getItem('stfc_mission_history')) || {},
        stfc_snoozed: JSON.parse(localStorage.getItem('stfc_snoozed')) || {},
        stfc_active_playlists: JSON.parse(localStorage.getItem('stfc_active_playlists')) || ['default', 'Morning Routine', 'Work Tasks'],
        stfc_known_playlists: JSON.parse(localStorage.getItem('stfc_known_playlists')) || ['default'] // NEW: Track created lists
    };
    callback(data);
}

function updateSyncData(key, value, callback) {
    const valToSave = typeof value === 'string' ? value : JSON.stringify(value);
    localStorage.setItem(key, valToSave);
    if(callback) callback();
}

function updateSyncDataKey(storageKey, objKey, val) {
    let obj = JSON.parse(localStorage.getItem(storageKey)) || {};
    obj[objKey] = val;
    localStorage.setItem(storageKey, JSON.stringify(obj));
}

// --- 2. CLASSIFICATION ---
function classifyMission(mission) {
    const title = (mission.title || "").toUpperCase();
    if (title.includes("CHURCH") || title.includes("NET:") || title.includes("SOCIAL:")) return 'community';
    if (title.includes("SALES:") || title.includes("WORK:")) return 'jobs';
    if (title.includes("GRANT:") || title.includes("LLC:") || title.includes("STRATEGY:") || title.includes("VO:") || title.includes("FSA:") || title.includes("BUSINESS") || title.includes("PROJECT")) return 'businesses';
    if (title.includes("HOUSE:") || title.includes("FARM:") || title.includes("MAINTENANCE:") || title.includes("FAMILY:") || title.includes("GARDEN")) return 'family';
    if (title.includes("HEALTH:") || title.includes("READ:") || title.includes("LEARN:") || title.includes("WRITING:") || title.includes("HABIT")) return 'self';
    return mission.type || 'self';
}

// --- 3. INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    
    // Inject Snooze if missing
    if (!document.getElementById('stfc-snooze-modal')) {
        const div = document.createElement('div');
        div.id = 'stfc-snooze-modal';
        div.style.cssText = "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); z-index:9999; justify-content:center; align-items:center;";
        div.innerHTML = `
            <div class="stfc-snooze-box" style="background:#111; border:2px solid #4a6fa5; padding:20px; width:80%; max-width:300px; border-radius:10px; text-align:center;">
                <div style="color:#d4af37; font-weight:bold; margin-bottom:15px; font-size:18px;">SNOOZE MISSION</div>
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <button class="stfc-snooze-btn" data-time="1" style="padding:12px; font-weight:bold; background:#222; color:#eee; border:1px solid #444;">1 Hour</button>
                    <button class="stfc-snooze-btn" data-time="4" style="padding:12px; font-weight:bold; background:#222; color:#eee; border:1px solid #444;">4 Hours</button>
                    <button class="stfc-snooze-btn" data-time="24" style="padding:12px; font-weight:bold; background:#222; color:#eee; border:1px solid #444;">Tomorrow</button>
                    <button class="stfc-snooze-btn" data-time="48" style="padding:12px; font-weight:bold; background:#222; color:#eee; border:1px solid #444;">2 Days</button>
                    <button class="stfc-snooze-btn" data-time="168" style="padding:12px; font-weight:bold; background:#222; color:#eee; border:1px solid #444;">1 Week</button>
                    <button class="stfc-snooze-btn" data-time="cancel" style="padding:12px; font-weight:bold; background:transparent; color:#d9534f; border:1px solid #d9534f; margin-top:10px;">Cancel</button>
                </div>
            </div>`;
        document.body.appendChild(div);
    }

    const attach = (id, event, func) => { const el = document.getElementById(id); if(el) el.addEventListener(event, func); };

    const savedTheme = localStorage.getItem('stfc_theme') || 'default';
    applyTheme(savedTheme);
    const themeSelect = document.getElementById('stfc-theme-select');
    if(themeSelect) { themeSelect.value = savedTheme; themeSelect.addEventListener('change', (e) => { applyTheme(e.target.value); updateSyncData('stfc_theme', e.target.value); }); }

    const notepad = document.getElementById('stfc-notepad-input');
    if(notepad) { notepad.value = localStorage.getItem('stfc_notepad') || ''; notepad.addEventListener('input', () => { localStorage.setItem('stfc_notepad', notepad.value); }); }

    // TABS
    document.querySelectorAll('.stfc-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.stfc-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentTab = tab.getAttribute('data-tab');
            ['stfc-add-panel', 'stfc-history-panel', 'stfc-stats-panel', 'stfc-notepad-area', 'stfc-list-container'].forEach(id => { const el = document.getElementById(id); if(el) el.style.display = 'none'; });
            if (currentTab === 'notepad') document.getElementById('stfc-notepad-area').style.display = 'flex';
            else { document.getElementById('stfc-list-container').style.display = 'block'; loadMissions(); }
        });
    });

    // NAVIGATION
    attach('stfc-add-btn', 'click', () => {
        const panel = document.getElementById('stfc-add-panel');
        if (panel && panel.style.display === 'flex') {
            panel.style.display = 'none'; resetForm();
            if(currentTab === 'notepad') document.getElementById('stfc-notepad-area').style.display = 'flex';
            else document.getElementById('stfc-list-container').style.display = 'block';
        } else {
            resetForm();
            panel.style.display = 'flex';
            document.getElementById('stfc-list-container').style.display = 'none';
            document.getElementById('stfc-notepad-area').style.display = 'none';
            document.getElementById('stfc-history-panel').style.display = 'none';
            document.getElementById('stfc-stats-panel').style.display = 'none';
            updatePlaylistSelect(); // REFRESH DROPDOWN
        }
    });
    attach('stfc-cancel-btn', 'click', () => { resetForm(); document.getElementById('stfc-add-panel').style.display = 'none'; if(currentTab==='notepad') document.getElementById('stfc-notepad-area').style.display='flex'; else document.getElementById('stfc-list-container').style.display='block'; });
    
    // MENU OPEN / CLOSE
    attach('stfc-menu-toggle', 'click', () => { 
        document.getElementById('stfc-hamburger-menu').classList.toggle('show'); 
        renderPlaylistMenu(); 
    });
    attach('stfc-menu-close-btn', 'click', () => {
        document.getElementById('stfc-hamburger-menu').classList.remove('show');
    });

    // PLAYLIST CREATION
    attach('stfc-create-playlist-btn', 'click', () => {
        const input = document.getElementById('stfc-new-playlist-input');
        const name = input.value.trim();
        if(name) {
            getSyncData((data) => {
                let known = data.stfc_known_playlists || ['default'];
                let active = data.stfc_active_playlists || ['default'];
                if(!known.includes(name)) {
                    known.push(name);
                    active.push(name); // Auto-activate
                    updateSyncData('stfc_known_playlists', known, () => {
                        updateSyncData('stfc_active_playlists', active, () => {
                            input.value = '';
                            renderPlaylistMenu();
                            loadMissions();
                        });
                    });
                }
            });
        }
    });

    // STATS
    attach('stfc-stats-btn', 'click', showStats);
    attach('stfc-stats-close', 'click', () => { document.getElementById('stfc-stats-panel').style.display = 'none'; document.getElementById('stfc-list-container').style.display = 'block'; });

    // HISTORY
    attach('stfc-history-btn', 'click', showHistory);
    attach('stfc-history-close', 'click', () => { document.getElementById('stfc-history-panel').style.display = 'none'; document.getElementById('stfc-list-container').style.display = 'block'; });

    // ACTIONS
    attach('stfc-save-btn', 'click', () => handleSave(false));
    attach('stfc-save-accept-btn', 'click', () => handleSave(true));
    attach('stfc-reset-btn', 'click', () => { if(confirm("Reset daily progress?")) { localStorage.removeItem('stfc_mission_data'); randomHighlightId = null; loadMissions(); } });
    attach('stfc-factory-btn', 'click', () => { if(confirm("DANGER: Factory Reset?")) { localStorage.clear(); location.reload(); } });
    attach('stfc-backup-btn', 'click', doBackup);
    attach('stfc-restore-btn', 'click', () => document.getElementById('stfc-file-input').click());
    const fileIn = document.getElementById('stfc-file-input'); if(fileIn) fileIn.addEventListener('change', doRestore);

    attach('stfc-random-btn', 'click', () => {
        if(currentTab === 'notepad') return;
        getAndFilterMissions((missions, savedData, snoozed, bank, activePlaylists) => {
            const available = missions.filter(m => { 
                const pList = m.playlist || 'default';
                if (!activePlaylists.includes(pList)) return false; 
                if (snoozed[m.id] && snoozed[m.id] > Date.now()) return false;
                return (savedData[m.id] || 'start') === 'start' && isMissionAvailableNow(m); 
            });
            if(available.length > 0) {
                randomHighlightId = available[Math.floor(Math.random() * available.length)].id;
                loadMissions();
                const c = document.getElementById('stfc-list-container'); if(c) c.scrollTop = 0;
            } else { alert("No active missions available in current Playlists."); }
        });
    });

    const recSelect = document.getElementById('new-recurrence');
    if(recSelect) {
        recSelect.addEventListener('change', (e) => {
            ['input-date-one', 'input-date-weekly', 'input-date-monthly', 'input-date-annual'].forEach(id => document.getElementById(id).style.display = 'none');
            const map = { 'none': 'input-date-one', 'weekly': 'input-date-weekly', 'monthly': 'input-date-monthly', 'annual': 'input-date-annual' };
            const target = document.getElementById(map[e.target.value]);
            if(target) target.style.display = 'flex';
        });
    }

    document.querySelectorAll('.stfc-day-btn').forEach(btn => btn.addEventListener('click', function() { this.classList.toggle('selected'); }));
    document.querySelectorAll('.stfc-snooze-btn').forEach(btn => btn.addEventListener('click', (e) => { e.stopPropagation(); handleSnoozeOption(btn.dataset.time); }));

    loadMissions(); 
});

function applyTheme(themeName) {
    const modal = document.getElementById('stfc-mission-modal');
    if (!modal) return;
    modal.classList.remove('theme-secret', 'theme-jumanji', 'theme-neon', 'theme-amber', 'theme-blueprint', 'theme-paper', 'theme-vampire');
    if (themeName !== 'default') modal.classList.add('theme-' + themeName);
}

function handleSnoozeOption(timeCode) {
    const modal = document.getElementById('stfc-snooze-modal');
    if (!timeCode || timeCode === 'cancel') { modal.style.display = 'none'; return; }
    const ms = parseInt(timeCode) * 60 * 60 * 1000;
    updateSyncDataKey('stfc_snoozed', activeSnoozeId, Date.now() + ms);
    modal.style.display = 'none';
    loadMissions();
}

function handleSave(autoAccept) {
    const titleEl = document.getElementById('new-title'); const descEl = document.getElementById('new-desc'); const pointsEl = document.getElementById('new-points'); const typeEl = document.getElementById('new-type');
    const playlistEl = document.getElementById('new-playlist-select'); // UPDATED TO SELECT
    
    if(!titleEl || !pointsEl) return;
    if(!titleEl.value || !pointsEl.value) { alert("Title & Points required."); return; }

    const recType = document.getElementById('new-recurrence').value;
    let specDate = '', monthDay = null, annMonth = null, annDay = null, selDays = [];
    if (recType === 'none') specDate = document.getElementById('new-specific-date').value;
    if (recType === 'weekly') document.querySelectorAll('.stfc-day-btn.selected').forEach(b => selDays.push(parseInt(b.dataset.day)));
    if (recType === 'monthly') monthDay = parseInt(document.getElementById('new-monthly-day').value) || null;
    if (recType === 'annual') { annMonth = parseInt(document.getElementById('new-annual-month').value); annDay = parseInt(document.getElementById('new-annual-day').value) || null; }

    getSyncData((data) => {
        const customMissions = data.stfc_custom_missions || []; const standardEdits = data.stfc_standard_edits || {};
        const missionData = { 
            title: titleEl.value, 
            description: descEl.value, 
            points: parseInt(pointsEl.value), 
            type: typeEl.value, 
            playlist: playlistEl.value || 'default', 
            isRepeatable: document.getElementById('new-repeat').checked, 
            days: selDays, specificDate: specDate, monthlyDay: monthDay, annualMonth: annMonth, annualDay: annDay, startTime: document.getElementById('new-start-time').value, endTime: document.getElementById('new-end-time').value 
        };
        let finalId;
        if (editingId) { finalId = editingId; const idx = customMissions.findIndex(m => m.id === editingId); if(idx !== -1) { Object.assign(customMissions[idx], missionData); updateSyncData('stfc_custom_missions', customMissions); } else { standardEdits[editingId] = missionData; updateSyncData('stfc_standard_edits', standardEdits); } } 
        else { missionData.id = Date.now(); finalId = missionData.id; missionData.isCustom = true; customMissions.push(missionData); updateSyncData('stfc_custom_missions', customMissions); }
        if (autoAccept) updateSyncDataKey('stfc_mission_data', finalId, 'active');
        resetForm(); document.getElementById('stfc-add-panel').style.display = 'none'; document.getElementById('stfc-list-container').style.display = 'block'; loadMissions();
    });
}

function resetForm() {
    editingId = null;
    const inputs = ['new-title', 'new-desc', 'new-specific-date', 'new-monthly-day', 'new-annual-day', 'new-start-time', 'new-end-time'];
    inputs.forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
    document.getElementById('new-points').value = '100'; document.getElementById('new-recurrence').value = 'none'; document.getElementById('new-repeat').checked = false;
    ['input-date-weekly', 'input-date-monthly', 'input-date-annual'].forEach(id => document.getElementById(id).style.display = 'none');
    document.getElementById('input-date-one').style.display = 'flex';
    document.querySelectorAll('.stfc-day-btn').forEach(btn => btn.classList.remove('selected'));
    document.getElementById('stfc-save-btn').innerText = "SAVE";
    updatePlaylistSelect(); // Ensure dropdown is fresh
}

function updatePlaylistSelect() {
    const sel = document.getElementById('new-playlist-select');
    getSyncData((data) => {
        const known = data.stfc_known_playlists || ['default'];
        sel.innerHTML = '';
        known.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p;
            opt.innerText = p;
            sel.appendChild(opt);
        });
    });
}

function getAndFilterMissions(callback) {
    getSyncData((data) => {
        const savedData = data.stfc_mission_data || {};
        const customMissions = data.stfc_custom_missions || [];
        const standardEdits = data.stfc_standard_edits || {};
        const hiddenIds = data.stfc_hidden_ids || [];
        
        let allMissions = [...customMissions].filter(m => !hiddenIds.includes(m.id));
        allMissions.forEach(m => { 
            if(standardEdits[m.id]) Object.assign(m, standardEdits[m.id]);
            m.type = classifyMission(m);
        });
        
        callback(allMissions, savedData, data.stfc_snoozed || {}, data.stfc_points_bank, data.stfc_active_playlists || ['default']);
    });
}

function loadMissions() {
    const listContainer = document.getElementById('stfc-list-container');
    if(!listContainer || currentTab === 'notepad') return; 
    listContainer.innerHTML = '<div style="text-align:center; padding:20px; opacity:0.5;">Loading...</div>';

    getAndFilterMissions((allMissions, savedData, snoozed, bank, activePlaylists) => {
        // DYNAMIC SORTING OF TABS
        const scores = { self: bank.self||0, family: bank.family||0, community: bank.community||0, jobs: bank.jobs||0, businesses: bank.businesses||0 };
        const tabs = [ { id:'tab-self', s:scores.self }, { id:'tab-family', s:scores.family }, { id:'tab-community', s:scores.community }, { id:'tab-jobs', s:scores.jobs }, { id:'tab-businesses', s:scores.businesses } ];
        tabs.sort((a,b) => a.s - b.s);
        document.getElementById('tab-all').style.order = 0;
        tabs.forEach((t,i) => document.getElementById(t.id).style.order = i+1);
        document.getElementById('tab-schedule').style.order = 6; document.getElementById('tab-notepad').style.order = 7;

        document.getElementById('score-all').innerText = bank.total;
        document.getElementById('score-self').innerText = bank.self;
        document.getElementById('score-fam').innerText = bank.family;
        document.getElementById('score-com').innerText = bank.community;
        document.getElementById('score-job').innerText = bank.jobs;
        document.getElementById('score-biz').innerText = bank.businesses;

        const now = Date.now();
        const visibleMissions = allMissions.filter(m => {
            // PLAYLIST FILTER
            const pList = m.playlist || 'default';
            if (!activePlaylists.includes(pList)) return false;

            if (snoozed[m.id] && snoozed[m.id] > now) return false;
            const state = savedData[m.id] || 'start';
            if (state === 'complete') return false; 

            if (currentTab === 'schedule') return hasSchedule(m) && isMissionAvailableNow(m);
            if (currentTab !== 'all') return m.type === currentTab;
            
            if (state === 'active' || m.id === randomHighlightId) return true; 
            return false;
        });

        visibleMissions.sort((a, b) => {
            if (a.id === randomHighlightId) return -1; if (b.id === randomHighlightId) return 1;
            const stateA = savedData[a.id] || 'start'; const stateB = savedData[b.id] || 'start';
            if (stateA === 'active' && stateB !== 'active') return -1; if (stateA !== 'active' && stateB === 'active') return 1;
            return (parseInt(b.points) || 0) - (parseInt(a.points) || 0);
        });

        listContainer.innerHTML = '';
        if(visibleMissions.length === 0) { listContainer.innerHTML = '<div style="text-align:center; padding:20px; opacity:0.5;">No active missions in current Playlists.</div>'; return; }

        const fragment = document.createDocumentFragment();
        visibleMissions.forEach(mission => fragment.appendChild(createCard(mission, savedData[mission.id])));
        listContainer.appendChild(fragment);
    });
}

function renderPlaylistMenu() {
    const container = document.getElementById('stfc-playlist-container');
    if (!container) return;
    
    getSyncData((data) => {
        // Combine Known with Used to ensure we see everything
        const known = new Set(data.stfc_known_playlists || ['default']);
        const active = data.stfc_active_playlists || ['default'];
        
        container.innerHTML = '';
        known.forEach(pName => {
            const isActive = active.includes(pName);
            const div = document.createElement('div');
            div.className = 'stfc-playlist-item';
            div.innerHTML = `
                <span class="stfc-playlist-label">${pName}</span>
                <div class="stfc-toggle ${isActive ? 'on' : ''}"></div>
            `;
            
            div.querySelector('.stfc-toggle').addEventListener('click', (e) => {
                e.stopPropagation();
                let newActive = [...active];
                if (isActive) newActive = newActive.filter(x => x !== pName);
                else newActive.push(pName);
                updateSyncData('stfc_active_playlists', newActive, () => {
                    renderPlaylistMenu(); 
                    loadMissions();
                });
            });
            container.appendChild(div);
        });
    });
}

function createCard(mission, savedState = 'start') {
    const style = getBucketStyle(mission.type);
    const card = document.createElement('div');
    card.className = 'stfc-mission-card';
    card.style.borderLeftColor = style.color;
    if(mission.id === randomHighlightId) card.classList.add('highlighted');

    let scheduleInfo = "";
    if(mission.annualDay) scheduleInfo = ` [ANNUAL: ${mission.annualMonth+1}/${mission.annualDay}]`;
    else if(mission.monthlyDay) scheduleInfo = ` [DAY ${mission.monthlyDay}]`;
    else if(mission.specificDate) scheduleInfo = ` [${mission.specificDate}]`;

    const flagClass = savedState === 'active' ? 'btn-flag active-mission' : 'btn-flag';
    const previewText = mission.description || "";

    card.innerHTML = `
        <div class="stfc-card-header"><span class="stfc-card-title" style="color:${style.color}">${mission.title}</span></div>
        <div class="stfc-card-preview">${previewText}</div>
        <div class="stfc-icon-row">
            <button class="stfc-icon-btn ${flagClass}" title="Accept/Start">🏁</button>
            <button class="stfc-icon-btn btn-check" title="Complete">✔</button>
            <button class="stfc-icon-btn btn-snooze" title="Snooze">💤</button>
            <button class="stfc-icon-btn btn-expand" title="Expand">⤢</button>
            <button class="stfc-icon-btn btn-admin stfc-duplicate-btn" style="margin-left:auto;">⧉</button>
            <button class="stfc-icon-btn btn-admin stfc-edit-btn">✎</button>
            <button class="stfc-icon-btn btn-admin btn-del stfc-delete-btn">✕</button>
        </div>
        <div class="stfc-card-details">
            <div class="stfc-card-desc">${mission.description}</div>
            <div class="stfc-card-meta" style="color:${style.color}">
                POINTS: ${mission.points} ${scheduleInfo} <br>
                <span style="opacity:0.5; font-size:10px;">PLAYLIST: ${mission.playlist || 'default'}</span>
            </div>
        </div>
    `;

    const flagBtn = card.querySelector('.btn-flag');
    const checkBtn = card.querySelector('.btn-check');
    const snoozeBtn = card.querySelector('.btn-snooze');
    const expandBtn = card.querySelector('.btn-expand');

    flagBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if(savedState === 'active') { alert("Mission is already active."); return; }
        updateSyncDataKey('stfc_mission_data', mission.id, 'active');
        loadMissions();
    });

    checkBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if(confirm(`Complete "${mission.title}" (+${mission.points} pts)?`)) {
            const pts = parseInt(mission.points) || 0;
            updateSyncDataKey('stfc_mission_history', mission.id, new Date().toISOString().split('T')[0]);
            addToBank(pts, mission.type);
            if (mission.isRepeatable) { alert(`+${pts} Pts Banked.`); updateSyncDataKey('stfc_mission_data', mission.id, 'start'); } 
            else { alert(`+${pts} Pts Secured.`); updateSyncDataKey('stfc_mission_data', mission.id, 'complete'); }
            loadMissions();
        }
    });

    snoozeBtn.addEventListener('click', (e) => { e.stopPropagation(); activeSnoozeId = mission.id; document.getElementById('stfc-snooze-modal').style.display = 'flex'; });
    expandBtn.addEventListener('click', (e) => { e.stopPropagation(); card.classList.toggle('expanded'); });
    card.querySelector('.stfc-duplicate-btn').addEventListener('click', (e) => { e.stopPropagation(); editingId = null; fillForm(mission, true); });
    card.querySelector('.stfc-edit-btn').addEventListener('click', (e) => { e.stopPropagation(); editingId = mission.id; fillForm(mission, false); });
    card.querySelector('.stfc-delete-btn').addEventListener('click', (e) => { e.stopPropagation(); if(confirm("Delete?")) handleDelete(mission); });

    return card;
}

function showStats() {
    document.getElementById('stfc-hamburger-menu').classList.remove('show');
    document.getElementById('stfc-list-container').style.display = 'none';
    document.getElementById('stfc-stats-panel').style.display = 'flex';
    const content = document.getElementById('stfc-stats-content');
    
    getSyncData((data) => {
        const bank = data.stfc_points_bank;
        const total = bank.total || 1; 
        const metrics = [
            { label: 'Self', val: bank.self, color: '#9b59b6' },
            { label: 'Family', val: bank.family, color: '#2ecc71' },
            { label: 'Community', val: bank.community, color: '#3498db' },
            { label: 'Jobs', val: bank.jobs, color: '#f1c40f' },
            { label: 'Projects', val: bank.businesses, color: '#e74c3c' }
        ];
        
        let html = '';
        metrics.forEach(m => {
            const pct = Math.round((m.val / total) * 100);
            html += `
                <div class="stfc-stat-row">
                    <div class="stfc-stat-label"><span style="color:${m.color}">${m.label}</span> <span>${pct}%</span></div>
                    <div class="stfc-stat-bar-bg"><div class="stfc-stat-bar-fill" style="width:${pct}%; background:${m.color};"></div></div>
                </div>
            `;
        });
        content.innerHTML = html;
    });
}

function fillForm(m, isCopy) {
    document.getElementById('new-title').value = m.title + (isCopy ? " (Copy)" : "");
    document.getElementById('new-desc').value = m.description;
    document.getElementById('new-points').value = m.points;
    document.getElementById('new-type').value = m.type; 
    document.getElementById('new-recurrence').value = 'none';
    
    if(m.days && m.days.length) {
        document.getElementById('new-recurrence').value = 'weekly';
        document.getElementById('input-date-weekly').style.display = 'flex';
        document.getElementById('input-date-one').style.display = 'none';
        document.querySelectorAll('.stfc-day-btn').forEach(b => {
            if(m.days.includes(parseInt(b.dataset.day))) b.classList.add('selected');
        });
    }

    document.getElementById('stfc-save-btn').innerText = isCopy ? "SAVE NEW" : "UPDATE";
    const panel = document.getElementById('stfc-add-panel');
    if(panel) panel.style.display = 'flex';
    document.getElementById('stfc-list-container').style.display = 'none';
    document.getElementById('stfc-notepad-area').style.display = 'none';
    document.getElementById('stfc-history-panel').style.display = 'none';
    
    // Ensure dropdown has options loaded
    updatePlaylistSelect();
    // After options load (they load fast via local), select correct one
    setTimeout(() => { document.getElementById('new-playlist-select').value = m.playlist || 'default'; }, 50);
    
    document.getElementById('stfc-mission-modal').scrollTo(0,0);
}

function handleDelete(mission) {
    if (mission.isCustom) { getSyncData((data) => { let c = data.stfc_custom_missions || []; c = c.filter(m => m.id !== mission.id); updateSyncData('stfc_custom_missions', c, loadMissions); }); } 
    else { getSyncData((data) => { let h = data.stfc_hidden_ids || []; h.push(mission.id); updateSyncData('stfc_hidden_ids', h, loadMissions); }); }
}

function addToBank(points, type) {
    let bank = JSON.parse(localStorage.getItem('stfc_points_bank')) || { total:0, self:0, family:0, community:0, jobs:0, businesses:0 };
    const pts = parseInt(points) || 0;
    bank.total += pts;
    if(bank[type] !== undefined) bank[type] += pts;
    localStorage.setItem('stfc_points_bank', JSON.stringify(bank));
}

function getBucketStyle(type) {
    switch(type) {
        case 'self': return { label: 'SELF', color: '#9b59b6' };
        case 'family': return { label: 'FAM', color: '#2ecc71' };
        case 'community': return { label: 'COM', color: '#3498db' };
        case 'jobs': return { label: 'JOB', color: '#f1c40f' };
        case 'businesses': return { label: 'PROJ', color: '#e74c3c' };
        default: return { label: '???', color: '#888' };
    }
}
function formatDateUS(isoDate) { if(!isoDate) return ""; const parts = isoDate.split('-'); if(parts.length !== 3) return isoDate; return `${parts[1]}-${parts[2]}-${parts[0]}`; }
function hasSchedule(m) { return (m.days && m.days.length > 0) || m.monthlyDay || m.specificDate || (m.annualDay) || m.startTime; }
function isMissionAvailableNow(m) {
    const today = new Date(); const currentDay = today.getDay(); const currentDt = today.getDate(); const currentMonth = today.getMonth();
    if (m.annualDay) { if (currentMonth === m.annualMonth && currentDt === m.annualDay) return true; return false; }
    if (m.days && m.days.length > 0 && !m.days.includes(currentDay)) return false;
    if (m.monthlyDay) { if (m.monthlyDay === currentDt) return true; return false; }
    if (m.specificDate) {
        const parts = m.specificDate.split('-');
        if (parts.length === 3) {
            const tDate = new Date(parseInt(parts[0]), parseInt(parts[1])-1, parseInt(parts[2]));
            const diff = (tDate - new Date(today.getFullYear(), today.getMonth(), today.getDate())) / (1000 * 60 * 60 * 24);
            if (diff >= -3 && diff <= 3) return true;
            return false;
        }
    }
    return true; 
}
function showHistory() {
    document.getElementById('stfc-hamburger-menu').classList.remove('show');
    document.getElementById('stfc-list-container').style.display = 'none';
    document.getElementById('stfc-history-panel').style.display = 'flex';
    const list = document.getElementById('stfc-history-list');
    list.innerHTML = 'Loading...';
    getAndFilterMissions((all, saved, snoozed, bank) => {
        getSyncData((data) => {
            const history = data.stfc_mission_history || {};
            const items = [];
            for (const [id, date] of Object.entries(history)) {
                const m = all.find(x => String(x.id) === String(id));
                if(m) items.push({ title: m.title, date: date, type: m.type });
            }
            items.sort((a,b) => new Date(b.date) - new Date(a.date));
            list.innerHTML = items.length ? '' : '<div style="text-align:center; padding:20px;">No logs.</div>';
            items.forEach(i => {
                const style = getBucketStyle(i.type);
                const row = document.createElement('div');
                row.className = 'stfc-history-item';
                row.innerHTML = `<div style="flex:1"><span style="color:${style.color}; border:1px solid ${style.color}; padding:2px 4px; border-radius:3px; font-size:10px; font-weight:bold; margin-right:5px;">${style.label}</span><b>${i.title}</b></div><div style="font-size:12px; opacity:0.7;">${formatDateUS(i.date)}</div>`;
                list.appendChild(row);
            });
        });
    });
}
function doBackup() { getSyncData((data) => { const jsonStr = JSON.stringify({ ...data, timestamp: new Date().toISOString() }, null, 2); try { const file = new File([jsonStr], "BarefootCommand_Backup.json", { type: "text/plain" }); if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'Backup' }).catch(() => fallbackClipboard(jsonStr)); } else { fallbackClipboard(jsonStr); } } catch (e) { fallbackClipboard(jsonStr); } }); }
function fallbackClipboard(text) { navigator.clipboard.writeText(text).then(() => alert("Copied to clipboard.")); }
function doRestore(e) { const file = e.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = (evt) => { const d = JSON.parse(evt.target.result); if(confirm("Restore data?")) { Object.keys(d).forEach(k => { if(k.startsWith('stfc_')) localStorage.setItem(k, typeof d[k] === 'string' ? d[k] : JSON.stringify(d[k])); }); location.reload(); } }; reader.readAsText(file); e.target.value = ''; }