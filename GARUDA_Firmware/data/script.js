/**
 * GARUDA Security Toolkit - Enhanced Web Interface
 * Version 1.3 - Full Featured Release
 * 
 * Features:
 * - Comprehensive WiFi Security Scanning
 * - Vendor/OUI Lookup
 * - CSV Export
 * - Hidden SSID Detection
 * - Compliance Scoring (NIST, PCI DSS, ISO 27001)
 * - Scan History & Caching
 * - Professional Report Generation
 * - Mobile Responsive Design
 */

// ═══════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════

const CONFIG = {
    MOCK_MODE: false,
    VERSION: '1.3.0',
    API_TIMEOUT: 6000,
    POLL_INTERVAL: 1200,
    MAX_POLL_ATTEMPTS: 20,
    SCAN_HISTORY_MAX: 10,
    ANIMATION_SPEED: 300
};

// ═══════════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════════

const AppState = {
    currentNetworks: [],
    scanHistory: [],
    scanInProgress: false,
    totalScans: 0,
    selectedNetwork: null,
    deviceInfo: null,
    startTime: Date.now(),
    navigationHistory: ['dashboard']
};

// Load state from localStorage
function loadState() {
    try {
        const saved = localStorage.getItem('garuda_state');
        if (saved) {
            const data = JSON.parse(saved);
            AppState.scanHistory = data.scanHistory || [];
            AppState.totalScans = data.totalScans || 0;
        }
    } catch (e) {
        console.log('No saved state');
    }
}

function saveState() {
    try {
        localStorage.setItem('garuda_state', JSON.stringify({
            scanHistory: AppState.scanHistory.slice(0, CONFIG.SCAN_HISTORY_MAX),
            totalScans: AppState.totalScans
        }));
    } catch (e) {
        console.log('Failed to save state');
    }
}

// ═══════════════════════════════════════════════════════════════
// VENDOR/OUI DATABASE (MAC Address Lookup)
// ═══════════════════════════════════════════════════════════════

const OUI_DATABASE = {
    // TP-Link
    'B0:BE:76': 'TP-Link', '50:C7:BF': 'TP-Link', '14:CC:20': 'TP-Link',
    '64:70:02': 'TP-Link', 'F8:D1:11': 'TP-Link', 'C4:E9:84': 'TP-Link',
    '64:66:B3': 'TP-Link', 'F4:F2:6D': 'TP-Link', '98:DA:C4': 'TP-Link',
    'AC:84:C6': 'TP-Link', '60:E3:27': 'TP-Link', '30:B5:C2': 'TP-Link',
    '54:C8:0F': 'TP-Link', 'E8:DE:27': 'TP-Link', 'A8:57:4E': 'TP-Link',
    
    // D-Link
    '00:1A:2B': 'D-Link', '1C:7E:E5': 'D-Link', '00:26:5A': 'D-Link',
    '28:10:7B': 'D-Link', '00:1E:58': 'D-Link', '00:1B:11': 'D-Link',
    'FC:75:16': 'D-Link', '00:24:01': 'D-Link', 'B8:A3:86': 'D-Link',
    
    // Netgear
    '00:26:F2': 'Netgear', 'C0:3F:0E': 'Netgear', '00:1F:33': 'Netgear',
    '00:22:3F': 'Netgear', '20:4E:7F': 'Netgear', '84:1B:5E': 'Netgear',
    '9C:3D:CF': 'Netgear', 'E4:F4:C6': 'Netgear', '44:94:FC': 'Netgear',
    
    // Linksys
    '00:0F:66': 'Linksys', '00:14:BF': 'Linksys', '00:23:69': 'Linksys',
    '00:1C:10': 'Linksys', '00:25:9C': 'Linksys', 'C0:C1:C0': 'Linksys',
    
    // Cisco
    '00:00:0C': 'Cisco', '00:1A:A1': 'Cisco', '00:1D:7E': 'Cisco',
    '00:40:96': 'Cisco', '64:00:F1': 'Cisco', '00:0A:F7': 'Cisco',
    
    // Huawei
    '00:18:E7': 'Huawei', 'E8:08:8B': 'Huawei', 'BC:30:7D': 'Huawei',
    'F8:3D:FF': 'Huawei', '00:E0:FC': 'Huawei', '00:25:9E': 'Huawei',
    'FC:48:EF': 'Huawei', '20:F3:A3': 'Huawei', '48:46:FB': 'Huawei',
    '00:9A:CD': 'Huawei', '4C:B1:6C': 'Huawei', '80:FB:06': 'Huawei',
    
    // ZTE
    'AC:F1:DF': 'ZTE', '00:22:93': 'ZTE', '00:1E:73': 'ZTE',
    '34:4B:50': 'ZTE', '00:26:ED': 'ZTE', '78:31:C1': 'ZTE',
    
    // MikroTik
    '00:0C:42': 'MikroTik', 'E4:8D:8C': 'MikroTik', '4C:5E:0C': 'MikroTik',
    '00:19:15': 'MikroTik', '2C:C8:1B': 'MikroTik', 'D4:CA:6D': 'MikroTik',
    '48:8F:5A': 'MikroTik', '6C:3B:6B': 'MikroTik', '74:4D:28': 'MikroTik',
    'CC:2D:E0': 'MikroTik', 'B8:69:F4': 'MikroTik', 'DC:2C:6E': 'MikroTik',
    
    // Ubiquiti
    'AC:86:74': 'Ubiquiti', '18:E8:29': 'Ubiquiti', '00:15:6D': 'Ubiquiti',
    '04:18:D6': 'Ubiquiti', '24:A4:3C': 'Ubiquiti', '44:D9:E7': 'Ubiquiti',
    'F0:9F:C2': 'Ubiquiti', '80:2A:A8': 'Ubiquiti', 'B4:FB:E4': 'Ubiquiti',
    
    // ASUS
    '00:90:4C': 'ASUS', '00:1E:C2': 'ASUS', '08:60:6E': 'ASUS',
    '50:46:5D': 'ASUS', '00:0C:6E': 'ASUS', 'F8:32:E4': 'ASUS',
    '60:45:CB': 'ASUS', '00:17:0F': 'ASUS', '74:D0:2B': 'ASUS',
    'AC:9E:17': 'ASUS', 'C8:60:00': 'ASUS', '1C:87:2C': 'ASUS',
    
    // Tenda
    'C8:3A:35': 'Tenda', '00:B0:0C': 'Tenda', 'CC:2D:21': 'Tenda',
    '00:26:74': 'Tenda', '54:B8:0A': 'Tenda',
    
    // Belkin
    '00:1C:DF': 'Belkin', '08:86:3B': 'Belkin', '94:44:52': 'Belkin',
    'C0:56:27': 'Belkin', 'EC:1A:59': 'Belkin',
    
    // Espressif (ESP8266/ESP32)
    'DC:9F:DB': 'Espressif', '84:F3:EB': 'Espressif', 'CC:50:E3': 'Espressif',
    '18:FE:34': 'Espressif', '5C:CF:7F': 'Espressif', '2C:3A:E8': 'Espressif',
    'A4:CF:12': 'Espressif', '24:62:AB': 'Espressif', '60:01:94': 'Espressif',
    
    // Samsung
    '38:2C:4A': 'Samsung', '00:00:F0': 'Samsung', '00:13:77': 'Samsung',
    '00:16:32': 'Samsung', '00:26:37': 'Samsung', '78:D6:F0': 'Samsung',
    
    // Apple
    '00:03:93': 'Apple', '00:05:02': 'Apple', '00:0A:27': 'Apple',
    '00:0A:95': 'Apple', '00:0D:93': 'Apple', '00:11:24': 'Apple',
    '00:14:51': 'Apple', '00:16:CB': 'Apple', '00:17:F2': 'Apple',
    '00:19:E3': 'Apple', '00:1C:B3': 'Apple', '00:1D:4F': 'Apple',
    '00:1E:52': 'Apple', '00:1E:C2': 'Apple', '00:1F:5B': 'Apple',
    
    // Google/Nest
    '3C:5A:B4': 'Google', 'F4:F5:D8': 'Google', '94:EB:2C': 'Google',
    '00:1A:11': 'Google', '54:60:09': 'Google', 'A4:77:33': 'Google',
    '30:FD:38': 'Google', '18:D6:C7': 'Google Nest',
    
    // Xiaomi
    '00:EC:0A': 'Xiaomi', '04:CF:8C': 'Xiaomi', '0C:1D:AF': 'Xiaomi',
    '14:F6:5A': 'Xiaomi', '18:59:36': 'Xiaomi', '28:6C:07': 'Xiaomi',
    '34:80:B3': 'Xiaomi', '38:A4:ED': 'Xiaomi', '44:23:7C': 'Xiaomi',
    '58:44:98': 'Xiaomi', '64:B4:73': 'Xiaomi', '78:11:DC': 'Xiaomi',
    
    // Fiberhome
    '8C:59:DC': 'Fiberhome', '00:1A:DC': 'Fiberhome', '5C:63:BF': 'Fiberhome',
    'CC:7B:35': 'Fiberhome',
    
    // Ruijie
    '00:1F:64': 'Ruijie', '00:74:9C': 'Ruijie', '58:69:6C': 'Ruijie',
    
    // H3C
    '00:0F:E2': 'H3C', '3C:8C:40': 'H3C',
    
    // Aruba
    '00:0B:86': 'Aruba', '00:1A:1E': 'Aruba', '04:BD:88': 'Aruba',
    '18:64:72': 'Aruba', '24:DE:C6': 'Aruba', '6C:F3:7F': 'Aruba',
    
    // Intel
    '00:02:B3': 'Intel', '00:03:47': 'Intel', '00:0C:F1': 'Intel',
    '00:13:02': 'Intel', '00:13:20': 'Intel', '00:13:E8': 'Intel',
    
    // Qualcomm Atheros
    '00:03:7F': 'Atheros', '00:13:74': 'Atheros', '1C:65:9D': 'Atheros',
    
    // MediaTek
    '00:0C:E7': 'MediaTek', '00:13:92': 'MediaTek',
    
    // Realtek
    '00:E0:4C': 'Realtek', '48:5D:36': 'Realtek', '52:54:00': 'Realtek'
};

function getVendor(mac) {
    if (!mac) return 'Unknown';
    const prefix = mac.substring(0, 8).toUpperCase();
    return OUI_DATABASE[prefix] || 'Generic';
}

// ═══════════════════════════════════════════════════════════════
// COMPLIANCE & SECURITY STANDARDS
// ═══════════════════════════════════════════════════════════════

const STANDARDS = {
    NIST: {
        name: "NIST SP 800-153",
        desc: "Guidelines for Securing Wireless LANs",
        url: "https://csrc.nist.gov/publications/detail/sp/800-153/final"
    },
    PCI: {
        name: "PCI DSS v4.0",
        desc: "Payment Card Industry Data Security Standard",
        url: "https://www.pcisecuritystandards.org/document_library/"
    },
    ISO: {
        name: "ISO/IEC 27001:2022",
        desc: "Information Security Management",
        url: "https://www.iso.org/standard/27001"
    },
    INDONESIA: {
        name: "Permenkominfo 20/2016",
        desc: "Perlindungan Data Pribadi dalam Sistem Elektronik",
        url: "https://jdih.kominfo.go.id/"
    },
    CIS: {
        name: "CIS Controls v8",
        desc: "Center for Internet Security Controls",
        url: "https://www.cisecurity.org/controls"
    },
    WPS_CVE: {
        name: "CVE-2011-5053",
        desc: "WPS PIN Brute Force Vulnerability",
        url: "https://nvd.nist.gov/vuln/detail/CVE-2011-5053"
    },
    WEP_CVE: {
        name: "CVE-2001-0131",
        desc: "WEP RC4 Key Recovery",
        url: "https://nvd.nist.gov/vuln/detail/CVE-2001-0131"
    }
};

// ═══════════════════════════════════════════════════════════════
// NAVIGATION & UI
// ═══════════════════════════════════════════════════════════════

function showSection(sectionId, addToHistory = true) {
    // Track navigation history for back button
    if (addToHistory && AppState.navigationHistory[AppState.navigationHistory.length - 1] !== sectionId) {
        AppState.navigationHistory.push(sectionId);
        if (AppState.navigationHistory.length > 10) AppState.navigationHistory.shift();
    }

    // Update back button visibility
    updateBackButton();

    // Animate out
    document.querySelectorAll('.section.active').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(10px)';
    });

    setTimeout(() => {
    document.querySelectorAll('.section').forEach(el => el.classList.remove('active'));
        const target = document.getElementById(sectionId);
        if (target) {
            target.classList.add('active');
            target.style.opacity = '0';
            target.style.transform = 'translateY(10px)';
            
            // Animate in
            requestAnimationFrame(() => {
                target.style.transition = 'all 0.3s ease';
                target.style.opacity = '1';
                target.style.transform = 'translateY(0)';
            });
        }

        // Update nav
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const navItem = Array.from(document.querySelectorAll('.nav-item')).find(el => {
            const text = el.textContent.toLowerCase();
            if (sectionId === 'scanner') return text.includes('scan');
            if (sectionId === 'analysis') return text.includes('audit') || text.includes('analysis');
            if (sectionId === 'reports') return text.includes('report');
            if (sectionId === 'settings') return text.includes('setting');
            if (sectionId === 'history') return text.includes('history');
            return text.includes('dashboard') || text.includes('home');
        });
    if (navItem) navItem.classList.add('active');
    }, 150);

    // Update URL hash
    window.location.hash = sectionId;
}

function goBack() {
    if (AppState.navigationHistory.length > 1) {
        AppState.navigationHistory.pop(); // Remove current
        const prevSection = AppState.navigationHistory[AppState.navigationHistory.length - 1];
        showSection(prevSection, false);
    } else {
        showSection('dashboard', false);
    }
}

function updateBackButton() {
    const backBtn = document.getElementById('back-btn');
    if (backBtn) {
        backBtn.style.display = AppState.navigationHistory.length > 1 ? 'flex' : 'none';
    }
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        <span>${escapeHtml(message)}</span>
    `;
    document.body.appendChild(toast);
    
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function logSystem(msg, level = 'info') {
    const container = document.getElementById('log-content');
    if (!container) return;

    const now = new Date();
    const time = `[${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}]`;

    const entry = document.createElement('div');
    entry.className = 'log-entry log-new';
    entry.innerHTML = `<span class="log-time">${time}</span> <span class="log-${level}">${escapeHtml(msg)}</span>`;
    
    container.appendChild(entry);
    container.scrollTop = container.scrollHeight;

    // Remove animation class
    setTimeout(() => entry.classList.remove('log-new'), 500);

    // Keep log manageable
    while (container.children.length > 100) {
        container.removeChild(container.firstChild);
    }
}

// ═══════════════════════════════════════════════════════════════
// API COMMUNICATION
// ═══════════════════════════════════════════════════════════════

async function apiCall(endpoint, method = 'GET', body = null) {
    if (CONFIG.MOCK_MODE) return mockApi(endpoint, method, body);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CONFIG.API_TIMEOUT);

    try {
        const options = { method, signal: controller.signal };
        if (body) {
            options.headers = { 'Content-Type': 'application/json' };
            options.body = JSON.stringify(body);
        }

        const response = await fetch('/api/' + endpoint, options);
        clearTimeout(timeoutId);

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.json();
    } catch (e) {
        clearTimeout(timeoutId);
        if (e.name === 'AbortError') {
            console.log('Request timeout:', endpoint);
        }
        return null;
    }
}

// ═══════════════════════════════════════════════════════════════
// WIFI SCANNING
// ═══════════════════════════════════════════════════════════════

async function startScan() {
    if (AppState.scanInProgress) {
        showToast('Scan already in progress...', 'info');
        return;
    }

    AppState.scanInProgress = true;
    updateScanUI(true);
    logSystem('Initiating WiFi spectrum analysis...', 'info');

    // Trigger scan
    const init = await apiCall('scan', 'POST');
    if (!init || init.status === 'error') {
        showToast('Failed to start scan', 'error');
        finishScan();
        return;
    }

    logSystem('Scan triggered, polling for results...', 'info');
    await sleep(2500);

    // Poll for results
    let attempts = 0;
    let errors = 0;

    const poll = async () => {
        if (!AppState.scanInProgress) return;

        attempts++;
        updateScanProgress(Math.min(95, attempts * 5));

        if (attempts > CONFIG.MAX_POLL_ATTEMPTS) {
            showToast('Scan timeout', 'error');
            logSystem('Scan timeout after ' + attempts + ' attempts', 'error');
            finishScan();
            return;
        }

        const data = await apiCall('scan/results');

        if (!data) {
            errors++;
            if (errors > 5) {
                showToast('Connection lost', 'error');
                finishScan();
                return;
            }
            setTimeout(poll, CONFIG.POLL_INTERVAL);
            return;
        }

        errors = 0;

        if (data.status === 'scanning') {
            setTimeout(poll, CONFIG.POLL_INTERVAL);
                return;
            }

            if (data.status === 'error') {
            showToast('Scan failed on device', 'error');
            finishScan();
                return;
            }

        // Success!
        if (data.networks) {
            processScanResults(data.networks);
        }
    };

    poll();
}

function processScanResults(networks) {
    // Enrich networks with vendor info
    networks = networks.map(n => ({
        ...n,
        vendor: getVendor(n.bssid)
    }));

    AppState.currentNetworks = networks;
    AppState.totalScans++;

    // Count hidden networks
    const hiddenCount = networks.filter(n => n.hidden).length;
    if (hiddenCount > 0) {
        logSystem(`Detected ${hiddenCount} hidden network(s)`, 'warn');
    }

    // Add to history
    const historyEntry = {
        timestamp: Date.now(),
        count: networks.length,
        hiddenCount: hiddenCount,
        networks: networks.slice(0, 20) // Store top 20
    };
    AppState.scanHistory.unshift(historyEntry);
    if (AppState.scanHistory.length > CONFIG.SCAN_HISTORY_MAX) {
        AppState.scanHistory.pop();
    }

    saveState();
    renderNetworks(networks);
    updateDashboardStats();
    
    logSystem(`Scan complete! ${networks.length} networks discovered.`, 'success');
    showToast(`Found ${networks.length} networks`, 'success');
    
    finishScan();
}

function finishScan() {
    AppState.scanInProgress = false;
    updateScanUI(false);
}

function updateScanUI(scanning) {
    const panel = document.getElementById('scan-status-panel');
    const results = document.getElementById('scan-results-container');
    const btn = document.getElementById('btn-scan');

    if (scanning) {
        if (panel) panel.style.display = 'block';
        if (results) results.style.display = 'none';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Scanning...</span>';
        }
    } else {
        if (panel) panel.style.display = 'none';
        if (results) results.style.display = 'block';
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-radar"></i> <span>Start Scan</span>';
        }
    }
}

function updateScanProgress(percent) {
    const bar = document.getElementById('scan-progress-bar');
    const text = document.getElementById('scan-progress-text');
    if (bar) bar.style.width = percent + '%';
    if (text) text.textContent = percent + '%';
}

// ═══════════════════════════════════════════════════════════════
// NETWORK RENDERING
// ═══════════════════════════════════════════════════════════════

function renderNetworks(networks) {
    const tbody = document.getElementById('wifi-list');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (!networks || networks.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="6" class="empty-state">
                <i class="fas fa-wifi"></i>
                <p>No networks found</p>
            </td></tr>`;
        return;
    }

    // Sort by signal
    networks.sort((a, b) => b.rssi - a.rssi);

    networks.forEach((net, idx) => {
        const row = document.createElement('tr');
        row.className = 'network-row';
        row.style.setProperty('--delay', (idx * 50) + 'ms');

        const signalClass = net.rssi >= -60 ? 'signal-good' : net.rssi >= -75 ? 'signal-fair' : 'signal-poor';
        const encClass = getEncryptionClass(net.encryption);
        const scoreColor = getScoreColor(net.securityScore);
        const vendor = net.vendor || getVendor(net.bssid);

        row.innerHTML = `
            <td data-label="Network">
                <div class="network-info">
                    <strong class="ssid">${escapeHtml(net.ssid)}</strong>
                    ${net.hidden ? '<span class="tag tag-hidden">HIDDEN</span>' : ''}
                    <span class="bssid">${net.bssid}</span>
                    <span class="vendor-tag">${vendor}</span>
                </div>
            </td>
            <td data-label="Signal">
                <div class="signal-indicator ${signalClass}">
                    <div class="signal-bars">
                        <span></span><span></span><span></span><span></span>
                    </div>
                    <span class="signal-value">${net.rssi} dBm</span>
                </div>
            </td>
            <td data-label="Security">
                <span class="badge ${encClass}">${net.encryption}</span>
            </td>
            <td data-label="Channel">
                <span class="channel-badge">CH ${net.channel}</span>
            </td>
            <td data-label="Score">
                <div class="score-mini" style="--score-color: ${scoreColor}">
                    <svg viewBox="0 0 36 36">
                        <path class="score-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                        <path class="score-fill" stroke-dasharray="${net.securityScore}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                    </svg>
                    <span>${net.securityScore}</span>
                </div>
            </td>
            <td data-label="Action">
                <button class="btn btn-sm btn-analyze" onclick="analyzeNetwork(${idx})">
                    <i class="fas fa-microscope"></i>
                    <span>Analyze</span>
                </button>
            </td>
        `;
        
        tbody.appendChild(row);
    });

    // Update count
    const countEl = document.getElementById('network-count');
    if (countEl) countEl.textContent = networks.length;
}

function getEncryptionClass(enc) {
    if (enc === 'Open' || enc === 'WEP') return 'badge-critical';
    if (enc === 'WPA') return 'badge-warning';
    if (enc.includes('WPA3')) return 'badge-secure';
    return 'badge-secure';
}

// ═══════════════════════════════════════════════════════════════
// SECURITY ANALYSIS ENGINE
// ═══════════════════════════════════════════════════════════════

function analyzeNetwork(index) {
    const net = AppState.currentNetworks[index];
    if (!net) {
        showToast('Network not found. Please rescan.', 'error');
        return;
    }

    AppState.selectedNetwork = net;
    showSection('analysis');

    logSystem(`Initiating security audit: ${net.ssid}`, 'info');

    // Update UI
    document.getElementById('analysis-network-name').textContent = net.ssid;

    // Run analysis with animation
    setTimeout(() => {
        const report = runSecurityAudit(net);
        renderAnalysisReport(net, report);
        logSystem(`Audit complete: Grade ${report.grade}`, 'success');
    }, 500);
}

function runSecurityAudit(net) {
    const findings = [];
    const recommendations = [];
    const references = [];
    const breakdown = [];
    let totalScore = 0;

    // 1. ENCRYPTION (40 pts)
    const enc = assessEncryption(net.encryption);
    totalScore += enc.points;
    breakdown.push({ ...enc, category: 'Encryption Protocol', max: 40 });
    if (enc.finding) findings.push(enc.finding);
    if (enc.rec) recommendations.push(enc.rec);
    enc.refs?.forEach(r => references.push(r));

    // 2. AUTHENTICATION (15 pts)
    const auth = assessAuth(net);
    totalScore += auth.points;
    breakdown.push({ ...auth, category: 'Authentication', max: 15 });
    if (auth.rec) recommendations.push(auth.rec);

    // 3. SIGNAL QUALITY (10 pts)
    const signal = assessSignal(net.rssi);
    totalScore += signal.points;
    breakdown.push({ ...signal, category: 'Signal Quality', max: 10 });
    if (signal.rec) recommendations.push(signal.rec);

    // 4. CHANNEL (10 pts)
    const channel = assessChannel(net.channel);
    totalScore += channel.points;
    breakdown.push({ ...channel, category: 'Channel Optimization', max: 10 });
    if (channel.rec) recommendations.push(channel.rec);

    // 5. CONFIG SECURITY (15 pts)
    const config = assessConfig(net);
    totalScore += config.points;
    breakdown.push({ ...config, category: 'Configuration', max: 15 });
    config.findings?.forEach(f => findings.push(f));
    config.recs?.forEach(r => recommendations.push(r));
    config.refs?.forEach(r => references.push(r));

    // 6. COMPLIANCE (10 pts)
    const compliance = assessCompliance(net, totalScore);
    totalScore += compliance.points;
    breakdown.push({ ...compliance, category: 'Regulatory Compliance', max: 10 });
    compliance.refs?.forEach(r => references.push(r));

    totalScore = Math.max(0, Math.min(100, totalScore));

    return {
        score: totalScore,
        grade: getGrade(totalScore),
        rating: getRating(totalScore),
        breakdown,
        findings,
        recommendations,
        references: [...new Set(references)],
        timestamp: new Date().toISOString(),
        auditor: 'GARUDA v' + CONFIG.VERSION
    };
}

function assessEncryption(encryption) {
    const result = { points: 0, status: '', detail: '', severity: 'info', refs: [] };

    switch (encryption) {
        case 'WPA3':
        case 'WPA2/WPA3':
            result.points = 40;
            result.status = 'EXCELLENT';
            result.detail = 'WPA3-SAE provides state-of-the-art security with Simultaneous Authentication of Equals.';
            result.severity = 'good';
            result.refs = [STANDARDS.NIST];
            break;
        case 'WPA2':
            result.points = 35;
            result.status = 'GOOD';
            result.detail = 'WPA2-AES (CCMP) meets current industry standards.';
            result.severity = 'good';
            result.rec = { priority: 'LOW', action: 'Consider upgrading to WPA3 for enhanced security', ref: STANDARDS.NIST };
            result.refs = [STANDARDS.NIST, STANDARDS.PCI];
            break;
        case 'WPA':
            result.points = 15;
            result.status = 'DEPRECATED';
            result.detail = 'WPA-TKIP has known vulnerabilities (Beck-Tews attack).';
            result.severity = 'warn';
            result.finding = { id: 'ENC-001', title: 'Deprecated Encryption', severity: 'MEDIUM', desc: 'TKIP encryption is deprecated since 2012.' };
            result.rec = { priority: 'HIGH', action: 'Upgrade to WPA2-AES or WPA3 immediately', ref: STANDARDS.NIST };
            result.refs = [STANDARDS.NIST];
            break;
        case 'WEP':
            result.points = 5;
            result.status = 'CRITICAL';
            result.detail = 'WEP is fundamentally broken. Keys recoverable in minutes.';
            result.severity = 'crit';
            result.finding = { id: 'ENC-002', title: 'Broken Encryption', severity: 'CRITICAL', desc: 'WEP can be cracked in under 5 minutes using aircrack-ng.', cve: 'CVE-2001-0131' };
            result.rec = { priority: 'CRITICAL', action: 'Replace WEP with WPA2/WPA3 immediately!', ref: STANDARDS.WEP_CVE };
            result.refs = [STANDARDS.WEP_CVE, STANDARDS.NIST];
            break;
        case 'Open':
            result.points = 0;
            result.status = 'NONE';
            result.detail = 'No encryption. All traffic transmitted in cleartext.';
            result.severity = 'crit';
            result.finding = { id: 'ENC-003', title: 'No Encryption', severity: 'CRITICAL', desc: 'Network has no encryption. All data is exposed.' };
            result.rec = { priority: 'CRITICAL', action: 'Enable WPA2-AES or WPA3 encryption', ref: STANDARDS.PCI };
            result.refs = [STANDARDS.PCI, STANDARDS.ISO];
            break;
        default:
            result.points = 25;
            result.status = 'UNKNOWN';
            result.detail = `Unknown encryption type: ${encryption}`;
            result.severity = 'warn';
    }

    return result;
}

function assessAuth(net) {
    if (net.encryption === 'Open') {
        return { points: 0, status: 'NONE', detail: 'No authentication required.', severity: 'crit' };
    }
    if (net.encryption.includes('WPA3')) {
        return { points: 15, status: 'SAE', detail: 'Simultaneous Authentication of Equals provides strong key exchange.', severity: 'good' };
    }
    return {
        points: 12,
        status: 'PSK',
        detail: 'Pre-Shared Key authentication. Security depends on password strength.',
        severity: 'good',
        rec: { priority: 'MEDIUM', action: 'Use strong passphrase (12+ chars, mixed case, numbers, symbols)', ref: STANDARDS.CIS }
    };
}

function assessSignal(rssi) {
    if (rssi >= -50) return { points: 10, status: 'EXCELLENT', detail: `${rssi} dBm - Excellent coverage`, severity: 'good' };
    if (rssi >= -60) return { points: 8, status: 'GOOD', detail: `${rssi} dBm - Good signal strength`, severity: 'good' };
    if (rssi >= -70) return { points: 6, status: 'FAIR', detail: `${rssi} dBm - Acceptable, may have drops`, severity: 'warn' };
    if (rssi >= -80) return { points: 3, status: 'POOR', detail: `${rssi} dBm - Weak signal, expect issues`, severity: 'warn', rec: { priority: 'MEDIUM', action: 'Improve coverage with AP repositioning or mesh' } };
    return { points: 1, status: 'CRITICAL', detail: `${rssi} dBm - Very weak, unreliable`, severity: 'crit', rec: { priority: 'HIGH', action: 'Signal too weak for reliable operation' } };
}

function assessChannel(channel) {
    const nonOverlapping = [1, 6, 11];
    const isOptimal = nonOverlapping.includes(channel);
    const congestion = AppState.currentNetworks.filter(n => Math.abs(n.channel - channel) <= 2).length;

    if (isOptimal && congestion <= 3) {
        return { points: 10, status: 'OPTIMAL', detail: `Channel ${channel} is non-overlapping with low congestion.`, severity: 'good' };
    }
    if (isOptimal) {
        return { points: 7, status: 'CONGESTED', detail: `Channel ${channel} is correct but crowded (${congestion} peers).`, severity: 'warn', rec: { priority: 'LOW', action: 'Consider switching to less crowded channel' } };
    }
    return { points: 4, status: 'SUBOPTIMAL', detail: `Channel ${channel} causes adjacent channel interference.`, severity: 'warn', rec: { priority: 'MEDIUM', action: 'Switch to non-overlapping channel (1, 6, or 11)' } };
}

function assessConfig(net) {
    const result = { points: 0, status: '', detail: '', severity: 'info', findings: [], recs: [], refs: [] };
    let score = 15;
    const issues = [];

    // Check for default SSID
    const defaults = ['linksys', 'netgear', 'dlink', 'tp-link', 'default', 'setup', 'admin', 'tenda', 'huawei', 'zte'];
    if (defaults.some(d => net.ssid.toLowerCase().includes(d))) {
        score -= 5;
        issues.push('Default SSID detected');
        result.findings.push({ id: 'CFG-001', title: 'Default SSID', severity: 'LOW', desc: 'Using default SSID reveals router manufacturer.' });
        result.recs.push({ priority: 'LOW', action: 'Change SSID to a non-identifying name' });
    }

    // Hidden SSID check
    if (net.hidden) {
        issues.push('Hidden SSID (security by obscurity)');
        result.findings.push({ id: 'CFG-003', title: 'Hidden SSID', severity: 'INFO', desc: 'Hidden SSID provides minimal security. Clients still broadcast probe requests.' });
    }

    // WPS warning (inferred)
    if (net.encryption.includes('WPA') && !net.encryption.includes('WPA3')) {
        score -= 3;
        result.findings.push({ id: 'CFG-002', title: 'Potential WPS Risk', severity: 'MEDIUM', desc: 'WPS may be enabled. Verify and disable if not needed.' });
        result.recs.push({ priority: 'HIGH', action: 'Disable WPS in router settings', ref: STANDARDS.WPS_CVE });
        result.refs.push(STANDARDS.WPS_CVE);
    }

    result.points = Math.max(0, score);
    result.status = issues.length === 0 ? 'GOOD' : 'ISSUES';
    result.detail = issues.length ? issues.join('; ') : 'No configuration issues detected.';
    result.severity = issues.length > 1 ? 'warn' : 'good';

    return result;
}

function assessCompliance(net, currentScore) {
    const result = { points: 0, status: '', detail: '', severity: 'info', refs: [] };
    const compliant = [];

    if (net.encryption !== 'Open' && net.encryption !== 'WEP') {
        compliant.push('NIST 800-153');
        result.refs.push(STANDARDS.NIST);
    }
    if (net.encryption === 'WPA2' || net.encryption.includes('WPA3')) {
        compliant.push('PCI DSS 4.0');
        result.refs.push(STANDARDS.PCI);
    }
    if (currentScore >= 60) {
        compliant.push('ISO 27001');
        result.refs.push(STANDARDS.ISO);
    }
    if (net.encryption !== 'Open') {
        compliant.push('Permenkominfo');
        result.refs.push(STANDARDS.INDONESIA);
    }

    result.points = Math.min(10, compliant.length * 2.5);
    result.status = compliant.length >= 3 ? 'COMPLIANT' : compliant.length >= 1 ? 'PARTIAL' : 'NON-COMPLIANT';
    result.detail = compliant.length ? `Meets: ${compliant.join(', ')}` : 'Does not meet basic requirements.';
    result.severity = compliant.length >= 3 ? 'good' : compliant.length >= 1 ? 'warn' : 'crit';

    return result;
}

// ═══════════════════════════════════════════════════════════════
// ANALYSIS RENDERING
// ═══════════════════════════════════════════════════════════════

function renderAnalysisReport(net, report) {
    // Update score gauge
    const gauge = document.getElementById('score-gauge');
    const scoreNum = document.getElementById('score-number');
    const scoreRating = document.getElementById('score-rating');

    gauge.className = 'score-circle';
    gauge.classList.add('rating-' + (report.score >= 70 ? 'secure' : report.score >= 40 ? 'warning' : 'critical'));
    
    // Animate score
    animateValue(scoreNum, 0, report.score, 1000, v => getGrade(v));
    scoreRating.textContent = `${report.score}/100 - ${report.rating}`;
    scoreRating.style.color = getScoreColor(report.score);

    // Fill details
    const vendor = net.vendor || getVendor(net.bssid);
    document.getElementById('detail-mac').textContent = net.bssid;
    document.getElementById('detail-vendor').textContent = vendor;
    document.getElementById('detail-enc').textContent = net.encryption;
    document.getElementById('detail-signal').textContent = `${net.rssi} dBm`;

    // Render breakdown
    const detailsDiv = document.getElementById('analysis-details');
    const complianceList = document.getElementById('compliance-list');
    const recList = document.getElementById('rec-list');

    detailsDiv.style.display = 'block';
    complianceList.innerHTML = '';
    recList.innerHTML = '';

    // Score breakdown table
    complianceList.innerHTML = `<tr class="section-header"><td colspan="3"><i class="fas fa-chart-bar"></i> SECURITY SCORE BREAKDOWN</td></tr>`;

    report.breakdown.forEach(item => {
        const pct = Math.round((item.points / item.max) * 100);
        const color = item.severity === 'good' ? 'var(--success)' : item.severity === 'warn' ? 'var(--warning)' : item.severity === 'crit' ? 'var(--danger)' : 'var(--text-secondary)';
        const icon = item.severity === 'good' ? 'check-circle' : item.severity === 'warn' ? 'exclamation-triangle' : item.severity === 'crit' ? 'times-circle' : 'info-circle';

        complianceList.innerHTML += `
            <tr class="score-row">
                <td>
                    <i class="fas fa-${icon}" style="color: ${color}"></i>
                    <strong>${item.category}</strong>
                </td>
                <td class="score-cell">
                    <span style="color: ${color}">${item.status}</span>
                    <div class="score-bar-mini">
                        <div style="width: ${pct}%; background: ${color}"></div>
                    </div>
                    <small>${item.points}/${item.max} pts</small>
                </td>
                <td class="detail-cell">${item.detail}</td>
            </tr>
        `;
    });

    // Findings
    if (report.findings.length > 0) {
        complianceList.innerHTML += `<tr class="section-header findings"><td colspan="3"><i class="fas fa-bug"></i> VULNERABILITY FINDINGS (${report.findings.length})</td></tr>`;
        
        report.findings.forEach(f => {
            const sevColor = f.severity === 'CRITICAL' ? 'var(--danger)' : f.severity === 'MEDIUM' ? 'var(--warning)' : 'var(--text-secondary)';
            complianceList.innerHTML += `
                <tr class="finding-row" style="border-left: 3px solid ${sevColor}">
                    <td colspan="3">
                        <div class="finding-header">
                            <strong>[${f.id}] ${f.title}</strong>
                            <span class="severity-badge" style="background: ${sevColor}20; color: ${sevColor}">${f.severity}</span>
                        </div>
                        <p>${f.desc}</p>
                        ${f.cve ? `<a href="https://nvd.nist.gov/vuln/detail/${f.cve}" target="_blank" class="cve-link">${f.cve}</a>` : ''}
                    </td>
            </tr>
        `;
        });
    }

    // Recommendations
    recList.innerHTML = `<h4><i class="fas fa-clipboard-check"></i> REMEDIATION ACTIONS</h4>`;
    
    if (report.recommendations.length > 0) {
        report.recommendations.forEach((rec, i) => {
            const prioColor = rec.priority === 'CRITICAL' ? 'var(--danger)' : rec.priority === 'HIGH' ? 'var(--warning)' : rec.priority === 'MEDIUM' ? 'var(--accent-cyan)' : 'var(--text-secondary)';
            const prioIcon = rec.priority === 'CRITICAL' ? 'exclamation-circle' : rec.priority === 'HIGH' ? 'exclamation-triangle' : 'arrow-up';

            recList.innerHTML += `
                <div class="rec-item" style="--delay: ${i * 100}ms; border-left-color: ${prioColor}">
                    <div class="rec-header">
                        <i class="fas fa-${prioIcon}" style="color: ${prioColor}"></i>
                        <span class="rec-action">${rec.action}</span>
                        <span class="rec-priority" style="color: ${prioColor}">${rec.priority}</span>
                    </div>
                    ${rec.ref ? `<a href="${rec.ref.url}" target="_blank" class="rec-ref"><i class="fas fa-external-link-alt"></i> ${rec.ref.name}</a>` : ''}
                </div>
            `;
        });
    } else {
        recList.innerHTML += `<div class="rec-item good"><i class="fas fa-check-circle"></i> No critical issues found!</div>`;
    }

    // References
    if (report.references.length > 0) {
        recList.innerHTML += `<h4 style="margin-top: 25px;"><i class="fas fa-book"></i> COMPLIANCE REFERENCES</h4>`;
        recList.innerHTML += `<div class="ref-grid">`;
        report.references.forEach(ref => {
            recList.innerHTML += `
                <a href="${ref.url}" target="_blank" class="ref-card">
                    <strong>${ref.name}</strong>
                    <span>${ref.desc}</span>
                </a>
            `;
        });
        recList.innerHTML += `</div>`;
    }

    // Audit footer
    recList.innerHTML += `
        <div class="audit-footer">
            <p><strong>Audit Timestamp:</strong> ${new Date().toLocaleString('id-ID')}</p>
            <p><strong>Target:</strong> ${net.ssid} (${net.bssid})</p>
            <p><strong>Vendor:</strong> ${vendor}</p>
            <p><strong>Auditor:</strong> ${report.auditor}</p>
        </div>
    `;
}

// ═══════════════════════════════════════════════════════════════
// REPORT GENERATION
// ═══════════════════════════════════════════════════════════════

async function generateReport(format = 'txt') {
    if (AppState.currentNetworks.length === 0) {
        showToast('No scan data. Run a scan first.', 'error');
        return;
    }

    showToast('Generating report...', 'info');
    logSystem('Generating security report...', 'info');

    const report = buildReportData();

    if (format === 'json') {
        downloadReport(JSON.stringify(report, null, 2), 'garuda_report.json', 'application/json');
    } else if (format === 'csv') {
        const csv = buildCSVReport(report);
        downloadReport(csv, 'garuda_networks.csv', 'text/csv');
    } else if (format === 'pdf') {
        await generatePDFReport(report);
    } else {
        const txt = buildTextReport(report);
        downloadReport(txt, 'garuda_report.txt', 'text/plain');
    }

    logSystem('Report generated successfully', 'success');
    showToast('Report downloaded!', 'success');
}

function buildReportData() {
    return {
        metadata: {
            generated: new Date().toISOString(),
            version: CONFIG.VERSION,
            totalNetworks: AppState.currentNetworks.length
        },
        summary: {
            secure: AppState.currentNetworks.filter(n => n.securityScore >= 70).length,
            warning: AppState.currentNetworks.filter(n => n.securityScore >= 40 && n.securityScore < 70).length,
            critical: AppState.currentNetworks.filter(n => n.securityScore < 40).length,
            hidden: AppState.currentNetworks.filter(n => n.hidden).length
        },
        networks: AppState.currentNetworks.map(n => ({
            ssid: n.ssid,
            bssid: n.bssid,
            vendor: n.vendor || getVendor(n.bssid),
            encryption: n.encryption,
            channel: n.channel,
            rssi: n.rssi,
            securityScore: n.securityScore,
            grade: getGrade(n.securityScore),
            hidden: n.hidden || false
        })),
        compliance: {
            frameworks: ['NIST SP 800-153', 'PCI DSS v4.0', 'ISO 27001:2022', 'Permenkominfo 20/2016']
        }
    };
}

function buildTextReport(data) {
    let txt = '';
    txt += '═'.repeat(70) + '\n';
    txt += '          GARUDA WiFi Security Assessment Report\n';
    txt += '═'.repeat(70) + '\n\n';
    txt += `Generated: ${new Date().toLocaleString('id-ID')}\n`;
    txt += `Firmware: GARUDA v${CONFIG.VERSION}\n\n`;

    txt += '─'.repeat(70) + '\n';
    txt += 'EXECUTIVE SUMMARY\n';
    txt += '─'.repeat(70) + '\n';
    txt += `Total Networks Scanned: ${data.metadata.totalNetworks}\n`;
    txt += `  ✓ Secure (70+):      ${data.summary.secure}\n`;
    txt += `  ⚠ Warning (40-69):   ${data.summary.warning}\n`;
    txt += `  ✗ Critical (<40):    ${data.summary.critical}\n`;
    txt += `  👻 Hidden Networks:   ${data.summary.hidden}\n\n`;

    txt += '─'.repeat(70) + '\n';
    txt += 'NETWORK INVENTORY\n';
    txt += '─'.repeat(70) + '\n\n';

    data.networks.forEach((n, i) => {
        txt += `${i + 1}. ${n.ssid}${n.hidden ? ' [HIDDEN]' : ''}\n`;
        txt += `   BSSID: ${n.bssid}\n`;
        txt += `   Vendor: ${n.vendor}\n`;
        txt += `   Encryption: ${n.encryption}\n`;
        txt += `   Channel: ${n.channel} | Signal: ${n.rssi} dBm\n`;
        txt += `   Security Score: ${n.securityScore}/100 (Grade ${n.grade})\n\n`;
    });

    txt += '─'.repeat(70) + '\n';
    txt += 'COMPLIANCE FRAMEWORKS\n';
    txt += '─'.repeat(70) + '\n';
    txt += 'This assessment aligns with:\n';
    txt += '  • NIST SP 800-153 - Wireless LAN Security Guidelines\n';
    txt += '  • PCI DSS v4.0 Req 4.2 - Strong Cryptography\n';
    txt += '  • ISO/IEC 27001:2022 A.8.24 - Cryptography\n';
    txt += '  • Permenkominfo 20/2016 - Data Protection (Indonesia)\n\n';

    txt += '═'.repeat(70) + '\n';
    txt += '          Generated by GARUDA WiFi Security Toolkit\n';
    txt += '═'.repeat(70) + '\n';

    return txt;
}

function buildCSVReport(data) {
    const headers = ['SSID', 'BSSID', 'Vendor', 'Encryption', 'Channel', 'Signal (dBm)', 'Security Score', 'Grade', 'Hidden'];
    let csv = headers.join(',') + '\n';
    
    data.networks.forEach(n => {
        const row = [
            `"${n.ssid.replace(/"/g, '""')}"`,
            n.bssid,
            n.vendor,
            n.encryption,
            n.channel,
            n.rssi,
            n.securityScore,
            n.grade,
            n.hidden ? 'Yes' : 'No'
        ];
        csv += row.join(',') + '\n';
    });
    
    return csv;
}

async function generatePDFReport(data) {
    // Check if jsPDF is available
    if (!window.jspdf) {
        showToast('PDF library not loaded. Using print dialog...', 'info');
        logSystem('jsPDF not available, using print fallback', 'warn');
        generatePrintablePDF(data);
        return;
    }
    
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
    
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let y = margin;
    
    // Colors
    const primary = [0, 212, 170];
    const dark = [10, 14, 20];
    const gray = [120, 136, 153];
    const red = [255, 71, 87];
    const yellow = [255, 165, 2];
    const green = [46, 213, 115];
    
    // Helper functions
    const addPage = () => {
        doc.addPage();
        y = margin;
    };
    
    const checkPage = (needed = 30) => {
        if (y + needed > pageHeight - margin) addPage();
    };
    
    // ═══════════════════════════════════════════════════════════════
    // COVER PAGE
    // ═══════════════════════════════════════════════════════════════
    
    // Header background
    doc.setFillColor(...dark);
    doc.rect(0, 0, pageWidth, 80, 'F');
    
    // Logo placeholder (shield shape)
    doc.setFillColor(...primary);
    doc.circle(pageWidth / 2, 35, 15, 'F');
    doc.setFillColor(...dark);
    doc.circle(pageWidth / 2, 35, 10, 'F');
    doc.setFillColor(...primary);
    doc.circle(pageWidth / 2, 35, 5, 'F');
    
    // Title
    doc.setTextColor(...primary);
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.text('GARUDA', pageWidth / 2, 60, { align: 'center' });
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('WiFi Security Assessment Report', pageWidth / 2, 70, { align: 'center' });
    
    // Report info box
    y = 100;
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(margin, y, pageWidth - 2 * margin, 50, 3, 3, 'F');
    
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('COMPLIANCE ASSESSMENT REPORT', margin + 10, y + 15);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...gray);
    const reportDate = new Date().toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'short' });
    doc.text(`Generated: ${reportDate}`, margin + 10, y + 28);
    doc.text(`Report ID: GARUDA-${Date.now().toString(36).toUpperCase()}`, margin + 10, y + 38);
    doc.text(`Auditor: GARUDA Security Toolkit v${CONFIG.VERSION}`, margin + 10, y + 48);
    
    // Executive Summary
    y = 170;
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('EXECUTIVE SUMMARY', margin, y);
    
    y += 15;
    doc.setDrawColor(...primary);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    
    y += 15;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    const summaryText = `This security assessment analyzed ${data.metadata.totalNetworks} wireless networks in the target environment. The assessment evaluates encryption protocols, authentication mechanisms, signal quality, and compliance with industry security standards including NIST SP 800-153, PCI DSS v4.0, ISO/IEC 27001:2022, and Indonesian data protection regulations (Permenkominfo 20/2016).`;
    
    const summaryLines = doc.splitTextToSize(summaryText, pageWidth - 2 * margin);
    doc.text(summaryLines, margin, y);
    y += summaryLines.length * 5 + 10;
    
    // Stats boxes
    const boxWidth = (pageWidth - 2 * margin - 30) / 4;
    const stats = [
        { label: 'Total', value: data.metadata.totalNetworks, color: primary },
        { label: 'Secure', value: data.summary.secure, color: green },
        { label: 'Warning', value: data.summary.warning, color: yellow },
        { label: 'Critical', value: data.summary.critical, color: red }
    ];
    
    stats.forEach((stat, i) => {
        const x = margin + i * (boxWidth + 10);
        doc.setFillColor(...stat.color);
        doc.roundedRect(x, y, boxWidth, 35, 2, 2, 'F');
        
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text(String(stat.value), x + boxWidth / 2, y + 18, { align: 'center' });
        
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(stat.label, x + boxWidth / 2, y + 28, { align: 'center' });
    });
    
    // Compliance frameworks
    y += 55;
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Compliance Frameworks Applied', margin, y);
    
    y += 10;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...gray);
    
    const frameworks = [
        '• NIST SP 800-153: Guidelines for Securing Wireless Local Area Networks',
        '• PCI DSS v4.0 Requirement 4.2: Strong Cryptography for Transmission',
        '• ISO/IEC 27001:2022 Annex A.8.24: Use of Cryptography',
        '• Permenkominfo 20/2016: Personal Data Protection in Electronic Systems'
    ];
    frameworks.forEach(fw => {
        doc.text(fw, margin, y);
        y += 6;
    });
    
    // ═══════════════════════════════════════════════════════════════
    // NETWORK INVENTORY PAGE
    // ═══════════════════════════════════════════════════════════════
    
    addPage();
    
    // Header
    doc.setFillColor(...dark);
    doc.rect(0, 0, pageWidth, 25, 'F');
    doc.setTextColor(...primary);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('NETWORK INVENTORY', margin, 17);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text(`Page 2 | ${data.metadata.totalNetworks} Networks`, pageWidth - margin, 17, { align: 'right' });
    
    y = 40;
    
    // Table header
    const colWidths = [50, 40, 25, 20, 20, 15];
    const colX = [margin, margin + 50, margin + 90, margin + 115, margin + 135, margin + 155];
    const headers = ['SSID', 'BSSID', 'Vendor', 'Enc', 'Score', 'CH'];
    
    doc.setFillColor(245, 247, 250);
    doc.rect(margin, y, pageWidth - 2 * margin, 10, 'F');
    
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    headers.forEach((h, i) => {
        doc.text(h, colX[i] + 2, y + 7);
    });
    
    y += 12;
    
    // Table rows
    doc.setFont('helvetica', 'normal');
    data.networks.forEach((net, idx) => {
        checkPage(12);
        
        // Alternate row background
        if (idx % 2 === 0) {
            doc.setFillColor(252, 252, 252);
            doc.rect(margin, y - 3, pageWidth - 2 * margin, 10, 'F');
        }
        
        // Score color
        const scoreColor = net.securityScore >= 70 ? green : net.securityScore >= 40 ? yellow : red;
        
        doc.setTextColor(40, 40, 40);
        doc.setFontSize(7);
        
        // SSID (truncate if needed)
        const ssid = net.ssid.length > 20 ? net.ssid.substring(0, 18) + '...' : net.ssid;
        doc.text(ssid + (net.hidden ? ' [H]' : ''), colX[0] + 2, y + 4);
        
        // BSSID
        doc.setTextColor(...gray);
        doc.text(net.bssid, colX[1] + 2, y + 4);
        
        // Vendor
        doc.setTextColor(40, 40, 40);
        const vendor = (net.vendor || 'Unknown').substring(0, 10);
        doc.text(vendor, colX[2] + 2, y + 4);
        
        // Encryption
        doc.text(net.encryption, colX[3] + 2, y + 4);
        
        // Score with color
        doc.setTextColor(...scoreColor);
        doc.setFont('helvetica', 'bold');
        doc.text(String(net.securityScore), colX[4] + 2, y + 4);
        
        // Channel
        doc.setTextColor(40, 40, 40);
        doc.setFont('helvetica', 'normal');
        doc.text(String(net.channel), colX[5] + 2, y + 4);
        
        y += 10;
    });
    
    // ═══════════════════════════════════════════════════════════════
    // FINDINGS & RECOMMENDATIONS PAGE
    // ═══════════════════════════════════════════════════════════════
    
    addPage();
    
    // Header
    doc.setFillColor(...dark);
    doc.rect(0, 0, pageWidth, 25, 'F');
    doc.setTextColor(...primary);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('FINDINGS & RECOMMENDATIONS', margin, 17);
    
    y = 40;
    
    // Critical findings
    const criticalNets = data.networks.filter(n => n.securityScore < 40);
    const warningNets = data.networks.filter(n => n.securityScore >= 40 && n.securityScore < 70);
    
    if (criticalNets.length > 0) {
        doc.setFillColor(255, 240, 240);
        doc.roundedRect(margin, y, pageWidth - 2 * margin, 8 + criticalNets.length * 8, 2, 2, 'F');
        
        doc.setTextColor(...red);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text(`CRITICAL ISSUES (${criticalNets.length})`, margin + 5, y + 7);
        
        y += 12;
        doc.setTextColor(80, 80, 80);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        
        criticalNets.forEach(net => {
            const issue = net.encryption === 'Open' ? 'No encryption - data exposed' : 
                         net.encryption === 'WEP' ? 'WEP broken - can be cracked in minutes' : 
                         'Multiple security issues';
            doc.text(`• ${net.ssid}: ${issue}`, margin + 5, y);
            y += 8;
        });
        y += 10;
    }
    
    // Recommendations
    checkPage(60);
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('REMEDIATION RECOMMENDATIONS', margin, y);
    
    y += 12;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    
    const recommendations = [
        { priority: 'CRITICAL', text: 'Replace all WEP/Open networks with WPA2-AES or WPA3 immediately' },
        { priority: 'HIGH', text: 'Disable WPS (WiFi Protected Setup) on all access points' },
        { priority: 'HIGH', text: 'Change default SSIDs to non-identifying names' },
        { priority: 'MEDIUM', text: 'Use strong passphrases (12+ characters, mixed case, numbers, symbols)' },
        { priority: 'MEDIUM', text: 'Position APs on non-overlapping channels (1, 6, or 11)' },
        { priority: 'LOW', text: 'Consider upgrading WPA2 networks to WPA3 where supported' }
    ];
    
    recommendations.forEach(rec => {
        checkPage(15);
        const color = rec.priority === 'CRITICAL' ? red : rec.priority === 'HIGH' ? yellow : gray;
        
        doc.setFillColor(...color);
        doc.roundedRect(margin, y, 45, 6, 1, 1, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(6);
        doc.setFont('helvetica', 'bold');
        doc.text(rec.priority, margin + 22.5, y + 4.5, { align: 'center' });
        
        doc.setTextColor(40, 40, 40);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(rec.text, margin + 50, y + 4.5);
        
        y += 12;
    });
    
    // ═══════════════════════════════════════════════════════════════
    // FOOTER ON ALL PAGES
    // ═══════════════════════════════════════════════════════════════
    
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        
        // Footer line
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.3);
        doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
        
        // Footer text
        doc.setTextColor(...gray);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.text('GARUDA WiFi Security Toolkit | Compliance Assessment Report', margin, pageHeight - 10);
        doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
        
        // Confidential stamp
        doc.setTextColor(200, 200, 200);
        doc.setFontSize(6);
        doc.text('CONFIDENTIAL', pageWidth / 2, pageHeight - 10, { align: 'center' });
    }
    
    // Save
    const filename = `GARUDA_Security_Report_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(filename);
    
    } catch (error) {
        console.error('PDF generation error:', error);
        showToast('PDF error. Using print dialog...', 'error');
        generatePrintablePDF(data);
    }
}

// Fallback: Generate printable HTML page
function generatePrintablePDF(data) {
    const reportDate = new Date().toLocaleString('id-ID');
    const reportId = 'GARUDA-' + Date.now().toString(36).toUpperCase();
    
    let html = `
<!DOCTYPE html>
<html>
<head>
    <title>GARUDA Security Report</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; }
        .header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #00d4aa; }
        .logo { font-size: 36px; font-weight: bold; color: #00d4aa; }
        .subtitle { color: #666; margin-top: 5px; }
        .meta { background: #f5f7fa; padding: 15px; border-radius: 8px; margin-bottom: 25px; font-size: 12px; }
        h2 { color: #00d4aa; margin: 25px 0 15px; padding-bottom: 8px; border-bottom: 1px solid #ddd; }
        .stats { display: flex; gap: 15px; margin-bottom: 25px; }
        .stat-box { flex: 1; padding: 15px; text-align: center; border-radius: 8px; color: white; }
        .stat-box.total { background: #00d4aa; }
        .stat-box.secure { background: #2ed573; }
        .stat-box.warning { background: #ffa502; }
        .stat-box.critical { background: #ff4757; }
        .stat-value { font-size: 28px; font-weight: bold; }
        .stat-label { font-size: 11px; opacity: 0.9; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 11px; }
        th { background: #f0f0f0; padding: 10px; text-align: left; font-weight: 600; }
        td { padding: 8px 10px; border-bottom: 1px solid #eee; }
        tr:hover { background: #f9f9f9; }
        .score { font-weight: bold; padding: 3px 8px; border-radius: 4px; }
        .score-good { background: #d4edda; color: #155724; }
        .score-warn { background: #fff3cd; color: #856404; }
        .score-bad { background: #f8d7da; color: #721c24; }
        .finding { background: #fff0f0; border-left: 4px solid #ff4757; padding: 12px; margin-bottom: 10px; border-radius: 0 8px 8px 0; }
        .finding-title { font-weight: bold; color: #ff4757; }
        .rec { background: #f0fff4; border-left: 4px solid #00d4aa; padding: 12px; margin-bottom: 10px; border-radius: 0 8px 8px 0; }
        .frameworks { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .framework { background: #f5f7fa; padding: 10px; border-radius: 6px; font-size: 11px; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; font-size: 10px; color: #999; }
        .hidden-tag { background: #ffa502; color: white; padding: 2px 6px; border-radius: 3px; font-size: 9px; }
        @media print { 
            body { padding: 20px; } 
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="logo">🛡️ GARUDA</div>
        <div class="subtitle">WiFi Security Assessment Report</div>
    </div>
    
    <div class="meta">
        <strong>Report ID:</strong> ${reportId}<br>
        <strong>Generated:</strong> ${reportDate}<br>
        <strong>Auditor:</strong> GARUDA Security Toolkit v${CONFIG.VERSION}
    </div>
    
    <h2>📊 Executive Summary</h2>
    <div class="stats">
        <div class="stat-box total">
            <div class="stat-value">${data.metadata.totalNetworks}</div>
            <div class="stat-label">TOTAL</div>
        </div>
        <div class="stat-box secure">
            <div class="stat-value">${data.summary.secure}</div>
            <div class="stat-label">SECURE</div>
        </div>
        <div class="stat-box warning">
            <div class="stat-value">${data.summary.warning}</div>
            <div class="stat-label">WARNING</div>
        </div>
        <div class="stat-box critical">
            <div class="stat-value">${data.summary.critical}</div>
            <div class="stat-label">CRITICAL</div>
        </div>
    </div>
    
    <h2>📡 Network Inventory</h2>
    <table>
        <thead>
            <tr>
                <th>SSID</th>
                <th>BSSID</th>
                <th>Vendor</th>
                <th>Encryption</th>
                <th>CH</th>
                <th>Signal</th>
                <th>Score</th>
            </tr>
        </thead>
        <tbody>
            ${data.networks.map(n => `
            <tr>
                <td>${n.ssid} ${n.hidden ? '<span class="hidden-tag">HIDDEN</span>' : ''}</td>
                <td style="font-family: monospace; font-size: 10px;">${n.bssid}</td>
                <td>${n.vendor}</td>
                <td>${n.encryption}</td>
                <td>${n.channel}</td>
                <td>${n.rssi} dBm</td>
                <td><span class="score ${n.securityScore >= 70 ? 'score-good' : n.securityScore >= 40 ? 'score-warn' : 'score-bad'}">${n.securityScore}</span></td>
            </tr>
            `).join('')}
        </tbody>
    </table>
    
    ${data.summary.critical > 0 ? `
    <h2>⚠️ Critical Findings</h2>
    ${data.networks.filter(n => n.securityScore < 40).map(n => `
    <div class="finding">
        <div class="finding-title">${n.ssid}</div>
        <div>${n.encryption === 'Open' ? 'No encryption - all data transmitted in cleartext' : n.encryption === 'WEP' ? 'WEP encryption is broken - can be cracked in minutes' : 'Multiple security issues detected'}</div>
    </div>
    `).join('')}
    ` : ''}
    
    <h2>✅ Recommendations</h2>
    <div class="rec">Replace all WEP/Open networks with WPA2-AES or WPA3</div>
    <div class="rec">Disable WPS (WiFi Protected Setup) on all access points</div>
    <div class="rec">Use strong passphrases (12+ characters with mixed case, numbers, symbols)</div>
    <div class="rec">Position APs on non-overlapping channels (1, 6, or 11)</div>
    
    <h2>📋 Compliance Frameworks</h2>
    <div class="frameworks">
        <div class="framework"><strong>NIST SP 800-153</strong><br>Wireless LAN Security Guidelines</div>
        <div class="framework"><strong>PCI DSS v4.0</strong><br>Payment Card Security Standard</div>
        <div class="framework"><strong>ISO/IEC 27001:2022</strong><br>Information Security Management</div>
        <div class="framework"><strong>Permenkominfo 20/2016</strong><br>Personal Data Protection (Indonesia)</div>
    </div>
    
    <div class="footer">
        <p>CONFIDENTIAL - Generated by GARUDA WiFi Security Toolkit</p>
        <p>This report is for authorized security assessment purposes only.</p>
    </div>
    
    <div class="no-print" style="text-align: center; margin-top: 30px;">
        <button onclick="window.print()" style="background: #00d4aa; color: white; border: none; padding: 15px 40px; font-size: 16px; border-radius: 8px; cursor: pointer;">
            🖨️ Print / Save as PDF
        </button>
        <p style="margin-top: 10px; color: #666; font-size: 12px;">Use "Save as PDF" in print dialog</p>
    </div>
</body>
</html>`;
    
    // Open in new window for printing
    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
    } else {
        showToast('Please allow popups for PDF export', 'error');
    }
}

function downloadReport(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

// ═══════════════════════════════════════════════════════════════
// SCAN HISTORY
// ═══════════════════════════════════════════════════════════════

function renderHistory() {
    const container = document.getElementById('history-list');
    if (!container) return;

    if (AppState.scanHistory.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-history"></i>
                <p>No scan history yet</p>
            </div>`;
        return;
    }

    container.innerHTML = '';
    AppState.scanHistory.forEach((entry, idx) => {
        const date = new Date(entry.timestamp);
        const card = document.createElement('div');
        card.className = 'history-card';
        card.innerHTML = `
            <div class="history-header">
                <span class="history-date">${date.toLocaleDateString('id-ID')} ${date.toLocaleTimeString('id-ID')}</span>
                <span class="history-count">${entry.count} networks</span>
            </div>
            ${entry.hiddenCount ? `<div class="history-hidden"><i class="fas fa-ghost"></i> ${entry.hiddenCount} hidden</div>` : ''}
            <div class="history-preview">
                ${entry.networks.slice(0, 3).map(n => `<span class="badge ${getEncryptionClass(n.encryption)}">${escapeHtml(n.ssid.substring(0, 12))}</span>`).join('')}
                ${entry.count > 3 ? `<span class="more">+${entry.count - 3} more</span>` : ''}
            </div>
            <button class="btn btn-sm" onclick="loadHistoryEntry(${idx})">
                <i class="fas fa-eye"></i> View
            </button>
        `;
        container.appendChild(card);
    });
}

function loadHistoryEntry(idx) {
    const entry = AppState.scanHistory[idx];
    if (!entry) return;

    // Enrich with vendor info
    const networks = entry.networks.map(n => ({
        ...n,
        vendor: n.vendor || getVendor(n.bssid)
    }));

    AppState.currentNetworks = networks;
    renderNetworks(networks);
    showSection('scanner');
    showToast(`Loaded scan from ${new Date(entry.timestamp).toLocaleString('id-ID')}`, 'info');
}

function clearHistory() {
    if (confirm('Clear all scan history?')) {
        AppState.scanHistory = [];
        saveState();
        renderHistory();
        showToast('History cleared', 'info');
    }
}

// ═══════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════

function pad(n) { return n.toString().padStart(2, '0'); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function escapeHtml(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

function getScoreColor(score) {
    if (score >= 70) return 'var(--success)';
    if (score >= 40) return 'var(--warning)';
    return 'var(--danger)';
}

function getGrade(score) {
    if (score >= 90) return 'A+';
    if (score >= 85) return 'A';
    if (score >= 80) return 'A-';
    if (score >= 75) return 'B+';
    if (score >= 70) return 'B';
    if (score >= 65) return 'B-';
    if (score >= 60) return 'C+';
    if (score >= 55) return 'C';
    if (score >= 50) return 'C-';
    if (score >= 45) return 'D';
    return 'F';
}

function getRating(score) {
    if (score >= 70) return 'SECURE';
    if (score >= 40) return 'WARNING';
    return 'CRITICAL';
}

function animateValue(el, start, end, duration, formatter = v => v) {
    const range = end - start;
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(start + range * eased);
        
        el.textContent = formatter(current);
        
        if (progress < 1) requestAnimationFrame(update);
    }
    
    requestAnimationFrame(update);
}

function updateDashboardStats() {
    const scanCount = document.getElementById('scan-count-dash');
    if (scanCount) scanCount.textContent = AppState.totalScans;

    const uptime = document.getElementById('uptime');
    if (uptime) {
        const secs = Math.floor((Date.now() - AppState.startTime) / 1000);
        const mins = Math.floor(secs / 60);
        const hours = Math.floor(mins / 60);
        uptime.textContent = `${hours}h ${mins % 60}m`;
    }
}

// ═══════════════════════════════════════════════════════════════
// MOCK API
// ═══════════════════════════════════════════════════════════════

async function mockApi(endpoint, method, body) {
    await sleep(500);

    if (endpoint === 'scan') return { status: 'ok' };
    if (endpoint === 'scan/results') {
        const networks = [
            { ssid: 'CoffeeShop_Free', bssid: 'B0:BE:76:00:00:01', rssi: -55, channel: 6, encryption: 'Open', securityScore: 10, hidden: false },
            { ssid: 'Home_Network_5G', bssid: 'E4:8D:8C:00:00:02', rssi: -45, channel: 1, encryption: 'WPA2', securityScore: 78, hidden: false },
            { ssid: 'Corporate_Secure', bssid: 'AC:86:74:00:00:03', rssi: -60, channel: 11, encryption: 'WPA2/WPA3', securityScore: 92, hidden: false },
            { ssid: 'Legacy_Router', bssid: '00:1A:2B:00:00:04', rssi: -72, channel: 3, encryption: 'WEP', securityScore: 15, hidden: false },
            { ssid: '[Hidden Network]', bssid: '00:18:E7:00:00:05', rssi: -68, channel: 6, encryption: 'WPA2', securityScore: 65, hidden: true },
            { ssid: 'Guest_WiFi', bssid: 'C8:3A:35:00:00:06', rssi: -70, channel: 6, encryption: 'WPA', securityScore: 48, hidden: false }
        ];
        return { status: 'complete', networks };
    }
    if (endpoint === 'status') return { status: 'online', uptime: 3600, freeHeap: 35000 };
    if (endpoint === 'device') return { name: 'GARUDA', version: CONFIG.VERSION, mac: 'AA:BB:CC:DD:EE:FF' };

    return { status: 'ok' };
}

// ═══════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    loadState();
    
    logSystem('GARUDA Security Toolkit v' + CONFIG.VERSION);
    logSystem('Compliance: NIST • PCI DSS • ISO 27001', 'info');
    
    // Handle URL hash navigation
    if (window.location.hash) {
        showSection(window.location.hash.substring(1));
    }

    // Try to load cached results
    if (AppState.scanHistory.length > 0) {
        AppState.currentNetworks = AppState.scanHistory[0].networks || [];
        // Enrich with vendor
        AppState.currentNetworks = AppState.currentNetworks.map(n => ({
            ...n,
            vendor: n.vendor || getVendor(n.bssid)
        }));
        renderNetworks(AppState.currentNetworks);
    }

    renderHistory();
    updateDashboardStats();
    updateBackButton();

    // Periodic updates
    setInterval(updateDashboardStats, 60000);

    setTimeout(() => {
        logSystem('System ready', 'success');
    }, 500);
});

// Handle visibility change - refresh on return
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        updateDashboardStats();
    }
});

// Export functions for HTML onclick
window.showSection = showSection;
window.goBack = goBack;
window.startScan = startScan;
window.analyzeNetwork = analyzeNetwork;
window.generateReport = generateReport;
window.loadHistoryEntry = loadHistoryEntry;
window.clearHistory = clearHistory;
