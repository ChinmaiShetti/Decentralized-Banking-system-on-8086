// ====================================
// Configuration
// ====================================

const API_BASE_URL = 'http://localhost:3000/api';
const REFRESH_INTERVAL = 3000; // 3 seconds

// ====================================
// State Management
// ====================================

let accounts = [];
let blockchainData = [];
let autoRefresh = null;

// ====================================
// DOM Elements
// ====================================

const elements = {
    // Stats
    totalAccounts: document.getElementById('totalAccounts'),
    totalBalance: document.getElementById('totalBalance'),
    blockchainCount: document.getElementById('blockchainCount'),
    lastUpdated: document.getElementById('lastUpdated'),

    // Accounts
    accountsGrid: document.getElementById('accountsGrid'),

    // Charts
    balanceChart: document.getElementById('balanceChart'),
    transactionTypeChart: document.getElementById('transactionTypeChart'),

    // Timeline
    timeline: document.getElementById('timeline'),

    // Blockchain
    blockchainStatus: document.getElementById('blockchainStatus'),
    blockchainTableBody: document.getElementById('blockchainTableBody'),

    // Buttons
    refreshBtn: document.getElementById('refreshBtn'),
    pushBlockchainBtn: document.getElementById('pushBlockchainBtn'),
    themeToggle: document.getElementById('themeToggle'),
    exportBtn: document.getElementById('exportBtn'),

    // Modal
    transactionModal: document.getElementById('transactionModal'),
    modalBody: document.getElementById('modalBody'),
    closeModal: document.getElementById('closeModal'),

    // Toast
    toast: document.getElementById('toast')
};

// Chart instances
let balanceChart = null;
let transactionTypeChart = null;

// ====================================
// API Functions
// ====================================

async function fetchAccounts() {
    try {
        const response = await fetch(`${API_BASE_URL}/accounts`);
        const data = await response.json();

        if (data.success) {
            accounts = data.data;
            updateUI();
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error fetching accounts:', error);
        showToast('Failed to fetch account data', 'error');
        return false;
    }
}

async function refreshData() {
    try {
        const response = await fetch(`${API_BASE_URL}/refresh`, {
            method: 'POST'
        });
        const data = await response.json();

        if (data.success) {
            await fetchAccounts();
            showToast('Data refreshed successfully!', 'success');
        }
    } catch (error) {
        console.error('Error refreshing data:', error);
        showToast('Failed to refresh data', 'error');
    }
}

async function pushToBlockchain() {
    try {
        showToast('Pushing data to blockchain...', 'success');
        elements.pushBlockchainBtn.disabled = true;
        elements.pushBlockchainBtn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" class="spinning">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
            Pushing...
        `;

        const response = await fetch(`${API_BASE_URL}/blockchain/push`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        const data = await response.json();

        if (data.success) {
            showToast(`✅ ${data.message}`, 'success');
            await fetchBlockchainData();
        } else {
            showToast(data.message, 'error');
        }
    } catch (error) {
        console.error('Error pushing to blockchain:', error);
        showToast('Failed to push to blockchain. Make sure blockchain is running!', 'error');
    } finally {
        elements.pushBlockchainBtn.disabled = false;
        elements.pushBlockchainBtn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
            Push to Blockchain
        `;
    }
}

async function fetchBlockchainData() {
    try {
        const response = await fetch(`${API_BASE_URL}/blockchain/data`);
        const data = await response.json();

        if (data.success) {
            blockchainData = data.data;
            updateBlockchainUI();
        }
    } catch (error) {
        console.error('Error fetching blockchain data:', error);
    }
}

async function checkBlockchainStatus() {
    try {
        const response = await fetch(`${API_BASE_URL}/blockchain/info`);
        const data = await response.json();

        if (data.success) {
            elements.blockchainStatus.innerHTML = `
                <div class="status-indicator">
                    <div class="pulse"></div>
                    <span>✅ Connected to blockchain at ${data.data.address}</span>
                </div>
            `;
        }
    } catch (error) {
        elements.blockchainStatus.innerHTML = `
            <div class="status-indicator">
                <div class="pulse" style="background: #ff9a56;"></div>
                <span>⚠️ Blockchain not deployed. Run: npm run blockchain (in new terminal) then npm run deploy</span>
            </div>
        `;
    }
}

// ====================================
// UI Update Functions
// ====================================

function updateUI() {
    updateStats();
    updateAccountsGrid();
    updateCharts();
    updateTimeline();
}

// ====================================
// Chart Functions
// ====================================

function updateCharts() {
    if (!elements.balanceChart || !elements.transactionTypeChart) return;

    // Balance Distribution Chart
    if (balanceChart) balanceChart.destroy();

    const balanceCtx = elements.balanceChart.getContext('2d');
    balanceChart = new Chart(balanceCtx, {
        type: 'doughnut',
        data: {
            labels: accounts.map(acc => `Account ${acc.accountId}`),
            datasets: [{
                data: accounts.map(acc => acc.balance),
                backgroundColor: [
                    '#E91E63', // Deep Pink
                    '#2196F3', // Deep Blue
                    '#FF9800', // Orange  
                    '#4CAF50', // Green
                    '#9C27B0'  // Purple
                ],
                borderWidth: 3,
                borderColor: '#000000'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-primary'),
                        padding: 12,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: (context) => `Balance: ₹${context.parsed}`
                    }
                }
            }
        }
    });

    // Transaction Type Chart
    if (transactionTypeChart) transactionTypeChart.destroy();

    const typeCounts = {};
    accounts.forEach(acc => {
        const typeName = getTransactionTypeName(acc.transactionType);
        typeCounts[typeName] = (typeCounts[typeName] || 0) + 1;
    });

    const typeCtx = elements.transactionTypeChart.getContext('2d');
    transactionTypeChart = new Chart(typeCtx, {
        type: 'bar',
        data: {
            labels: Object.keys(typeCounts),
            datasets: [{
                label: 'Transaction Count',
                data: Object.values(typeCounts),
                backgroundColor: ['#E91E63', '#2196F3', '#FF9800', '#4CAF50', '#9C27B0'],
                borderColor: '#000000',
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-secondary')
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                x: {
                    ticks: {
                        color: getComputedStyle(document.documentElement)
                            .getPropertyValue('--text-secondary')
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// ====================================
// Timeline Functions
// ====================================

function updateTimeline() {
    if (!elements.timeline) return;

    if (accounts.length === 0) {
        elements.timeline.innerHTML = `
            <div class="timeline-empty">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                </svg>
                <p>No transactions yet. Activity will appear here.</p>
            </div>
        `;
        return;
    }

    elements.timeline.innerHTML = accounts
        .sort((a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated))
        .map(acc => {
            const icon = acc.transactionType === 'D' ? '💰' :
                acc.transactionType === 'W' ? '💸' :
                    acc.transactionType === 'T' ? '🔄' : '✨';
            const typeClass = getTransactionTypeClass(acc.transactionType);
            const typeName = getTransactionTypeName(acc.transactionType);

            return `
                <div class="timeline-item">
                    <div class="timeline-icon ${typeClass}">
                        ${icon}
                    </div>
                    <div class="timeline-content">
                        <div class="timeline-title">Account ${acc.accountId} - ${typeName}</div>
                        <div class="timeline-description">Balance: ₹${acc.balance}</div>
                        <div class="timeline-meta">
                            <span class="timeline-badge">${typeName}</span>
                            <span>${new Date(acc.lastUpdated).toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
}

function updateStats() {
    // Total accounts
    elements.totalAccounts.textContent = accounts.length;

    // Total balance
    const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
    elements.totalBalance.textContent = `₹${totalBalance}`;

    // Blockchain count
    elements.blockchainCount.textContent = blockchainData.length;

    // Last updated
    const now = new Date();
    elements.lastUpdated.textContent = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function updateAccountsGrid() {
    if (accounts.length === 0) {
        elements.accountsGrid.innerHTML = `
            <div class="loading-card">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" style="opacity: 0.3; margin: 0 auto;">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
                <p>No accounts found. Create accounts using the assembly program!</p>
            </div>
        `;
        return;
    }

    elements.accountsGrid.innerHTML = accounts.map(account => `
        <div class="account-card">
            <div class="account-header">
                <div class="account-number">Account ${account.accountId}</div>
                <div class="account-badge ${getTransactionTypeClass(account.transactionType)}">
                    ${getTransactionTypeName(account.transactionType)}
                </div>
            </div>
            
            <div class="account-balance">
                <div class="balance-label">Current Balance</div>
                <div class="balance-amount">₹${account.balance}</div>
            </div>
            
            <div class="account-info">
                <div class="info-item">
                    <div class="info-label">Account ID</div>
                    <div class="info-value">#${account.accountId}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Last Activity</div>
                    <div class="info-value">${getTransactionTypeName(account.transactionType)}</div>
                </div>
            </div>
        </div>
    `).join('');
}

function updateBlockchainUI() {
    if (blockchainData.length === 0) {
        elements.blockchainTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                        <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
                    </svg>
                    <p>No blockchain data yet. Push data to blockchain to see records.</p>
                </td>
            </tr>
        `;
        return;
    }

    elements.blockchainTableBody.innerHTML = blockchainData
        .sort((a, b) => b.timestamp - a.timestamp)
        .map((tx, index) => `
            <tr onclick="showTransactionDetails(${index})" style="cursor: pointer;">
                <td><strong>Account ${tx.accountId}</strong></td>
                <td>
                    <span class="account-badge ${getTransactionTypeClass(tx.transactionType)}">
                        ${getTransactionTypeName(tx.transactionType)}
                    </span>
                </td>
                <td><strong>₹${tx.balance}</strong></td>
                <td>${tx.timestamp}</td>
                <td>${new Date(tx.date).toLocaleString()}</td>
            </tr>
        `).join('');
}

// ====================================
// Helper Functions
// ====================================

function getTransactionTypeName(type) {
    const types = {
        'C': 'Create',
        'D': 'Deposit',
        'W': 'Withdraw',
        'T': 'Transfer',
        'N': 'None'
    };
    return types[type] || type;
}

function getTransactionTypeClass(type) {
    const classes = {
        'C': 'active',
        'D': 'deposit',
        'W': 'withdraw',
        'T': 'transfer',
        'N': 'active'
    };
    return classes[type] || 'active';
}

function showToast(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.className = `toast ${type} show`;

    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

// ====================================
// Modal Functions
// ====================================

function showTransactionDetails(index) {
    const sortedData = blockchainData.sort((a, b) => b.timestamp - a.timestamp);
    const tx = sortedData[index];

    if (!tx) return;

    // Generate transaction hash (simulated from transaction data)
    const hashInput = `${tx.accountId}${tx.balance}${tx.timestamp}${tx.transactionType}`;
    const txHash = generateSimpleHash(hashInput);

    const hashedTime = new Date(tx.date).toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    elements.modalBody.innerHTML = `
        <div class="modal-section">
            <h3>📋 Transaction Hash</h3>
            <div class="hash-value">0x${txHash}</div>
        </div>
        
        <div class="modal-section">
            <h3>⏰ Timestamp</h3>
            <div class="modal-row">
                <span class="modal-label">Hashed At:</span>
                <span class="modal-value">${hashedTime}</span>
            </div>
            <div class="modal-row">
                <span class="modal-label">Block Number:</span>
                <span class="modal-value">#${tx.timestamp}</span>
            </div>
        </div>
        
        <div class="modal-section">
            <h3>💳 Account Details</h3>
            <div class="modal-row">
                <span class="modal-label">Account ID:</span>
                <span class="modal-value">${tx.accountId}</span>
            </div>
            <div class="modal-row">
                <span class="modal-label">Balance:</span>
                <span class="modal-value">₹${tx.balance}</span>
            </div>
        </div>
        
        <div class="modal-section">
            <h3>🔄 Transaction Details</h3>
            <div class="modal-row">
                <span class="modal-label">Type:</span>
                <span class="modal-value">
                    <span class="account-badge ${getTransactionTypeClass(tx.transactionType)}">
                        ${getTransactionTypeName(tx.transactionType)}
                    </span>
                </span>
            </div>
            <div class="modal-row">
                <span class="modal-label">Status:</span>
                <span class="modal-value">✅ Confirmed</span>
            </div>
        </div>
    `;

    elements.transactionModal.classList.add('show');
}

function closeTransactionModal() {
    elements.transactionModal.classList.remove('show');
}

function generateSimpleHash(input) {
    // Simple hash generation for demo (in production, use actual blockchain hash)
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
        const char = input.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
    }
    // Convert to hex and pad to 64 characters
    const hexHash = Math.abs(hash).toString(16).padStart(16, '0');
    return hexHash.repeat(4).substring(0, 64);
}

// ====================================
// Event Listeners
// ====================================

elements.refreshBtn.addEventListener('click', async () => {
    elements.refreshBtn.disabled = true;
    elements.refreshBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" class="spinning">
            <path d="M1 4v6h6M23 20v-6h-6"/>
            <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/>
        </svg>
        Refreshing...
    `;

    await refreshData();

    setTimeout(() => {
        elements.refreshBtn.disabled = false;
        elements.refreshBtn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M1 4v6h6M23 20v-6h-6"/>
                <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15"/>
            </svg>
            Refresh
        `;
    }, 1000);
});

elements.pushBlockchainBtn.addEventListener('click', pushToBlockchain);

// Theme Toggle
elements.themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');

    // Save theme preference and update icon
    if (document.body.classList.contains('dark-theme')) {
        localStorage.setItem('theme', 'dark');
        elements.themeToggle.innerHTML = '☀️'; // Sun for dark mode (switch to light)
        showToast('Switched to Dark mode', 'success');
    } else {
        localStorage.setItem('theme', 'light');
        elements.themeToggle.innerHTML = '🌙'; // Moon for light mode (switch to dark)
        showToast('Switched to Light mode', 'success');
    }

    // Update charts for theme
    if (accounts.length > 0) {
        updateCharts();
    }
});

// Export Data
elements.exportBtn.addEventListener('click', () => {
    if (accounts.length === 0) {
        showToast('No data to export!', 'error');
        return;
    }

    // Create CSV content
    const csvContent = [
        ['Account ID', 'Transaction Type', 'Balance', 'Last Updated'].join(','),
        ...accounts.map(acc => [
            acc.accountId,
            getTransactionTypeName(acc.transactionType),
            acc.balance,
            new Date(acc.lastUpdated).toLocaleString()
        ].join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `banking_data_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    showToast('✅ Data exported successfully!', 'success');
});

// Modal Event Listeners
elements.closeModal.addEventListener('click', closeTransactionModal);
elements.transactionModal.addEventListener('click', (e) => {
    if (e.target === elements.transactionModal) {
        closeTransactionModal();
    }
});

// ====================================
// Initialization
// ====================================

async function init() {
    console.log('🚀 Blockchain Banking System - Frontend Initializing...');

    // Load saved theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
    }

    // Initial data fetch
    await fetchAccounts();
    await checkBlockchainStatus();
    await fetchBlockchainData();

    // Start auto-refresh
    autoRefresh = setInterval(async () => {
        await fetchAccounts();
        await fetchBlockchainData();
    }, REFRESH_INTERVAL);

    console.log('✅ Frontend initialized successfully!');
    showToast('System ready! Data refreshing every 3 seconds.', 'success');
}

// Start the application
document.addEventListener('DOMContentLoaded', init);

// Add spinning animation for loading states
const style = document.createElement('style');
style.textContent = `
    .spinning {
        animation: spin 1s linear infinite;
    }
`;
document.head.appendChild(style);
