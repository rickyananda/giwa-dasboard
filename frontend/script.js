// ===== CONFIG =====
const API_URL = 'http://localhost:5000/api';
const EXPLORER_URL = 'https://sepolia-explorer.giwa.io';

let allWallets = [];
let currentFilter = 'all';

// ===== FETCH DATA =====
async function fetchWalletData() {
    try {
        const response = await fetch(`${API_URL}/wallets`);
        if (!response.ok) throw new Error('API Error');
        return await response.json();
    } catch (error) {
        console.error('Fetch error:', error);
        return null;
    }
}

async function fetchHealth() {
    try {
        const response = await fetch(`${API_URL}/health`);
        if (!response.ok) throw new Error('API Error');
        return await response.json();
    } catch (error) {
        console.error('Health check error:', error);
        return null;
    }
}

async function fetchContract() {
    try {
        const response = await fetch(`${API_URL}/contract`);
        if (!response.ok) throw new Error('API Error');
        return await response.json();
    } catch (error) {
        console.error('Contract fetch error:', error);
        return null;
    }
}

// ===== RENDER FUNCTIONS =====
function renderSummary(data) {
    if (!data || !data.summary) return;
    
    const summary = data.summary;
    
    // Total Balance
    document.getElementById('totalBalance').textContent = summary.total_balance.toFixed(4);
    
    // Active Wallets
    document.getElementById('activeWallets').textContent = summary.active_wallets;
    
    // Chain ID
    document.getElementById('chainId').textContent = summary.chain_id || '--';
    
    // Funding Progress
    const progress = Math.round((summary.active_wallets / summary.total_wallets) * 100);
    document.getElementById('fundingProgress').textContent = `${progress}%`;
    document.getElementById('progressFill').style.width = `${progress}%`;
}

function renderWalletsTable(data) {
    const tbody = document.getElementById('walletsTableBody');
    
    if (!data || !data.wallets) {
        tbody.innerHTML = `
            <tr class="loading-row">
                <td colspan="6">
                    <div class="loading">
                        <span>Failed to load data</span>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    allWallets = data.wallets;
    applyFilter();
}

function renderWalletRows(wallets) {
    const tbody = document.getElementById('walletsTableBody');
    
    if (wallets.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 48px; color: var(--text-muted);">
                    No wallets found
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = wallets.map(wallet => {
        const balanceClass = wallet.balance > 0.01 ? 'high' : wallet.balance > 0.001 ? 'medium' : 'low';
        const statusClass = wallet.status;
        
        return `
            <tr>
                <td class="wallet-id">${wallet.id}</td>
                <td class="wallet-name">${wallet.name}</td>
                <td>
                    <span class="wallet-address" title="${wallet.address}">${wallet.address_short}</span>
                </td>
                <td class="wallet-balance ${balanceClass}">${wallet.balance.toFixed(6)}</td>
                <td>
                    <span class="status-badge-table ${statusClass}">
                        <span class="status-dot-table"></span>
                        ${wallet.status}
                    </span>
                </td>
                <td class="actions-cell">
                    <button class="action-btn" title="View on Explorer" onclick="openExplorer('${wallet.address}')">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                            <polyline points="15 3 21 3 21 9"></polyline>
                            <line x1="10" y1="14" x2="21" y2="3"></line>
                        </svg>
                    </button>
                    <button class="action-btn" title="Copy Address" onclick="copyAddress('${wallet.address}')">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function renderContractInfo(contract) {
    const statusEl = document.getElementById('contractStatus');
    if (contract && contract.address) {
        statusEl.textContent = contract.address.substring(0, 10) + '...';
        statusEl.style.color = 'var(--success)';
    } else {
        statusEl.textContent = 'Not Deployed';
        statusEl.style.color = 'var(--danger)';
    }
}

function updateRPCStatus(health) {
    const statusBadge = document.getElementById('rpcStatus');
    const statusText = statusBadge.querySelector('.status-text');
    
    if (health && health.status === 'ok') {
        statusBadge.classList.add('connected');
        statusText.textContent = 'RPC Connected';
    } else {
        statusBadge.classList.remove('connected');
        statusText.textContent = 'RPC Offline';
    }
}

// ===== FILTER FUNCTIONS =====
function filterWallets() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    let filtered = allWallets.filter(wallet => {
        const matchesSearch = 
            wallet.name.toLowerCase().includes(searchTerm) ||
            wallet.address.toLowerCase().includes(searchTerm);
        
        const matchesFilter = 
            currentFilter === 'all' ||
            (currentFilter === 'active' && wallet.status === 'active') ||
            (currentFilter === 'empty' && wallet.status === 'empty');
        
        return matchesSearch && matchesFilter;
    });
    
    renderWalletRows(filtered);
}

function filterStatus(status) {
    currentFilter = status;
    
    // Update tab styles
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    event.target.classList.add('active');
    
    filterWallets();
}

// ===== ACTIONS =====
function openExplorer(address) {
    window.open(`${EXPLORER_URL}/address/${address}`, '_blank');
}

function copyAddress(address) {
    navigator.clipboard.writeText(address).then(() => {
        // Show toast
        showToast('Address copied!');
    }).catch(() => {
        showToast('Failed to copy');
    });
}

function showToast(message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        padding: 12px 24px;
        background: var(--bg-card);
        border: 1px solid var(--border);
        border-radius: var(--radius);
        color: var(--text-primary);
        font-size: 14px;
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// ===== MAIN REFRESH =====
async function refreshData() {
    const btn = document.querySelector('.refresh-btn');
    btn.classList.add('loading');
    
    // Fetch all data in parallel
    const [wallets, health, contract] = await Promise.all([
        fetchWalletData(),
        fetchHealth(),
        fetchContract()
    ]);
    
    // Update UI
    if (wallets) {
        renderSummary(wallets);
        renderWalletsTable(wallets);
    }
    
    if (health) {
        updateRPCStatus(health);
    }
    
    if (contract) {
        renderContractInfo(contract);
    }
    
    // Update timestamp
    document.getElementById('lastUpdate').textContent = new Date().toLocaleTimeString();
    
    btn.classList.remove('loading');
}

// ===== INITIAL LOAD =====
document.addEventListener('DOMContentLoaded', () => {
    refreshData();
    
    // Auto-refresh every 60 seconds
    setInterval(refreshData, 60000);
});

// Keyboard shortcut: R to refresh
document.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
        refreshData();
    }
});
