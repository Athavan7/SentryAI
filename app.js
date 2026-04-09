/**
 * Main Application Logic
 * Manages state and UI interactions for SentryAI.
 */

let tickets = JSON.parse(localStorage.getItem('sentry_tickets')) || [];

// DOM Elements
const modalOverlay = document.getElementById('modalOverlay');
const openTicketModal = document.getElementById('openTicketModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const ticketForm = document.getElementById('ticketForm');
const ticketContainer = document.getElementById('ticketContainer');
const pulseToggle = document.getElementById('pulseToggle');
const loadCore = document.getElementById('loadCore');
const loadText = document.getElementById('loadText');
const searchInput = document.getElementById('searchInput');
const workspaceOverlay = document.getElementById('workspaceOverlay');
const closeWorkspace = document.getElementById('closeWorkspace');
const resolveBtn = document.getElementById('resolveBtn');
const workspaceDraft = document.getElementById('workspaceDraft');
const chatArea = document.getElementById('chatArea');
const discardWorkspace = document.getElementById('discardWorkspace');
const exportBtn = document.getElementById('exportBtn');
const mainNav = document.getElementById('mainNav');
const forecastChart = document.getElementById('forecastChart');
const wikiGrid = document.getElementById('wikiGrid');
const leaderboardList = document.getElementById('leaderboardList');
const views = document.querySelectorAll('.view-content');
const navItems = document.querySelectorAll('.nav-item');
const globalMap = document.getElementById('globalMap');

// Stats Elements
const statActive = document.getElementById('stat-active');
const statComplexity = document.getElementById('stat-complexity');
const statP0 = document.getElementById('stat-p0');

// Modal Logic
openTicketModal.addEventListener('click', () => {
    modalOverlay.style.display = 'flex';
});

const closeM = () => {
    modalOverlay.style.display = 'none';
    ticketForm.reset();
};

closeModal.addEventListener('click', closeM);
cancelBtn.addEventListener('click', closeM);

// Form Submission
ticketForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const description = document.getElementById('description').value;

    // Use the Triage Engine
    const analysis = triageTicket(description);
    
    const newTicket = {
        id: 'TKT-' + Math.floor(Math.random() * 9000 + 1000),
        email,
        description,
        ...analysis,
        status: 'Open'
    };

    tickets.unshift(newTicket);
    saveTickets();
    updateUI();
    closeM();
});

function saveTickets() {
    localStorage.setItem('sentry_tickets', JSON.stringify(tickets));
}

function updateUI() {
    const filteredTickets = filterTickets(tickets);
    renderTickets(filteredTickets);
    updateStats();
    renderChart();
    renderForecastingChart();
    updateLeaderboard();
    generateWiki();
    renderGlobalMap();
    
    // Re-initialize icons for new elements
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

// Multi-View Navigation
navItems.forEach(item => {
    item.addEventListener('click', () => {
        const viewId = item.getAttribute('data-view');
        switchView(viewId);
    });
});

function switchView(viewId) {
    views.forEach(v => v.style.display = 'none');
    const target = document.getElementById(`view-${viewId}`);
    if (target) target.style.display = 'block';
    
    navItems.forEach(n => n.classList.remove('active'));
    const navItem = document.querySelector(`[data-view="${viewId}"]`);
    if (navItem) navItem.classList.add('active');
    
    if (viewId === 'wiki') generateWiki();
    if (viewId === 'leaderboard') updateLeaderboard();
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function filterTickets(allTickets) {
    const query = (searchInput && searchInput.value) ? searchInput.value.toLowerCase() : "";
    if (!query) return allTickets;
    return allTickets.filter(t => 
        t.email.toLowerCase().includes(query) || 
        t.description.toLowerCase().includes(query) || 
        t.category.toLowerCase().includes(query) ||
        (t.sentiment && t.sentiment.toLowerCase().includes(query)) ||
        t.id.toLowerCase().includes(query)
    );
}

if (searchInput) {
    searchInput.addEventListener('input', () => {
        updateUI();
    });
}

function updateStats() {
    statActive.textContent = tickets.length;
    
    const p0Count = tickets.filter(t => t.priority === 'P0').length;
    if (statP0) statP0.textContent = p0Count;

    if (tickets.length > 0) {
        const highCount = tickets.filter(t => t.complexity === 'High').length;
        statComplexity.textContent = highCount > tickets.length / 2 ? 'High' : (highCount > 0 ? 'Medium' : 'Low');
    } else {
        statComplexity.textContent = 'N/A';
    }
}

function renderChart() {
    const chartEl = document.getElementById('priorityChart');
    if (!chartEl) return;
    if (tickets.length === 0) {
        chartEl.innerHTML = '<div style="font-size: 0.75rem; color: var(--text-secondary);">No data</div>';
        return;
    }

    const counts = { P0: 0, P1: 0, P2: 0, P3: 0 };
    tickets.forEach(t => counts[t.priority]++);

    const max = Math.max(...Object.values(counts));
    const colors = { P0: '#ef4444', P1: '#f59e0b', P2: '#3b82f6', P3: '#10b981' };

    let svg = `<svg viewBox="0 0 100 60" style="width: 100%; height: 100px;">`;
    let x = 10;
    Object.keys(counts).forEach(p => {
        const h = (counts[p] / (max || 1)) * 40;
        svg += `
            <rect x="${x}" y="${50 - h}" width="12" height="${h}" fill="${colors[p]}" rx="2" style="transition: all 0.5s ease;"></rect>
            <text x="${x + 6}" y="58" font-size="6" fill="var(--text-secondary)" text-anchor="middle">${p}</text>
            <text x="${x + 6}" y="${48 - h}" font-size="5" fill="white" text-anchor="middle">${counts[p]}</text>
        `;
        x += 20;
    });
    svg += `</svg>`;
    chartEl.innerHTML = svg;
}

function renderForecastingChart() {
    if (!forecastChart) return;
    const points = [40, 35, 45, 30, 50, 42, 48]; // Simulated time-series
    const width = 200;
    const height = 40;
    
    let path = `M 0,${height - points[0]}`;
    points.forEach((p, i) => {
        const x = (i / (points.length - 1)) * width;
        const y = height - p;
        path += ` L ${x},${y}`;
    });

    forecastChart.innerHTML = `
        <svg viewBox="0 0 ${width} ${height}" style="width: 100%; height: 100%;" preserveAspectRatio="none">
            <path d="${path}" fill="none" stroke="var(--accent-secondary)" stroke-width="2" />
            <path d="${path} L ${width},${height} L 0,${height} Z" fill="url(#grad-forecast)" opacity="0.1" />
            <defs>
                <linearGradient id="grad-forecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="var(--accent-secondary)" />
                    <stop offset="100%" stop-color="transparent" />
                </linearGradient>
            </defs>
        </svg>
    `;
}

function generateWiki() {
    if (!wikiGrid) return;
    const resolved = tickets.filter(t => t.status === 'Resolved');
    const clusters = {};
    
    resolved.forEach(t => {
        if (!clusters[t.category]) clusters[t.category] = [];
        clusters[t.category].push(t);
    });

    wikiGrid.innerHTML = Object.keys(clusters).map(cat => `
        <div class="glass wiki-card" style="padding: 1.5rem; border-radius: 16px; display: flex; flex-direction: column; gap: 1rem;">
            <div style="display: flex; align-items: center; gap: 0.75rem;">
                <i data-lucide="zap" size="20" style="color: var(--accent-secondary);"></i>
                <h4 style="margin: 0;">${cat}</h4>
            </div>
            <p style="font-size: 0.8rem; margin: 0;">${clusters[cat].length} entries resolved in this category.</p>
            <div style="font-size: 0.75rem; color: var(--text-secondary);">
                Key Insight: Common issue detected in description clusters.
            </div>
        </div>
    `).join('') || '<div style="grid-column: 1/-1; text-align: center; padding: 4rem; color: var(--text-secondary);">Resolve tickets to build knowledge base</div>';
}

function updateLeaderboard() {
    if (!leaderboardList) return;
    
    const performance = AGENTS.map(agent => {
        const agentTickets = tickets.filter(t => t.assignedAgent.id === agent.id);
        const resolved = agentTickets.filter(t => t.status === 'Resolved').length;
        const speed = agent.skills.speed;
        const sentimentScore = agentTickets.reduce((acc, t) => acc + (t.sentiment === 'Positive' ? 10 : (t.sentiment === 'Frustrated' ? -5 : 0)), 0);
        return { ...agent, resolved, score: (resolved * 10) + speed + sentimentScore };
    }).sort((a, b) => b.score - a.score);

    leaderboardList.innerHTML = performance.map((agent, i) => `
        <div class="glass animate-fade-in" style="padding: 1.25rem; border-radius: 16px; display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 1.5rem;">
                <div style="font-size: 1.5rem; font-weight: 700; width: 30px; text-align: center;" class="${i === 0 ? 'rank-gold' : (i === 1 ? 'rank-silver' : (i === 2 ? 'rank-bronze' : ''))}">
                    ${i + 1}
                </div>
                <div>
                    <div style="font-weight: 600;">${agent.name}</div>
                    <div style="font-size: 0.75rem; color: var(--text-secondary);">${agent.specialty}</div>
                </div>
            </div>
            <div style="display: flex; gap: 2rem; text-align: right;">
                <div>
                    <div class="stat-label">Resolved</div>
                    <div style="font-weight: 700;">${agent.resolved}</div>
                </div>
                <div>
                    <div class="stat-label">System Score</div>
                    <div style="font-weight: 700; color: var(--accent-primary);">${agent.score}</div>
                </div>
            </div>
        </div>
    `).join('');
}

function renderTickets(ticketsToRender = tickets) {
    if (!ticketContainer) return;
    const container = ticketsToRender;
    if (container.length === 0) {
        ticketContainer.innerHTML = `
            <div style="text-align: center; padding: 4rem; color: var(--text-secondary);">
                <i data-lucide="inbox" size="48" style="opacity: 0.2; margin-bottom: 1rem;"></i>
                <p>No matching tickets found.</p>
            </div>
        `;
        return;
    }

    ticketContainer.innerHTML = container.map(ticket => `
        <div class="ticket-card glass animate-fade-in" onclick="openWorkspace('${ticket.id}')">
            <div class="ticket-header">
                <div>
                    <div style="font-weight: 700; color: var(--accent-secondary); margin-bottom: 0.25rem;">${ticket.id}</div>
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">${ticket.email}</div>
                </div>
                <div class="ticket-badges">
                    <span class="badge badge-lang">${ticket.language}</span>
                    <span class="badge ${getStatusBadge(ticket.status || 'Open')}">${ticket.status || 'Open'}</span>
                    <span class="badge badge-sentiment-${ticket.sentiment || 'Neutral'}">${ticket.sentiment || 'Neutral'}</span>
                    <span class="badge badge-priority-${ticket.priority}">${ticket.priority}</span>
                    <span class="badge ${ticket.category.includes('Tech') ? 'badge-tech' : 'badge-billing'}">${ticket.category}</span>
                </div>
            </div>
            <p style="font-size: 0.95rem; margin-top: 0.5rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                ${ticket.description}
            </p>
            ${ticket.translatedSummary ? `<div class="translation-summary"><i data-lucide="languages" size="12" style="margin-right: 4px;"></i> ${ticket.translatedSummary}</div>` : ''}
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--card-border);">
                <div style="display: flex; gap: 1rem; font-size: 0.8rem; color: var(--text-secondary);">
                    <span style="display: flex; align-items: center; gap: 0.35rem; cursor: pointer; color: var(--accent-primary);" onclick="event.stopPropagation(); openAgentPanel('${ticket.assignedAgent.id}')">
                        <i data-lucide="user" size="14"></i> ${ticket.assignedAgent.name}
                    </span>
                    <span style="display: flex; align-items: center; gap: 0.35rem;">
                        <i data-lucide="clock" size="14"></i> ${ticket.effortHours}h
                    </span>
                </div>
                <div style="display: flex; gap: 0.75rem;">
                    <div style="font-size: 0.75rem; color: var(--text-secondary); display: flex; align-items: center; gap: 0.25rem;" onclick="event.stopPropagation(); cycleStatus('${ticket.id}')">
                         <i data-lucide="rotate-cw" size="14"></i> Status
                    </div>
                    <div style="font-size: 0.75rem; color: var(--accent-primary); display: flex; align-items: center; gap: 0.25rem;" onclick="event.stopPropagation(); toggleReasoning('${ticket.id}')">
                         AI <i data-lucide="chevron-down" size="14"></i>
                    </div>
                    <div style="font-size: 0.75rem; color: var(--accent-secondary); display: flex; align-items: center; gap: 0.25rem;" onclick="event.stopPropagation(); toggleDraft('${ticket.id}')">
                        Draft <i data-lucide="mail" size="14"></i>
                    </div>
                    <div style="font-size: 0.75rem; color: var(--p0-color); display: flex; align-items: center; gap: 0.25rem;" onclick="event.stopPropagation(); deleteTicket('${ticket.id}')">
                         <i data-lucide="trash-2" size="14"></i>
                    </div>
                </div>
            </div>
            <div id="reasoning-${ticket.id}" class="ai-reasoning">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <strong>AI Analysis:</strong>
                    <button class="btn" style="padding: 0.15rem 0.4rem; font-size: 0.65rem; border: 1px solid var(--accent-primary); background: transparent;" onclick="correctAI('${ticket.id}')">Correct AI</button>
                </div>
                ${ticket.reasoning}
            </div>
            <div id="draft-${ticket.id}" class="ai-reasoning" style="background: rgba(34, 211, 238, 0.1); border-color: var(--accent-secondary);">
                <strong>AI Drafted Response:</strong><br>
                <div style="white-space: pre-wrap; margin: 0.5rem 0; font-family: 'Inter', monospace; font-size: 0.85rem;">${ticket.draft}</div>
                <button class="btn" style="padding: 0.25rem 0.5rem; font-size: 0.7rem; background: var(--accent-secondary); color: black;" onclick="copyDraft('${ticket.id}')">Copy to Clipboard</button>
            </div>
        </div>
    `).join('');
}

function renderGlobalMap() {
    if (!globalMap) return;
    // Animated SVG World Map with highlights
    globalMap.innerHTML = `
        <svg viewBox="0 0 800 400" style="width: 100%; height: 100%; opacity: 1;">
            <rect width="800" height="400" fill="rgba(255,255,255,0.02)" rx="16" />
            <!-- Americas -->
            <path d="M50,50 Q125,50 200,50 L200,350 Q125,350 50,350 Z" fill="rgba(99, 102, 241, 0.1)" stroke="var(--accent-primary)" stroke-width="1.5" stroke-dasharray="4" />
            <text x="125" y="200" fill="var(--accent-primary)" font-size="14" font-weight="700" text-anchor="middle">AMER</text>
            
            <!-- EMEA -->
            <path d="M350,50 Q425,50 500,50 L500,350 Q425,350 350,350 Z" fill="rgba(34, 211, 238, 0.1)" stroke="var(--accent-secondary)" stroke-width="1.5" stroke-dasharray="4" />
            <text x="425" y="200" fill="var(--accent-secondary)" font-size="14" font-weight="700" text-anchor="middle">EMEA</text>
            
            <!-- APAC -->
            <path d="M600,50 Q675,50 750,50 L750,350 Q675,350 600,350 Z" fill="rgba(16, 185, 129, 0.1)" stroke="#10b981" stroke-width="1.5" stroke-dasharray="4" />
            <text x="675" y="200" fill="#10b981" font-size="14" font-weight="700" text-anchor="middle">APAC</text>
            
            <!-- Pulse Dots -->
            <circle cx="125" cy="150" r="4" fill="var(--accent-primary)">
                <animate attributeName="r" values="4;8;4" dur="2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="1;0.2;1" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle cx="425" cy="250" r="4" fill="var(--accent-secondary)">
                <animate attributeName="r" values="4;8;4" dur="3s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="1;0.2;1" dur="3s" repeatCount="indefinite" />
            </circle>
            <circle cx="675" cy="100" r="4" fill="#10b981">
                <animate attributeName="r" values="4;8;4" dur="2.5s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="1;0.2;1" dur="2.5s" repeatCount="indefinite" />
            </circle>
        </svg>
    `;
}

// UI Helpers
function getStatusBadge(status) {
    if (status === 'Resolved') return 'badge-priority-P3';
    if (status === 'In Progress') return 'badge-priority-P2';
    return 'badge-sentiment-Neutral';
}

window.cycleStatus = (id) => {
    const ticket = tickets.find(t => t.id === id);
    const flow = ['Open', 'In Progress', 'Resolved'];
    const next = flow[(flow.indexOf(ticket.status || 'Open') + 1) % flow.length];
    ticket.status = next;
    saveTickets();
    updateUI();
};

let activeWorkspaceId = null;

window.openWorkspace = (id) => {
    const ticket = tickets.find(t => t.id === id);
    if (!ticket) return;
    
    activeWorkspaceId = id;
    document.getElementById('workspaceTitle').textContent = `Workspace | ${id}`;
    document.getElementById('workspaceSubtitle').textContent = `Assigned to ${ticket.assignedAgent.name}`;
    workspaceDraft.value = ticket.draft;
    
    renderChat(ticket);
    workspaceOverlay.style.display = 'flex';
};

function renderChat(ticket) {
    chatArea.innerHTML = `
        <div class="message message-customer">
            <div style="font-size: 0.7rem; opacity: 0.6; margin-bottom: 0.25rem;">${ticket.email}</div>
            ${ticket.description}
        </div>
    `;
    if (ticket.status === 'Resolved') {
        chatArea.innerHTML += `
            <div class="message message-agent">
                ${ticket.draft}
            </div>
            <div style="text-align: center; font-size: 0.75rem; color: var(--p3-color); margin-top: 1rem;">
                <i data-lucide="check-circle" size="14"></i> Ticket Resolved
            </div>
        `;
    }
}

closeWorkspace.onclick = discardWorkspace.onclick = () => {
    workspaceOverlay.style.display = 'none';
};

resolveBtn.onclick = () => {
    const ticket = tickets.find(t => t.id === activeWorkspaceId);
    if (!ticket) return;
    
    ticket.status = 'Resolved';
    ticket.draft = workspaceDraft.value; // Store the edited response
    
    // Animate sending
    resolveBtn.disabled = true;
    resolveBtn.innerHTML = '<i data-lucide="loader" size="16" class="animate-spin"></i> Sending...';
    
    setTimeout(() => {
        saveTickets();
        updateUI();
        workspaceOverlay.style.display = 'none';
        resolveBtn.disabled = false;
        resolveBtn.innerHTML = '<i data-lucide="send" size="16"></i> Send & Resolve';
    }, 1500);
};

window.openAgentPanel = (agentId) => {
    const agent = AGENTS.find(a => a.id === agentId);
    if (!agent) return;
    
    document.getElementById('panelAgentName').textContent = agent.name;
    document.getElementById('panelRating').textContent = agent.rating;
    
    const workload = tickets.filter(t => t.assignedAgent.id === agentId && t.status !== 'Resolved').length;
    document.getElementById('panelWorkload').textContent = workload;
    
    renderRadar(agent.skills);
    
    const agentTickets = tickets.filter(t => t.assignedAgent.id === agentId);
    document.getElementById('agentTickets').innerHTML = agentTickets.slice(0, 5).map(t => `
        <div class="glass" style="padding: 0.5rem; font-size: 0.75rem; border-radius: 8px;">
            <strong>${t.id}</strong>: ${t.description.substring(0, 30)}...
        </div>
    `).join('') || '<div style="font-size: 0.75rem; color: var(--text-secondary);">No active assignments</div>';
    
    document.getElementById('agentPanel').style.right = '0';
};

window.closeAgentPanel = () => {
    document.getElementById('agentPanel').style.right = '-400px';
};

function renderRadar(skills) {
    const labels = Object.keys(skills);
    const values = Object.values(skills);
    const center = 50;
    const radius = 40;
    
    let points = '';
    const angleStep = (Math.PI * 2) / labels.length;
    
    values.forEach((v, i) => {
        const angle = i * angleStep - Math.PI / 2;
        const x = center + (radius * (v / 100)) * Math.cos(angle);
        const y = center + (radius * (v / 100)) * Math.sin(angle);
        points += `${x},${y} `;
    });

    let lines = '';
    labels.forEach((l, i) => {
        const angle = i * angleStep - Math.PI / 2;
        const lx = center + radius * Math.cos(angle);
        const ly = center + radius * Math.sin(angle);
        lines += `<line x1="${center}" y1="${center}" x2="${lx}" y2="${ly}" stroke="rgba(255,255,255,0.1)" stroke-width="0.5" />`;
        lines += `<text x="${lx + (lx > center ? 5 : -5)}" y="${ly}" font-size="4" fill="var(--text-secondary)" text-anchor="${lx > center ? 'start' : 'end'}">${l.toUpperCase()}</text>`;
    });

    document.getElementById('agentRadar').innerHTML = `
        <svg viewBox="0 0 100 100" style="width: 100%; height: 100%;">
            <polygon points="50,50 90,50 50,90 50,50" style="display:none" />
            <circle cx="50" cy="50" r="10" fill="none" stroke="rgba(255,255,255,0.05)" />
            <circle cx="50" cy="50" r="20" fill="none" stroke="rgba(255,255,255,0.05)" />
            <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(255,255,255,0.05)" />
            <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.05)" />
            ${lines}
            <polygon points="${points}" fill="rgba(99, 102, 241, 0.4)" stroke="var(--accent-primary)" stroke-width="1" />
        </svg>
    `;
}

window.correctAI = (id) => {
    const ticket = tickets.find(t => t.id === id);
    const newCat = prompt("Correct Category? (Technical Support, Billing & Account, Feature Request, General Inquiry)", ticket.category);
    if (newCat && Object.values(CATEGORIES).includes(newCat)) {
        ticket.category = newCat;
        ticket.reasoning += "\n[HUMAN CORRECTION]: Category updated by expert.";
        // Reset agent based on new category
        ticket.assignedAgent = AGENTS.find(a => a.specialty === newCat) || AGENTS[3];
        saveTickets();
        updateUI();
        alert('AI Feedback recorded. System learning active.');
    }
};

window.toggleReasoning = (id) => {
    document.getElementById(`reasoning-${id}`).classList.toggle('show');
    document.getElementById(`draft-${id}`).classList.remove('show');
};

window.setTheme = (primary, secondary) => {
    document.documentElement.style.setProperty('--accent-primary', primary);
    document.documentElement.style.setProperty('--accent-secondary', secondary);
    localStorage.setItem('sentry_theme', JSON.stringify({ primary, secondary }));
};

// Initialize theme
const savedThemeData = JSON.parse(localStorage.getItem('sentry_theme'));
if (savedThemeData) {
    setTheme(savedThemeData.primary, savedThemeData.secondary);
}

if (exportBtn) {
    exportBtn.onclick = () => {
        const data = {
            exportDate: new Date().toISOString(),
            totalTickets: tickets.length,
            tickets: tickets
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sentry_export_${new Date().getTime()}.json`;
        a.click();
        alert('Executive Report Generated.');
    };
}

window.toggleDraft = (id) => {
    document.getElementById(`draft-${id}`).classList.toggle('show');
    document.getElementById(`reasoning-${id}`).classList.remove('show');
};

window.copyDraft = (id) => {
    const ticket = tickets.find(t => t.id === id);
    navigator.clipboard.writeText(ticket.draft);
    alert('Draft copied!');
};

window.deleteTicket = (id) => {
    if (confirm('Delete ticket?')) {
        tickets = tickets.filter(t => t.id !== id);
        saveTickets();
        updateUI();
    }
};

function updateSystemLoad() {
    if (!loadCore) return;
    const isPulse = pulseToggle && pulseToggle.checked;
    const loadValue = isPulse ? Math.floor(Math.random() * 40 + 60) : Math.floor(Math.random() * 10 + 5);
    loadCore.style.width = loadValue + '%';
    if (loadText) loadText.textContent = isPulse ? 'Processing...' : 'Monitoring';
}

// Initial load
if (tickets.length === 0) {
    setTimeout(() => {
        const samples = [
            "My database is refusing connections with error 500. Serious downtime!",
            "Double charged on my last invoice. Please refund.",
            "Can we get a dark mode on mobile?",
            "Lost my password and the reset link is not working."
        ];
        samples.forEach((desc, i) => {
            const analysis = triageTicket(desc);
            tickets.push({
                id: 'TKT-' + (2000 + i),
                email: `user${i}@example.com`,
                description: desc,
                ...analysis,
                status: 'Open'
            });
        });
        saveTickets();
        updateUI();
    }, 500);
} else {
    updateUI();
}

// Pulse Simulator
let pulseTimerInstance = null;
if (pulseToggle) {
    pulseToggle.addEventListener('change', () => {
        if (pulseToggle.checked) {
            pulseTimerInstance = setInterval(() => {
                const samples = ["Critical server error!", "Billing issue detected.", "Feature request for API.", "Login failed again."];
                const desc = samples[Math.floor(Math.random() * samples.length)];
                const analysis = triageTicket(desc);
                tickets.unshift({
                    id: 'TKT-' + Math.floor(Math.random() * 9000 + 1000),
                    email: `sim@bot.ai`,
                    description: desc,
                    ...analysis,
                    status: 'Open'
                });
                if (tickets.length > 30) tickets.pop();
                saveTickets();
                updateUI();
            }, 5000);
        } else {
            clearInterval(pulseTimerInstance);
        }
        updateSystemLoad();
    });
}

setInterval(updateSystemLoad, 3000);
