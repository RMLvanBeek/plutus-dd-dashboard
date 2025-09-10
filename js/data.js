// ===== PLUTUS VAULTS DD DASHBOARD - SAMPLE DATA =====

// Vault Configuration
const VAULT_CONFIG = {
  plvHEDGE: {
    name: "plvHEDGE - Plutus Hedge Token",
    address: "0x58bfc95a864e18e8f3041d2fcd3418f48393fe6a",
    decimals: 6,
    proxyType: "ERC1967 Proxy",
    arbiscanLink: "https://arbiscan.io/token/0x58bfc95a864e18e8f3041d2fcd3418f48393fe6a"
  },
  plvDOLO: {
    name: "plvDOLO - Plutus Dolomite Vault",
    address: "0xf84eaa0685626f84fe17bc6c3c9eb2ac8a90d3c1",
    decimals: 6,
    proxyType: "Standard ERC20",
    arbiscanLink: "https://arbiscan.io/token/0xf84eaa0685626f84fe17bc6c3c9eb2ac8a90d3c1"
  },
  plvLOOP: {
    name: "plvLOOP - Plutus Loop Token",
    address: "0x4a15404235f4a0bc2cbcf5ba7e92763cb8335660",
    decimals: 18,
    proxyType: "Standard ERC20",
    arbiscanLink: "https://arbiscan.io/token/0x4a15404235f4a0bc2cbcf5ba7e92763cb8335660"
  }
};

// Generate sample dates for the last 90 days
function generateDates(days = 90) {
  const dates = [];
  const today = new Date();
  for (let i = days; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    dates.push(date.toISOString().split('T')[0]);
  }
  return dates;
}

// Generate realistic sample data
function generateSampleData(vault) {
  const dates = generateDates(90);
  const data = {
    dailyFlows: [],
    navData: [],
    monthlyReturns: [],
    tradeActivity: [],
    kpis: {}
  };

  // Base values for different vaults
  const baseValues = {
    plvHEDGE: { initialNAV: 1000000, volatility: 0.03, trend: 0.001 },
    plvDOLO: { initialNAV: 750000, volatility: 0.025, trend: 0.0008 },
    plvLOOP: { initialNAV: 1250000, volatility: 0.04, trend: 0.0012 }
  };

  const base = baseValues[vault];
  let cumulativeNAV = base.initialNAV;
  let navHistory = [];

  // Generate daily data
  dates.forEach((date, index) => {
    // Generate deposits/withdrawals (more activity on certain days)
    const isHighActivity = Math.random() > 0.8;
    const deposits = isHighActivity ? Math.random() * 100000 + 10000 : Math.random() * 20000;
    const withdrawals = isHighActivity ? Math.random() * 80000 : Math.random() * 15000;
    const netflow = deposits - withdrawals;

    // Update NAV with trend and volatility
    const dailyReturn = (Math.random() - 0.5) * base.volatility + base.trend;
    cumulativeNAV = Math.max(cumulativeNAV + netflow + (cumulativeNAV * dailyReturn), 10000);
    navHistory.push(cumulativeNAV);

    // Daily flows data
    data.dailyFlows.push({
      date: date,
      deposits: Math.round(deposits),
      withdrawals: Math.round(withdrawals),
      netflow: Math.round(netflow)
    });

    // NAV data
    const navCumMax = Math.max(...navHistory);
    data.navData.push({
      date: date,
      nav: Math.round(cumulativeNAV),
      cummax: Math.round(navCumMax),
      drawdown: ((cumulativeNAV - navCumMax) / navCumMax * 100).toFixed(2)
    });

    // Trade activity (more trades during high volatility)
    const tradeCount = Math.floor(Math.random() * (isHighActivity ? 20 : 5));
    const volumeUSD = tradeCount * (Math.random() * 50000 + 10000);
    
    data.tradeActivity.push({
      date: date,
      trades: tradeCount,
      volumeUSD: Math.round(volumeUSD)
    });
  });

  // Generate monthly returns
  const monthlyData = {};
  data.navData.forEach(item => {
    const month = item.date.substring(0, 7); // YYYY-MM
    if (!monthlyData[month]) {
      monthlyData[month] = { start: item.nav, end: item.nav };
    }
    monthlyData[month].end = item.nav;
  });

  Object.keys(monthlyData).forEach(month => {
    const { start, end } = monthlyData[month];
    const monthlyReturn = ((end - start) / start * 100).toFixed(2);
    data.monthlyReturns.push({
      month: month,
      return: parseFloat(monthlyReturn)
    });
  });

  // Calculate KPIs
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
  const lastMonthReturn = data.monthlyReturns.length > 0 ? data.monthlyReturns[data.monthlyReturns.length - 1].return : 0;

  data.kpis = {
    aum: Math.round(cumulativeNAV),
    monthlyReturn: lastMonthReturn,
    sharpeDaily: (stdDev > 0 ? avgDailyReturn / stdDev : 0).toFixed(3),
    sharpeAnnual: (stdDev > 0 ? (avgDailyReturn / stdDev) * Math.sqrt(365) : 0).toFixed(2),
    sortino: (downstdDev > 0 ? avgDailyReturn / downstdDev : 0).toFixed(3),
    maxDrawdown: maxDrawdown.toFixed(2),
    trades30d: recentTrades,
    avgDailyReturn: (avgDailyReturn * 100).toFixed(3),
    volatility: (stdDev * 100).toFixed(3)
  };

  return data;
}

// Generate data for all vaults
const VAULT_DATA = {
  plvHEDGE: generateSampleData('plvHEDGE'),
  plvDOLO: generateSampleData('plvDOLO'),
  plvLOOP: generateSampleData('plvLOOP')
};

// Helper function to get vault data
function getVaultData(vaultSymbol) {
  return {
    config: VAULT_CONFIG[vaultSymbol],
    data: VAULT_DATA[vaultSymbol]
  };
}

// Helper function to format numbers
function formatNumber(num, decimals = 0) {
  if (num === null || num === undefined) return '--';
  
  if (Math.abs(num) >= 1e9) {
    return (num / 1e9).toFixed(decimals) + 'B';
  } else if (Math.abs(num) >= 1e6) {
    return (num / 1e6).toFixed(decimals) + 'M';
  } else if (Math.abs(num) >= 1e3) {
    return (num / 1e3).toFixed(decimals) + 'K';
  }
  return num.toLocaleString(undefined, { maximumFractionDigits: decimals });
}

// Helper function to format percentage
function formatPercentage(num, decimals = 2) {
  if (num === null || num === undefined) return '--';
  return `${num > 0 ? '+' : ''}${parseFloat(num).toFixed(decimals)}%`;
}

// Helper function to format currency
function formatCurrency(num, decimals = 0) {
  if (num === null || num === undefined) return '--';
  return `$${formatNumber(num, decimals)}`;
}

// Sample Dune SQL Queries for reference
const SAMPLE_QUERIES = {
  plvHEDGE: `
-- plvHEDGE Transfer Analysis (6 decimals)
WITH txs AS (
  SELECT t.block_time::date AS dt, t.tx_hash, t."from", t."to",
         (t.value::numeric / pow(10, 6)) AS value_adj
  FROM erc20_arbitrum.evt_Transfer t
  WHERE t.contract_address = 0x58bfc95a864e18e8f3041d2fcd3418f48393fe6a
),
flows AS (
  SELECT dt,
    SUM(CASE WHEN "to"   = 0x58bfc95a864e18e8f3041d2fcd3418f48393fe6a THEN value_adj ELSE 0 END) AS deposits,
    SUM(CASE WHEN "from" = 0x58bfc95a864e18e8f3041d2fcd3418f48393fe6a THEN value_adj ELSE 0 END) AS withdrawals
  FROM txs GROUP BY 1
)
SELECT dt, deposits, withdrawals,
       deposits - withdrawals AS netflow,
       SUM(deposits - withdrawals) OVER (ORDER BY dt) AS nav_proxy
FROM flows
ORDER BY dt;`,

  plvDOLO: `
-- plvDOLO Transfer Analysis (6 decimals)
WITH txs AS (
  SELECT t.block_time::date AS dt, t.tx_hash, t."from", t."to",
         (t.value::numeric / pow(10, 6)) AS value_adj
  FROM erc20_arbitrum.evt_Transfer t
  WHERE t.contract_address = 0xf84eaa0685626f84fe17bc6c3c9eb2ac8a90d3c1
),
flows AS (
  SELECT dt,
    SUM(CASE WHEN "to"   = 0xf84eaa0685626f84fe17bc6c3c9eb2ac8a90d3c1 THEN value_adj ELSE 0 END) AS deposits,
    SUM(CASE WHEN "from" = 0xf84eaa0685626f84fe17bc6c3c9eb2ac8a90d3c1 THEN value_adj ELSE 0 END) AS withdrawals
  FROM txs GROUP BY 1
)
SELECT dt, deposits, withdrawals,
       deposits - withdrawals AS netflow,
       SUM(deposits - withdrawals) OVER (ORDER BY dt) AS nav_proxy
FROM flows
ORDER BY dt;`,

  plvLOOP: `
-- plvLOOP Transfer Analysis (18 decimals)
WITH txs AS (
  SELECT t.block_time::date AS dt, t.tx_hash, t."from", t."to",
         (t.value::numeric / pow(10, 18)) AS value_adj
  FROM erc20_arbitrum.evt_Transfer t
  WHERE t.contract_address = 0x4a15404235f4a0bc2cbcf5ba7e92763cb8335660
),
flows AS (
  SELECT dt,
    SUM(CASE WHEN "to"   = 0x4a15404235f4a0bc2cbcf5ba7e92763cb8335660 THEN value_adj ELSE 0 END) AS deposits,
    SUM(CASE WHEN "from" = 0x4a15404235f4a0bc2cbcf5ba7e92763cb8335660 THEN value_adj ELSE 0 END) AS withdrawals
  FROM txs GROUP BY 1
)
SELECT dt, deposits, withdrawals,
       deposits - withdrawals AS netflow,
       SUM(deposits - withdrawals) OVER (ORDER BY dt) AS nav_proxy
FROM flows
ORDER BY dt;`
};