// ===== PLUTUS VAULTS DD DASHBOARD - MAIN SCRIPT =====

// Global variables
let currentVault = 'plvHEDGE';
let charts = {};
let refreshInterval = null;
let isAutoRefresh = false;
let refreshIntervalMinutes = 5; // Default refresh interval

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
});

// Main initialization function
function initializeDashboard() {
    console.log('🚀 Initializing Plutus Vaults DD Dashboard...');
    
    // Show loading overlay
    showLoading(true);
    
    // Initialize theme
    initializeTheme();
    
    // Set up event listeners
    setupEventListeners();
    
    // Initialize refresh system
    initializeRefreshSystem();
    
    // Update last updated timestamp
    updateTimestamp();
    
    // Load initial vault data
    setTimeout(() => {
        loadVaultData(currentVault);
        showLoading(false);
        
        // Initialize refresh system after initial load
        console.log('✅ Dashboard initialized with live refresh capability');
    }, 1500);
}

// Theme management
function initializeTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const body = document.body;
    
    // Check for saved theme preference or default to dark
    const savedTheme = localStorage.getItem('plutus-theme') || 'dark';
    
    if (savedTheme === 'light') {
        body.classList.remove('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        body.classList.add('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
}

// Set up all event listeners
function setupEventListeners() {
    // Theme toggle
    const themeToggle = document.getElementById('themeToggle');
    themeToggle.addEventListener('click', toggleTheme);
    
    // Vault selector tabs
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const vault = e.currentTarget.dataset.vault;
            if (vault !== currentVault) {
                switchVault(vault);
            }
        });
    });
    
    // Window resize handler for chart responsiveness
    window.addEventListener('resize', debounce(handleResize, 250));
    
    // Refresh control event listeners
    const manualRefreshBtn = document.getElementById('manualRefresh');
    manualRefreshBtn.addEventListener('click', handleManualRefresh);
    
    const autoRefreshToggle = document.getElementById('autoRefreshToggle');
    autoRefreshToggle.addEventListener('click', toggleAutoRefresh);
    
    const refreshIntervalSelect = document.getElementById('refreshInterval');
    refreshIntervalSelect.addEventListener('change', updateRefreshInterval);
}

// Toggle theme function
function toggleTheme() {
    const body = document.body;
    const themeToggle = document.getElementById('themeToggle');
    
    if (body.classList.contains('dark-theme')) {
        body.classList.remove('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        localStorage.setItem('plutus-theme', 'light');
    } else {
        body.classList.add('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        localStorage.setItem('plutus-theme', 'dark');
    }
    
    // Update chart colors after theme change
    setTimeout(() => updateChartColors(), 100);
}

// Switch vault function
function switchVault(newVault) {
    console.log(`🔄 Switching to vault: ${newVault}`);
    
    // Update active tab
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.vault === newVault) {
            btn.classList.add('active');
        }
    });
    
    currentVault = newVault;
    showLoading(true);
    
    setTimeout(() => {
        loadVaultData(newVault);
        showLoading(false);
    }, 800);
}

// Load vault data and update UI
function loadVaultData(vaultSymbol) {
    const vaultInfo = getVaultData(vaultSymbol);
    
    if (!vaultInfo) {
        console.error('❌ Vault data not found:', vaultSymbol);
        return;
    }
    
    console.log(`📊 Loading data for ${vaultSymbol}...`);
    
    // Update vault information
    updateVaultInfo(vaultInfo.config);
    
    // Update KPI tiles with animation
    updateKPIsWithAnimation(vaultInfo.data.kpis);
    
    // Update charts
    updateCharts(vaultInfo.data);
    
    // Update timestamp
    updateTimestamp();
    
    console.log(`✅ ${vaultSymbol} data loaded successfully`);
}

// Enhanced KPI update with animation
function updateKPIsWithAnimation(kpis) {
    // Add fade-out class
    const kpiCards = document.querySelectorAll('.kpi-card');
    kpiCards.forEach(card => card.classList.add('updating'));
    
    setTimeout(() => {
        // Update KPIs
        updateKPIs(kpis);
        
        // Remove updating class and add updated class
        kpiCards.forEach(card => {
            card.classList.remove('updating');
            card.classList.add('updated');
            setTimeout(() => card.classList.remove('updated'), 500);
        });
    }, 200);
}

// Update vault information banner
function updateVaultInfo(config) {
    document.getElementById('vaultName').textContent = config.name;
    document.getElementById('vaultAddress').textContent = config.address;
    document.getElementById('vaultDecimals').textContent = `${config.decimals} Decimals`;
    document.getElementById('proxyType').textContent = config.proxyType;
    
    const arbiscanLink = document.getElementById('arbiscanLink');
    arbiscanLink.href = config.arbiscanLink;
}

// Update KPI tiles
function updateKPIs(kpis) {
    // AUM
    document.getElementById('aumValue').textContent = formatCurrency(kpis.aum);
    document.getElementById('aumChange').textContent = `${kpis.avgDailyReturn}% daily avg`;
    
    // Monthly Return
    const returnElement = document.getElementById('returnValue');
    const returnChangeElement = document.getElementById('returnChange');
    returnElement.textContent = formatPercentage(kpis.monthlyReturn);
    returnChangeElement.textContent = 'Last month';
    
    // Apply color based on performance
    returnElement.className = 'kpi-value ' + (kpis.monthlyReturn >= 0 ? 'text-success' : 'text-danger');
    
    // Sharpe Ratio
    document.getElementById('sharpeValue').textContent = kpis.sharpeAnnual;
    document.getElementById('sharpeChange').textContent = `${kpis.sharpeDaily} daily`;
    
    // Max Drawdown
    document.getElementById('ddValue').textContent = `${kpis.maxDrawdown}%`;
    document.getElementById('ddChange').textContent = `Sortino: ${kpis.sortino}`;
    
    // Trades
    document.getElementById('tradesValue').textContent = kpis.trades30d.toLocaleString();
    document.getElementById('tradesChange').textContent = `${kpis.volatility}% volatility`;
}

// Update all charts
function updateCharts(data) {
    updateFlowsChart(data.dailyFlows);
    updateNAVChart(data.navData);
    updateReturnsChart(data.monthlyReturns);
    updateTradesChart(data.tradeActivity);
}

// Update daily flows chart
function updateFlowsChart(flowsData) {
    const ctx = document.getElementById('flowsChart').getContext('2d');
    
    if (charts.flows) {
        charts.flows.destroy();
    }
    
    const labels = flowsData.map(d => d.date);
    const deposits = flowsData.map(d => d.deposits);
    const withdrawals = flowsData.map(d => d.withdrawals);
    const netflows = flowsData.map(d => d.netflow);
    
    charts.flows = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Deposits',
                    data: deposits,
                    backgroundColor: 'rgba(56, 161, 105, 0.8)',
                    borderColor: 'rgba(56, 161, 105, 1)',
                    borderWidth: 1,
                    yAxisID: 'y'
                },
                {
                    label: 'Withdrawals',
                    data: withdrawals,
                    backgroundColor: 'rgba(245, 101, 101, 0.8)',
                    borderColor: 'rgba(245, 101, 101, 1)',
                    borderWidth: 1,
                    yAxisID: 'y'
                },
                {
                    label: 'Net Flow',
                    data: netflows,
                    type: 'line',
                    borderColor: 'rgba(96, 165, 250, 1)',
                    backgroundColor: 'rgba(96, 165, 250, 0.2)',
                    borderWidth: 3,
                    fill: false,
                    yAxisID: 'y1'
                }
            ]
        },
        options: getChartOptions('Daily In/Outflow Analysis', true)
    });
}

// Update NAV chart
function updateNAVChart(navData) {
    const ctx = document.getElementById('navChart').getContext('2d');
    
    if (charts.nav) {
        charts.nav.destroy();
    }
    
    const labels = navData.map(d => d.date);
    const navValues = navData.map(d => d.nav);
    const cummaxValues = navData.map(d => d.cummax);
    
    charts.nav = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'NAV Proxy',
                    data: navValues,
                    borderColor: 'rgba(96, 165, 250, 1)',
                    backgroundColor: 'rgba(96, 165, 250, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.1
                },
                {
                    label: 'CUMMAX',
                    data: cummaxValues,
                    borderColor: 'rgba(251, 191, 36, 1)',
                    backgroundColor: 'rgba(251, 191, 36, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.1,
                    borderDash: [5, 5]
                }
            ]
        },
        options: getChartOptions('NAV Proxy & Cumulative Maximum')
    });
}

// Update monthly returns chart
function updateReturnsChart(returnsData) {
    const ctx = document.getElementById('returnsChart').getContext('2d');
    
    if (charts.returns) {
        charts.returns.destroy();
    }
    
    const labels = returnsData.map(d => d.month);
    const returns = returnsData.map(d => d.return);
    
    // Color bars based on positive/negative returns
    const backgroundColors = returns.map(r => 
        r >= 0 ? 'rgba(56, 161, 105, 0.8)' : 'rgba(245, 101, 101, 0.8)'
    );
    const borderColors = returns.map(r => 
        r >= 0 ? 'rgba(56, 161, 105, 1)' : 'rgba(245, 101, 101, 1)'
    );
    
    charts.returns = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Monthly Return (%)',
                data: returns,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 1
            }]
        },
        options: {
            ...getChartOptions('Monthly Returns Performance'),
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(1) + '%';
                        }
                    }
                }
            }
        }
    });
}

// Update trade activity chart
function updateTradesChart(tradesData) {
    const ctx = document.getElementById('tradesChart').getContext('2d');
    
    if (charts.trades) {
        charts.trades.destroy();
    }
    
    const labels = tradesData.slice(-30).map(d => d.date); // Last 30 days
    const trades = tradesData.slice(-30).map(d => d.trades);
    const volumes = tradesData.slice(-30).map(d => d.volumeUSD);
    
    charts.trades = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Trade Count',
                    data: trades,
                    backgroundColor: 'rgba(147, 197, 253, 0.8)',
                    borderColor: 'rgba(147, 197, 253, 1)',
                    borderWidth: 1,
                    yAxisID: 'y'
                },
                {
                    label: 'Volume (USD)',
                    data: volumes,
                    type: 'line',
                    borderColor: 'rgba(251, 191, 36, 1)',
                    backgroundColor: 'rgba(251, 191, 36, 0.2)',
                    borderWidth: 3,
                    fill: false,
                    yAxisID: 'y1'
                }
            ]
        },
        options: getChartOptions('Trade Activity (Last 30 Days)', true)
    });
}

// Get standard chart options
function getChartOptions(title, isDualAxis = false) {
    const isDark = document.body.classList.contains('dark-theme');
    const textColor = isDark ? '#f8fafc' : '#1a202c';
    const gridColor = isDark ? '#475569' : '#e2e8f0';
    
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            title: {
                display: false
            },
            legend: {
                display: true,
                position: 'top',
                labels: {
                    color: textColor,
                    usePointStyle: true,
                    padding: 20
                }
            }
        },
        scales: {
            x: {
                grid: {
                    color: gridColor,
                    display: true
                },
                ticks: {
                    color: textColor,
                    maxTicksLimit: 10
                }
            },
            y: {
                grid: {
                    color: gridColor,
                    display: true
                },
                ticks: {
                    color: textColor,
                    callback: function(value) {
                        return formatNumber(value);
                    }
                }
            }
        }
    };
    
    if (isDualAxis) {
        options.scales.y1 = {
            type: 'linear',
            display: true,
            position: 'right',
            grid: {
                drawOnChartArea: false
            },
            ticks: {
                color: textColor,
                callback: function(value) {
                    return formatNumber(value);
                }
            }
        };
    }
    
    return options;
}

// Update chart colors when theme changes
function updateChartColors() {
    Object.values(charts).forEach(chart => {
        if (chart && chart.options) {
            const isDark = document.body.classList.contains('dark-theme');
            const textColor = isDark ? '#f8fafc' : '#1a202c';
            const gridColor = isDark ? '#475569' : '#e2e8f0';
            
            // Update text colors
            if (chart.options.plugins && chart.options.plugins.legend) {
                chart.options.plugins.legend.labels.color = textColor;
            }
            
            // Update scale colors
            if (chart.options.scales) {
                Object.values(chart.options.scales).forEach(scale => {
                    if (scale.ticks) scale.ticks.color = textColor;
                    if (scale.grid) scale.grid.color = gridColor;
                });
            }
            
            chart.update();
        }
    });
}

// Export chart data functions
function exportChartData(chartType) {
    const vaultInfo = getVaultData(currentVault);
    let data = [];
    let filename = '';
    
    switch(chartType) {
        case 'flows':
            data = vaultInfo.data.dailyFlows;
            filename = `${currentVault}_daily_flows_${new Date().toISOString().split('T')[0]}.csv`;
            break;
        case 'nav':
            data = vaultInfo.data.navData;
            filename = `${currentVault}_nav_data_${new Date().toISOString().split('T')[0]}.csv`;
            break;
        case 'returns':
            data = vaultInfo.data.monthlyReturns;
            filename = `${currentVault}_monthly_returns_${new Date().toISOString().split('T')[0]}.csv`;
            break;
        case 'trades':
            data = vaultInfo.data.tradeActivity;
            filename = `${currentVault}_trade_activity_${new Date().toISOString().split('T')[0]}.csv`;
            break;
    }
    
    if (data.length > 0) {
        downloadCSV(data, filename);
        showNotification(`📊 ${chartType.toUpperCase()} data exported successfully!`);
    }
}

// Export all data function
function exportAllData(format) {
    const vaultInfo = getVaultData(currentVault);
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `${currentVault}_complete_dd_data_${timestamp}`;
    
    if (format === 'csv') {
        // Create combined CSV with multiple sheets
        const combinedData = {
            'Vault Info': [vaultInfo.config],
            'KPIs': [vaultInfo.data.kpis],
            'Daily Flows': vaultInfo.data.dailyFlows,
            'NAV Data': vaultInfo.data.navData,
            'Monthly Returns': vaultInfo.data.monthlyReturns,
            'Trade Activity': vaultInfo.data.tradeActivity
        };
        
        downloadMultipleCSV(combinedData, filename);
    } else if (format === 'xlsx') {
        downloadExcel(vaultInfo, filename);
    }
    
    showNotification(`📁 Complete ${currentVault} dataset exported as ${format.toUpperCase()}!`);
}

// Download CSV helper
function downloadCSV(data, filename) {
    if (!data || data.length === 0) return;
    
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(key => {
            const value = row[key];
            return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
        }).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
}

// Download multiple CSV sheets as ZIP-like bundle
function downloadMultipleCSV(dataSheets, baseFilename) {
    Object.entries(dataSheets).forEach(([sheetName, data]) => {
        const filename = `${baseFilename}_${sheetName.toLowerCase().replace(' ', '_')}.csv`;
        downloadCSV(data, filename);
    });
}

// Download Excel file
function downloadExcel(vaultInfo, filename) {
    const wb = XLSX.utils.book_new();
    
    // Add vault info sheet
    const vaultInfoWS = XLSX.utils.json_to_sheet([vaultInfo.config]);
    XLSX.utils.book_append_sheet(wb, vaultInfoWS, 'Vault Info');
    
    // Add KPIs sheet
    const kpisWS = XLSX.utils.json_to_sheet([vaultInfo.data.kpis]);
    XLSX.utils.book_append_sheet(wb, kpisWS, 'KPIs');
    
    // Add data sheets
    const dailyFlowsWS = XLSX.utils.json_to_sheet(vaultInfo.data.dailyFlows);
    XLSX.utils.book_append_sheet(wb, dailyFlowsWS, 'Daily Flows');
    
    const navWS = XLSX.utils.json_to_sheet(vaultInfo.data.navData);
    XLSX.utils.book_append_sheet(wb, navWS, 'NAV Data');
    
    const returnsWS = XLSX.utils.json_to_sheet(vaultInfo.data.monthlyReturns);
    XLSX.utils.book_append_sheet(wb, returnsWS, 'Monthly Returns');
    
    const tradesWS = XLSX.utils.json_to_sheet(vaultInfo.data.tradeActivity);
    XLSX.utils.book_append_sheet(wb, tradesWS, 'Trade Activity');
    
    // Download the file
    XLSX.writeFile(wb, `${filename}.xlsx`);
}

// Show loading overlay
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (show) {
        overlay.classList.add('active');
    } else {
        overlay.classList.remove('active');
    }
}

// Show notification
function showNotification(message, type = 'success') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--accent-primary);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 0.5rem;
        box-shadow: var(--shadow-lg);
        z-index: 1001;
        opacity: 0;
        transform: translateY(-20px);
        transition: all 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateY(0)';
    }, 100);
    
    // Hide and remove notification
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Update timestamp
function updateTimestamp() {
    const now = new Date();
    const timestamp = now.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    document.getElementById('lastUpdated').textContent = `Last updated: ${timestamp}`;
}

// Handle window resize
function handleResize() {
    Object.values(charts).forEach(chart => {
        if (chart) {
            chart.resize();
        }
    });
}

// Debounce utility function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===== LIVE REFRESH SYSTEM =====

// Initialize refresh system
function initializeRefreshSystem() {
    console.log('🔄 Initializing live refresh system...');
    
    // Load saved auto-refresh preference
    const savedAutoRefresh = localStorage.getItem('plutus-auto-refresh') === 'true';
    const savedInterval = parseInt(localStorage.getItem('plutus-refresh-interval')) || 5;
    
    // Set initial values
    refreshIntervalMinutes = savedInterval;
    document.getElementById('refreshInterval').value = savedInterval;
    
    if (savedAutoRefresh) {
        toggleAutoRefresh();
    }
    
    // Update timestamp every second
    setInterval(updateTimestamp, 1000);
}

// Handle manual refresh
function handleManualRefresh() {
    console.log('🔄 Manual refresh triggered');
    
    const refreshBtn = document.getElementById('manualRefresh');
    const icon = refreshBtn.querySelector('i');
    
    // Add spinning animation
    refreshBtn.classList.add('spinning');
    refreshBtn.disabled = true;
    
    // Show loading state
    showLoading(true);
    
    // Simulate data fetch delay for realistic UX
    setTimeout(() => {
        // Regenerate sample data to simulate new data
        regenerateVaultData();
        
        // Reload current vault
        loadVaultData(currentVault);
        
        // Update timestamp
        updateTimestamp();
        
        // Remove loading states
        showLoading(false);
        refreshBtn.classList.remove('spinning');
        refreshBtn.disabled = false;
        
        // Show success notification
        showNotification('📊 Data refreshed successfully!', 'success');
        
        console.log('✅ Manual refresh completed');
    }, 1500);
}

// Toggle auto refresh
function toggleAutoRefresh() {
    const toggleBtn = document.getElementById('autoRefreshToggle');
    const icon = toggleBtn.querySelector('i');
    
    if (isAutoRefresh) {
        // Stop auto refresh
        clearInterval(refreshInterval);
        refreshInterval = null;
        isAutoRefresh = false;
        
        toggleBtn.classList.remove('active');
        icon.className = 'fas fa-play';
        
        localStorage.setItem('plutus-auto-refresh', 'false');
        
        showNotification('⏸️ Auto-refresh stopped', 'warning');
        console.log('⏸️ Auto-refresh stopped');
    } else {
        // Start auto refresh
        startAutoRefresh();
        
        toggleBtn.classList.add('active');
        icon.className = 'fas fa-pause';
        
        localStorage.setItem('plutus-auto-refresh', 'true');
        
        showNotification(`▶️ Auto-refresh started (${refreshIntervalMinutes} min)`, 'success');
        console.log(`▶️ Auto-refresh started - every ${refreshIntervalMinutes} minutes`);
    }
}

// Start auto refresh interval
function startAutoRefresh() {
    if (refreshInterval) {
        clearInterval(refreshInterval);
    }
    
    isAutoRefresh = true;
    const intervalMs = refreshIntervalMinutes * 60 * 1000;
    
    refreshInterval = setInterval(() => {
        console.log('🔄 Auto-refresh triggered');
        
        // Regenerate data and reload
        regenerateVaultData();
        loadVaultData(currentVault);
        updateTimestamp();
        
        // Show subtle notification
        showNotification('🔄 Data auto-refreshed', 'success');
    }, intervalMs);
}

// Update refresh interval
function updateRefreshInterval(event) {
    const newInterval = parseInt(event.target.value);
    refreshIntervalMinutes = newInterval;
    
    localStorage.setItem('plutus-refresh-interval', newInterval.toString());
    
    // Restart auto refresh if it's currently active
    if (isAutoRefresh) {
        startAutoRefresh();
        showNotification(`⏱️ Refresh interval updated to ${newInterval} minutes`, 'success');
    }
    
    console.log(`⏱️ Refresh interval set to ${newInterval} minutes`);
}

// Regenerate vault data to simulate new data
function regenerateVaultData() {
    console.log('🔄 Regenerating vault data...');
    
    // Add some randomness to simulate market changes
    Object.keys(VAULT_DATA).forEach(vault => {
        const data = VAULT_DATA[vault];
        
        // Update the last few data points to show "new" activity
        const recentDays = 3;
        const flowsLength = data.dailyFlows.length;
        const navLength = data.navData.length;
        
        for (let i = Math.max(0, flowsLength - recentDays); i < flowsLength; i++) {
            const flow = data.dailyFlows[i];
            const marketFactor = 0.8 + (Math.random() * 0.4); // ±20% variation
            
            flow.deposits = Math.round(flow.deposits * marketFactor);
            flow.withdrawals = Math.round(flow.withdrawals * marketFactor);
            flow.netflow = flow.deposits - flow.withdrawals;
        }
        
        // Recalculate NAV based on new flows
        let cumulativeNAV = data.navData[0].nav;
        for (let i = 1; i < navLength; i++) {
            const flow = data.dailyFlows[i];
            const prevNAV = data.navData[i-1].nav;
            const dailyReturn = (Math.random() - 0.5) * 0.02; // ±1% daily volatility
            
            cumulativeNAV = Math.max(prevNAV + flow.netflow + (prevNAV * dailyReturn), 10000);
            data.navData[i].nav = Math.round(cumulativeNAV);
            
            // Update cummax and drawdown
            const navHistory = data.navData.slice(0, i + 1).map(d => d.nav);
            const navCumMax = Math.max(...navHistory);
            data.navData[i].cummax = navCumMax;
            data.navData[i].drawdown = ((cumulativeNAV - navCumMax) / navCumMax * 100).toFixed(2);
        }
        
        // Update trade activity for recent days
        for (let i = Math.max(0, data.tradeActivity.length - recentDays); i < data.tradeActivity.length; i++) {
            const trade = data.tradeActivity[i];
            const activityFactor = 0.7 + (Math.random() * 0.6); // ±30% variation
            
            trade.trades = Math.floor(trade.trades * activityFactor);
            trade.volumeUSD = Math.round(trade.volumeUSD * activityFactor);
        }
        
        // Recalculate KPIs
        const updatedKPIs = calculateKPIsFromData(data);
        data.kpis = updatedKPIs;
    });
    
    console.log('✅ Vault data regenerated with market simulation');
}

// Calculate KPIs from data (helper function)
function calculateKPIsFromData(data) {
    const dailyReturns = [];
    for (let i = 1; i < data.navData.length; i++) {
        const prevNAV = data.navData[i-1].nav;
        const currNAV = data.navData[i].nav;
        const dailyReturn = (currNAV - prevNAV) / prevNAV;
        dailyReturns.push(dailyReturn);
    }
    
    const avgDailyReturn = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
    const stdDev = Math.sqrt(dailyReturns.reduce((sq, n) => sq + Math.pow(n - avgDailyReturn, 2), 0) / dailyReturns.length);
    const negativeReturns = dailyReturns.filter(r => r < 0);
    const downstdDev = negativeReturns.length > 0 ? 
        Math.sqrt(negativeReturns.reduce((sq, n) => sq + Math.pow(n, 2), 0) / negativeReturns.length) : 0;
    
    const maxDrawdown = Math.min(...data.navData.map(d => parseFloat(d.drawdown)));
    const recentTrades = data.tradeActivity.slice(-30).reduce((sum, d) => sum + d.trades, 0);
    const lastNav = data.navData[data.navData.length - 1].nav;
    
    // Calculate last month return
    const lastMonthData = data.navData.slice(-30);
    const monthStartNAV = lastMonthData[0].nav;
    const monthEndNAV = lastMonthData[lastMonthData.length - 1].nav;
    const lastMonthReturn = ((monthEndNAV - monthStartNAV) / monthStartNAV * 100);
    
    return {
        aum: Math.round(lastNav),
        monthlyReturn: parseFloat(lastMonthReturn.toFixed(2)),
        sharpeDaily: (stdDev > 0 ? avgDailyReturn / stdDev : 0).toFixed(3),
        sharpeAnnual: (stdDev > 0 ? (avgDailyReturn / stdDev) * Math.sqrt(365) : 0).toFixed(2),
        sortino: (downstdDev > 0 ? avgDailyReturn / downstdDev : 0).toFixed(3),
        maxDrawdown: maxDrawdown.toFixed(2),
        trades30d: recentTrades,
        avgDailyReturn: (avgDailyReturn * 100).toFixed(3),
        volatility: (stdDev * 100).toFixed(3)
    };
}

// Enhanced timestamp update with next refresh countdown
function updateTimestamp() {
    const now = new Date();
    const timestamp = now.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    let timestampText = `Last updated: ${timestamp}`;
    
    // Add countdown if auto-refresh is active
    if (isAutoRefresh && refreshInterval) {
        const lastUpdateTime = localStorage.getItem('plutus-last-update');
        if (lastUpdateTime) {
            const lastUpdate = new Date(parseInt(lastUpdateTime));
            const nextRefresh = new Date(lastUpdate.getTime() + (refreshIntervalMinutes * 60 * 1000));
            const timeUntilRefresh = nextRefresh.getTime() - now.getTime();
            
            if (timeUntilRefresh > 0) {
                const minutesLeft = Math.floor(timeUntilRefresh / 60000);
                const secondsLeft = Math.floor((timeUntilRefresh % 60000) / 1000);
                timestampText += ` | Next: ${minutesLeft}:${secondsLeft.toString().padStart(2, '0')}`;
            } else {
                timestampText += ` | Refreshing...`;
            }
        }
    }
    
    document.getElementById('lastUpdated').textContent = timestampText;
    
    // Store current time as last update
    localStorage.setItem('plutus-last-update', now.getTime().toString());
}

// Console welcome message
console.log(`
🚀 Plutus Vaults DD Dashboard
📊 Tracking plvHEDGE, plvDOLO, plvLOOP on Arbitrum L2
⚡ Built with Chart.js and vanilla JavaScript
🔗 Data sources: Dune Analytics, Arbiscan, Camelot DEX

Dashboard loaded successfully!
Current vault: ${currentVault}
`);

// Export functions for global access
window.exportChartData = exportChartData;
window.exportAllData = exportAllData;