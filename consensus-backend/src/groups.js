const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

// Mock group manager for REST endpoints
// In production, this would interact with the same GroupManager instance as Socket.io
class RestGroupManager {
  constructor() {
    this.groups = new Map();
  }

  async getGroupByCode(code) {
    // In production, query database or active GroupManager
    return Array.from(this.groups.values()).find(g => g.code === code);
  }

  async createGroup(data) {
    const group = {
      id: uuidv4(),
      code: this.generateCode(),
      name: data.name,
      category: data.category || 'restaurant',
      hostId: data.hostId,
      members: [],
      settings: data.settings || {},
      createdAt: new Date(),
      status: 'waiting'
    };
    
    this.groups.set(group.id, group);
    return group;
  }

  generateCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}

const groupManager = new RestGroupManager();

// GET /api/groups/stats - Get platform statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = {
      totalGroups: 150,
      activeGroups: 23,
      completedDecisions: 127,
      averageGroupSize: 4.2,
      popularCategory: 'restaurant',
      timestamp: new Date()
    };
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/groups/:code - Get group info by code
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const group = await groupManager.getGroupByCode(code);
    
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    // Remove sensitive information
    const publicGroup = {
      code: group.code,
      name: group.name,
      category: group.category,
      memberCount: group.members.length,
      maxMembers: group.settings.maxMembers || 10,
      status: group.status,
      createdAt: group.createdAt
    };
    
    res.json(publicGroup);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch group' });
  }
});

// POST /api/groups - Create a new group (REST alternative to Socket.io)
router.post('/', async (req, res) => {
  try {
    const { name, category, hostName, settings } = req.body;
    
    // Validation
    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: 'Group name is required' });
    }
    
    const group = await groupManager.createGroup({
      name: name.trim(),
      category: category || 'restaurant',
      hostId: req.ip, // Use IP as temporary user ID
      settings: settings || {}
    });
    
    res.status(201).json({
      groupId: group.id,
      groupCode: group.code,
      message: 'Group created successfully',
      websocketUrl: `ws://localhost:3000`,
      instructions: 'Connect to WebSocket and emit "join-group" event to participate'
    });
    
  } catch (error) {
    console.error('Error creating group:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// GET /api/groups/:code/status - Check if group is ready for decisions
router.get('/:code/status', async (req, res) => {
  try {
    const { code } = req.params;
    const group = await groupManager.getGroupByCode(code);
    
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    res.json({
      status: group.status,
      memberCount: group.members.length,
      canStartDecision: group.members.length >= 2 && group.status === 'waiting',
      lastActivity: group.lastActivity || group.createdAt
    });
    
  } catch (error) {
    res.status(500).json({ error: 'Failed to check group status' });
  }
});

// POST /api/groups/:code/validate - Validate group code before joining
router.post('/:code/validate', async (req, res) => {
  try {
    const { code } = req.params;
    const group = await groupManager.getGroupByCode(code);
    
    if (!group) {
      return res.status(404).json({ 
        valid: false, 
        error: 'Group not found',
        message: 'Please check the group code and try again'
      });
    }
    
    if (group.status === 'completed') {
      return res.status(410).json({
        valid: false,
        error: 'Group expired',
        message: 'This group session has ended'
      });
    }
    
    if (group.members.length >= (group.settings.maxMembers || 10)) {
      return res.status(403).json({
        valid: false,
        error: 'Group full',
        message: 'This group has reached its maximum capacity'
      });
    }
    
    res.json({
      valid: true,
      group: {
        name: group.name,
        category: group.category,
        memberCount: group.members.length,
        maxMembers: group.settings.maxMembers || 10
      },
      message: 'Group is available to join'
    });
    
  } catch (error) {
    res.status(500).json({ 
      valid: false,
      error: 'Validation failed' 
    });
  }
});

module.exports = router;