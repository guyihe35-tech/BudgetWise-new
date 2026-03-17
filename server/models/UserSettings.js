/* ============================================================
   Model: UserSettings
   ============================================================ */

const { queryOne, run } = require('../config/db');

const UserSettings = {
    /**
     * 获取用户设置
     */
    get(userId) {
        const row = queryOne('SELECT * FROM user_settings WHERE user_id = ?', [userId]);
        if (!row) {
            return {
                theme: {
                    primary: '#2563eb',
                    accent: '#059669',
                    bg: '#f8f9fa',
                    card: '#ffffff',
                    text: '#1a1a2e'
                }
            };
        }
        return {
            theme: {
                primary: row.theme_primary,
                accent: row.theme_accent,
                bg: row.theme_bg,
                card: row.theme_card,
                text: row.theme_text
            }
        };
    },

    /**
     * 保存用户设置
     */
    save(userId, settings) {
        const theme = settings.theme || {};
        const existing = queryOne('SELECT id FROM user_settings WHERE user_id = ?', [userId]);

        if (existing) {
            run(
                `UPDATE user_settings SET 
         theme_primary = ?, theme_accent = ?, theme_bg = ?, theme_card = ?, theme_text = ?
         WHERE user_id = ?`,
                [
                    theme.primary || '#2563eb',
                    theme.accent || '#059669',
                    theme.bg || '#f8f9fa',
                    theme.card || '#ffffff',
                    theme.text || '#1a1a2e',
                    userId
                ]
            );
        } else {
            run(
                `INSERT INTO user_settings (user_id, theme_primary, theme_accent, theme_bg, theme_card, theme_text)
         VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    userId,
                    theme.primary || '#2563eb',
                    theme.accent || '#059669',
                    theme.bg || '#f8f9fa',
                    theme.card || '#ffffff',
                    theme.text || '#1a1a2e'
                ]
            );
        }

        return this.get(userId);
    }
};

module.exports = UserSettings;
