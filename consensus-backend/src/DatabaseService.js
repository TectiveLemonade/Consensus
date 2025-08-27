const sqlite3 = require('sqlite3').verbose();
const { promisify } = require('util');
const path = require('path');

class DatabaseService {
  constructor() {
    this.db = null;
    this.dbPath = path.join(__dirname, '../../data/consensus.db');
  }

  async initialize() {
    return new Promise((resolve, reject) => {
      // Create data directory if it doesn't exist
      const fs = require('fs');
      const dataDir = path.dirname(this.dbPath);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          console.error('Error opening database:', err);
          reject(err);
        } else {
          console.log('📊 Connected to SQLite database');
          this.setupTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async setupTables() {
    const tables = [
      // Groups table
      `CREATE TABLE IF NOT EXISTS groups (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        host_id TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        settings TEXT, -- JSON
        status TEXT DEFAULT 'waiting',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,

      // Group members table
      `CREATE TABLE IF NOT EXISTS group_members (
        group_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        is_host BOOLEAN DEFAULT FALSE,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        left_at DATETIME NULL,
        PRIMARY KEY (group_id, user_id),
        FOREIGN KEY (group_id) REFERENCES groups(id)
      )`,

      // Decision sessions table
      `CREATE TABLE IF NOT EXISTS decision_sessions (
        id TEXT PRIMARY KEY,
        group_id TEXT NOT NULL,
        category TEXT NOT NULL,
        options TEXT NOT NULL, -- JSON array
        filters TEXT, -- JSON
        status TEXT DEFAULT 'active',
        started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME NULL,
        FOREIGN KEY (group_id) REFERENCES groups(id)
      )`,

      // Individual decisions table
      `CREATE TABLE IF NOT EXISTS decisions (
        session_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        option_id TEXT NOT NULL,
        decision TEXT NOT NULL, -- 'like', 'dislike', 'love', 'skip'
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (session_id, user_id, option_id),
        FOREIGN KEY (session_id) REFERENCES decision_sessions(id)
      )`,

      // Consensus results table
      `CREATE TABLE IF NOT EXISTS consensus_results (
        session_id TEXT PRIMARY KEY,
        results TEXT NOT NULL, -- JSON with full consensus data
        recommended_choice TEXT,
        consensus_level TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (session_id) REFERENCES decision_sessions(id)
      )`
    ];

    for (const tableSQL of tables) {
      await this.run(tableSQL);
    }

    // Create indexes for better performance
    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_groups_code ON groups(code)',
      'CREATE INDEX IF NOT EXISTS idx_groups_status ON groups(status)',
      'CREATE INDEX IF NOT EXISTS idx_group_members_group ON group_members(group_id)',
      'CREATE INDEX IF NOT EXISTS idx_decision_sessions_group ON decision_sessions(group_id)',
      'CREATE INDEX IF NOT EXISTS idx_decisions_session ON decisions(session_id)'
    ];

    for (const indexSQL of indexes) {
      await this.run(indexSQL);
    }

    console.log('✅ Database tables initialized');
  }

  // Promisify database methods
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // Group operations
  async createGroup(group) {
    await this.run(
      `INSERT INTO groups (id, code, host_id, name, category, settings, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        group.id,
        group.code,
        group.hostId,
        group.name,
        group.category,
        JSON.stringify(group.settings),
        group.status
      ]
    );

    // Add host as first member
    const host = group.members[0];
    await this.addGroupMember(group.id, host);
  }

  async addGroupMember(groupId, member) {
    await this.run(
      `INSERT OR REPLACE INTO group_members (group_id, user_id, name, is_host, joined_at)
       VALUES (?, ?, ?, ?, ?)`,
      [groupId, member.userId, member.name, member.isHost, member.joinedAt.toISOString()]
    );
  }

  async removeGroupMember(groupId, userId) {
    await this.run(
      `UPDATE group_members SET left_at = CURRENT_TIMESTAMP WHERE group_id = ? AND user_id = ?`,
      [groupId, userId]
    );
  }

  async updateGroupStatus(groupId, status) {
    await this.run(
      `UPDATE groups SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [status, groupId]
    );
  }

  // Decision session operations
  async createDecisionSession(groupId, session) {
    await this.run(
      `INSERT INTO decision_sessions (id, group_id, category, options, filters, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        session.id,
        groupId,
        session.category,
        JSON.stringify(session.options),
        JSON.stringify(session.filters),
        session.status
      ]
    );
  }

  async recordDecision(sessionId, userId, optionId, decision) {
    await this.run(
      `INSERT OR REPLACE INTO decisions (session_id, user_id, option_id, decision)
       VALUES (?, ?, ?, ?)`,
      [sessionId, userId, optionId, decision]
    );
  }

  async saveConsensusResult(sessionId, result) {
    await this.run(
      `INSERT OR REPLACE INTO consensus_results 
       (session_id, results, recommended_choice, consensus_level)
       VALUES (?, ?, ?, ?)`,
      [
        sessionId,
        JSON.stringify(result),
        result.recommendedChoice,
        result.consensusLevel
      ]
    );
  }

  // Analytics and reporting
  async getGroupStats() {
    const totalGroups = await this.get(
      'SELECT COUNT(*) as count FROM groups'
    );
    
    const activeGroups = await this.get(
      'SELECT COUNT(*) as count FROM groups WHERE status IN (?, ?)',
      ['waiting', 'deciding']
    );
    
    const completedSessions = await this.get(
      'SELECT COUNT(*) as count FROM decision_sessions WHERE status = ?',
      ['completed']
    );

    return {
      totalGroups: totalGroups.count,
      activeGroups: activeGroups.count,
      completedSessions: completedSessions.count,
      timestamp: new Date()
    };
  }

  async getRecentGroups(limit = 10) {
    const groups = await this.all(
      `SELECT g.*, COUNT(gm.user_id) as member_count
       FROM groups g
       LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.left_at IS NULL
       GROUP BY g.id
       ORDER BY g.created_at DESC
       LIMIT ?`,
      [limit]
    );

    return groups.map(group => ({
      ...group,
      settings: JSON.parse(group.settings || '{}')
    }));
  }

  // Cleanup old data
  async cleanupOldData(daysOld = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    // Clean up old completed groups
    await this.run(
      `DELETE FROM groups WHERE status = 'completed' AND updated_at < ?`,
      [cutoffDate.toISOString()]
    );

    console.log(`🧹 Cleaned up data older than ${daysOld} days`);
  }

  async close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) reject(err);
        else {
          console.log('📊 Database connection closed');
          resolve();
        }
      });
    });
  }
}

module.exports = DatabaseService;