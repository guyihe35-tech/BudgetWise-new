/* ============================================================
   BudgetWise — Database Connection & Abstraction Layer
   
   ⚠️  云数据库替换指南 (Cloud Database Replacement Guide)
   ⚠️  当前使用本地 SQLite，方便开发和测试
   ⚠️  要切换到云数据库，只需修改本文件中标注 [CLOUD_DB] 的部分
   
   支持的云数据库:
   - MySQL / MariaDB   → 安装 mysql2 包
   - PostgreSQL        → 安装 pg 包
   - MongoDB           → 安装 mongodb 包
   ============================================================ */

const path = require('path');
const fs = require('fs');

// ─── [CLOUD_DB] 数据库配置 — 从 .env 文件读取 ───
const DB_CONFIG = {
    type: process.env.DB_TYPE || 'sqlite',        // 改为 'mysql' 或 'postgres'
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    name: process.env.DB_NAME || 'budgetwise',
    user: process.env.DB_USER || '',
    password: process.env.DB_PASSWORD || ''
};

let db = null;

/**
 * 初始化数据库连接
 * [CLOUD_DB] 替换为云数据库时，修改此函数
 */
async function initDatabase() {
    if (DB_CONFIG.type === 'sqlite') {
        // ─── SQLite 本地数据库 (开发/测试用) ───
        const Database = require('better-sqlite3');
        const dbPath = path.join(__dirname, '..', '..', 'data', 'budgetwise.db');

        // 确保 data 目录存在
        const dataDir = path.dirname(dbPath);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }

        db = new Database(dbPath);
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');

        // 执行建表 SQL
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf-8');
        db.exec(schema);

        console.log('  📦 Using SQLite database at:', dbPath);
    } else {
        // ─── [CLOUD_DB] 云数据库连接 ───
        // 
        // 请在这里添加你的云数据库连接代码
        // 
        // === MySQL 示例 ===
        // const mysql = require('mysql2/promise');
        // db = await mysql.createPool({
        //   host: DB_CONFIG.host,
        //   port: DB_CONFIG.port,
        //   database: DB_CONFIG.name,
        //   user: DB_CONFIG.user,
        //   password: DB_CONFIG.password,
        //   waitForConnections: true,
        //   connectionLimit: 10,
        // });
        //
        // === PostgreSQL 示例 ===
        // const { Pool } = require('pg');
        // db = new Pool({
        //   host: DB_CONFIG.host,
        //   port: DB_CONFIG.port,
        //   database: DB_CONFIG.name,
        //   user: DB_CONFIG.user,
        //   password: DB_CONFIG.password,
        // });
        //
        throw new Error(
            '请在 server/config/db.js 中配置你的云数据库连接，' +
            '或在 .env 文件中设置 DB_TYPE=sqlite 使用本地数据库'
        );
    }
}

/**
 * 执行查询 — 返回多行结果
 * @param {string} sql - SQL 查询语句
 * @param {Array} params - 参数数组
 * @returns {Array} 查询结果行
 * 
 * [CLOUD_DB] 替换为云数据库时，修改此函数
 * 例如 MySQL: const [rows] = await db.execute(sql, params); return rows;
 */
function queryAll(sql, params = []) {
    if (DB_CONFIG.type === 'sqlite') {
        return db.prepare(sql).all(...params);
    }
    // [CLOUD_DB] 在这里添加云数据库的查询逻辑
    throw new Error('Cloud DB queryAll not implemented');
}

/**
 * 执行查询 — 返回单行结果
 * @param {string} sql - SQL 查询语句
 * @param {Array} params - 参数数组
 * @returns {Object|null} 单行结果或 null
 * 
 * [CLOUD_DB] 替换为云数据库时，修改此函数
 */
function queryOne(sql, params = []) {
    if (DB_CONFIG.type === 'sqlite') {
        return db.prepare(sql).get(...params) || null;
    }
    // [CLOUD_DB] 在这里添加云数据库的查询逻辑
    throw new Error('Cloud DB queryOne not implemented');
}

/**
 * 执行 INSERT/UPDATE/DELETE — 返回操作结果
 * @param {string} sql - SQL 语句
 * @param {Array} params - 参数数组
 * @returns {Object} { lastInsertRowid, changes }
 * 
 * [CLOUD_DB] 替换为云数据库时，修改此函数
 */
function run(sql, params = []) {
    if (DB_CONFIG.type === 'sqlite') {
        const result = db.prepare(sql).run(...params);
        return {
            lastInsertRowid: result.lastInsertRowid,
            changes: result.changes
        };
    }
    // [CLOUD_DB] 在这里添加云数据库的执行逻辑
    throw new Error('Cloud DB run not implemented');
}

/**
 * 获取原始数据库连接 (用于事务等高级操作)
 */
function getDb() {
    return db;
}

module.exports = {
    initDatabase,
    queryAll,
    queryOne,
    run,
    getDb
};
