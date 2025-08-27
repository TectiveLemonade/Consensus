const { v4: uuidv4 } = require('uuid');
const DatabaseService = require('./DatabaseService');

class GroupManager {
  constructor(databaseService = null) {
    this.activeGroups = new Map(); // In-memory storage for active sessions
    this.userToGroup = new Map(); // Track which group each user is in
    this.db = databaseService || new DatabaseService();
  }

  generateGroupCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  async createGroup(hostUserId, groupData) {
    const groupId = uuidv4();
    let groupCode = this.generateGroupCode();
    
    // Ensure unique group code
    while (this.getGroupByCode(groupCode)) {
      groupCode = this.generateGroupCode();
    }

    // Extract data from Flutter's structure
    const settingsData = groupData.settings || {};
    
    const group = {
      id: groupId,
      code: groupCode,
      hostId: hostUserId,
      name: settingsData.name || `Group ${groupCode}`,
      category: settingsData.category || 'restaurant',
      settings: {
        maxMembers: settingsData.maxMembers || 10,
        decisionTimeout: settingsData.decisionTimeout || 300, // 5 minutes
        requireAllMembers: settingsData.requireAllMembers || false,
        ...settingsData
      },
      members: [{
        userId: hostUserId,
        name: groupData.hostName || 'Host',
        joinedAt: new Date(),
        isHost: true
      }],
      status: 'waiting', // waiting, deciding, completed
      decisionSession: null,
      createdAt: new Date(),
      lastActivity: new Date()
    };

    // Store in memory for active session
    this.activeGroups.set(groupId, group);
    this.userToGroup.set(hostUserId, groupId);

    // Persist to database
    await this.db.createGroup(group);

    console.log(`📝 Group created: ${groupCode} (${groupId})`);
    return group;
  }

  async joinGroup(userId, groupCode, userName) {
    const group = this.getGroupByCode(groupCode);
    
    if (!group) {
      throw new Error('Group not found');
    }

    if (group.members.length >= group.settings.maxMembers) {
      throw new Error('Group is full');
    }

    if (group.status === 'completed') {
      throw new Error('Group session has ended');
    }

    // Check if user already in group
    const existingMember = group.members.find(m => m.userId === userId);
    if (existingMember) {
      return group; // User already in group
    }

    // Add member to group
    const newMember = {
      userId: userId,
      name: userName || `User ${group.members.length + 1}`,
      joinedAt: new Date(),
      isHost: false
    };

    group.members.push(newMember);
    group.lastActivity = new Date();
    this.userToGroup.set(userId, group.id);

    // Update database
    await this.db.addGroupMember(group.id, newMember);

    console.log(`🤝 User ${userId} joined group: ${groupCode}`);
    return group;
  }

  async leaveGroup(userId, groupId) {
    const group = this.activeGroups.get(groupId);
    
    if (!group) {
      return null;
    }

    // Remove member from group
    group.members = group.members.filter(m => m.userId !== userId);
    this.userToGroup.delete(userId);

    // If host leaves, assign new host or close group
    if (group.hostId === userId) {
      if (group.members.length > 0) {
        const newHost = group.members[0];
        newHost.isHost = true;
        group.hostId = newHost.userId;
        console.log(`👑 New host assigned: ${newHost.name} for group ${group.code}`);
      } else {
        // No members left, close group
        this.activeGroups.delete(groupId);
        await this.db.updateGroupStatus(groupId, 'completed');
        console.log(`🏁 Group closed: ${group.code}`);
        return null;
      }
    }

    group.lastActivity = new Date();
    await this.db.removeGroupMember(group.id, userId);

    return group;
  }

  getGroupByCode(groupCode) {
    return Array.from(this.activeGroups.values())
      .find(group => group.code === groupCode);
  }

  getGroupById(groupId) {
    return this.activeGroups.get(groupId);
  }

  getUserGroup(userId) {
    const groupId = this.userToGroup.get(userId);
    return groupId ? this.activeGroups.get(groupId) : null;
  }

  async startDecisionSession(groupId, sessionData) {
    const group = this.activeGroups.get(groupId);
    
    if (!group) {
      throw new Error('Group not found');
    }

    if (group.status !== 'waiting') {
      throw new Error('Group is not ready for decisions');
    }

    const decisionSession = {
      id: uuidv4(),
      category: sessionData.category,
      options: sessionData.options,
      filters: sessionData.filters,
      memberDecisions: new Map(), // userId -> {optionId -> decision}
      startedAt: new Date(),
      status: 'active'
    };

    group.decisionSession = decisionSession;
    group.status = 'deciding';
    group.lastActivity = new Date();

    // Initialize empty decision maps for all members
    group.members.forEach(member => {
      decisionSession.memberDecisions.set(member.userId, new Map());
    });

    await this.db.createDecisionSession(group.id, decisionSession);

    console.log(`🎯 Decision session started for group: ${group.code}`);
    return decisionSession;
  }

  async recordSwipeDecision(userId, groupId, optionId, decision) {
    const group = this.activeGroups.get(groupId);
    
    if (!group || !group.decisionSession) {
      throw new Error('No active decision session');
    }

    const session = group.decisionSession;
    const userDecisions = session.memberDecisions.get(userId);
    
    if (!userDecisions) {
      throw new Error('User not in decision session');
    }

    // Record the decision
    userDecisions.set(optionId, {
      decision: decision, // 'like', 'dislike', 'love', 'skip'
      timestamp: new Date()
    });

    // Calculate progress
    const totalOptions = session.options.length;
    const userProgress = (userDecisions.size / totalOptions) * 100;

    // Check if all members have completed all decisions
    const allMembersComplete = group.members.every(member => {
      const memberDecisions = session.memberDecisions.get(member.userId);
      return memberDecisions && memberDecisions.size === totalOptions;
    });

    // Save to database
    await this.db.recordDecision(session.id, userId, optionId, decision);

    group.lastActivity = new Date();

    return {
      progress: Math.round(userProgress),
      totalMembers: group.members.length,
      allMembersComplete: allMembersComplete,
      allDecisions: allMembersComplete ? this.collectAllDecisions(session) : null
    };
  }

  collectAllDecisions(session) {
    const allDecisions = {};
    
    session.options.forEach(option => {
      allDecisions[option.id] = [];
      
      session.memberDecisions.forEach((userDecisions, userId) => {
        const userDecision = userDecisions.get(option.id);
        if (userDecision) {
          allDecisions[option.id].push({
            userId: userId,
            decision: userDecision.decision,
            timestamp: userDecision.timestamp
          });
        }
      });
    });

    return allDecisions;
  }

  async handleUserDisconnect(userId) {
    const groupId = this.userToGroup.get(userId);
    if (groupId) {
      const group = this.activeGroups.get(groupId);
      if (group) {
        // Mark user as disconnected but don't remove immediately
        const member = group.members.find(m => m.userId === userId);
        if (member) {
          member.disconnectedAt = new Date();
          console.log(`📵 User ${userId} disconnected from group: ${group.code}`);
        }

        // Clean up after 5 minutes of inactivity
        setTimeout(async () => {
          const currentGroup = this.activeGroups.get(groupId);
          if (currentGroup && member && member.disconnectedAt) {
            await this.leaveGroup(userId, groupId);
          }
        }, 5 * 60 * 1000); // 5 minutes
      }
    }
  }

  // Cleanup inactive groups
  async cleanupInactiveGroups() {
    const now = new Date();
    const inactiveThreshold = 30 * 60 * 1000; // 30 minutes

    for (const [groupId, group] of this.activeGroups.entries()) {
      const timeSinceActivity = now - group.lastActivity;
      
      if (timeSinceActivity > inactiveThreshold) {
        console.log(`🧹 Cleaning up inactive group: ${group.code}`);
        this.activeGroups.delete(groupId);
        
        // Remove all users from tracking
        group.members.forEach(member => {
          this.userToGroup.delete(member.userId);
        });
        
        // Update database
        await this.db.updateGroupStatus(groupId, 'timeout');
      }
    }
  }

  getActiveGroupsCount() {
    return this.activeGroups.size;
  }

  getTotalUsersCount() {
    return this.userToGroup.size;
  }
}

module.exports = GroupManager;