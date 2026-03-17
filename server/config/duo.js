/* ============================================================
   BudgetWise — Duo Mobile 2FA Configuration
   
   ⚠️  Duo 配置说明:
   ⚠️  1. 在 .env 文件中设置 DUO_ENABLED=true 启用
   ⚠️  2. 填写 DUO_CLIENT_ID, DUO_CLIENT_SECRET, DUO_API_HOSTNAME
   ⚠️  3. 这些值从 Duo Admin Panel 获取
   ============================================================ */

const DUO_CONFIG = {
    enabled: process.env.DUO_ENABLED === 'true',
    clientId: process.env.DUO_CLIENT_ID || '',
    clientSecret: process.env.DUO_CLIENT_SECRET || '',
    apiHostname: process.env.DUO_API_HOSTNAME || '',
    redirectUri: process.env.DUO_REDIRECT_URI || 'http://localhost:3000/login.html'
};

let duoClient = null;

// Server-side state -> username mapping (eliminates localStorage dependency)
const pendingDuoStates = new Map();
const DUO_STATE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * 初始化 Duo Mobile 客户端
 */
function initDuo() {
    if (!DUO_CONFIG.enabled) {
        console.log('  ℹ️  Duo 2FA is DISABLED (set DUO_ENABLED=true in .env to enable)');
        return;
    }

    try {
        const { Client } = require('@duosecurity/duo_universal');
        duoClient = new Client({
            clientId: DUO_CONFIG.clientId,
            clientSecret: DUO_CONFIG.clientSecret,
            apiHost: DUO_CONFIG.apiHostname,
            redirectUrl: DUO_CONFIG.redirectUri
        });
        console.log('  ✅ Duo 2FA initialised');
    } catch (err) {
        console.warn('  ⚠️  Duo SDK not available, running in simulation mode:', err.message);
        DUO_CONFIG.enabled = false;
    }
}

/**
 * 生成 Duo 认证 URL
 * @param {string} username - 用户名
 * @returns {Object} { authUrl, state }
 */
async function createDuoAuthUrl(username) {
    if (!DUO_CONFIG.enabled || !duoClient) {
        // 模拟模式 — 直接返回 auto-approve URL
        return {
            authUrl: null,
            state: 'duo-simulated',
            simulated: true
        };
    }

    try {
        await duoClient.healthCheck();
        const state = duoClient.generateState();
        const authUrl = await duoClient.createAuthUrl(username, state);
        // Store state -> username mapping server-side
        pendingDuoStates.set(state, { username, createdAt: Date.now() });
        // Cleanup expired entries
        for (const [key, val] of pendingDuoStates) {
            if (Date.now() - val.createdAt > DUO_STATE_TTL) pendingDuoStates.delete(key);
        }
        return { authUrl, state, simulated: false };
    } catch (err) {
        console.error('⚠️ Duo authentication service is currently unavailable:', err.message);
        // Fail-closed mechanism for financial security
        throw new Error('Duo Security service is unreachable. Login is blocked to protect your account.');
    }
}

/**
 * 验证 Duo 回调
 * @param {string} duoCode - Duo 返回的授权码
 * @param {string} username - 用户名
 * @returns {boolean} 是否验证通过
 */
async function verifyDuoCallback(duoCode, username) {
    if (!DUO_CONFIG.enabled || !duoClient) {
        return { success: true };
    }

    try {
        const result = await duoClient.exchangeAuthorizationCodeFor2FAResult(duoCode, username);
        if (result && result.auth_result && result.auth_result.status === 'allow') {
            return { success: true };
        }
        return { success: false, reason: 'Duo authentication was not allowed' };
    } catch (err) {
        console.error('Duo verification failed:', err.message);
        // Return the exact error to help identify username mismatches
        return { success: false, reason: err.message };
    }
}

/**
 * 根据 state 获取并消费 pending 用户名
 */
function consumeDuoState(state) {
    const entry = pendingDuoStates.get(state);
    if (!entry) return null;
    pendingDuoStates.delete(state);
    if (Date.now() - entry.createdAt > DUO_STATE_TTL) return null;
    return entry.username;
}

module.exports = {
    DUO_CONFIG,
    initDuo,
    createDuoAuthUrl,
    verifyDuoCallback,
    consumeDuoState
};
