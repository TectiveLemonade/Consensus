const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
require('dotenv').config();

const GroupManager = require('./services/GroupManager');
const DecisionEngine = require('./services/DecisionEngine');
const DatabaseService = require('./services/DatabaseService');

class ConsensusServer {
  constructor() {
    this.app = express();
    this.server = http.createServer(this.app);
    this.io = socketIo(this.server, {
      cors: {
        origin: ["http://localhost:8080", "http://127.0.0.1:8080", "http://localhost:8081", "http://127.0.0.1:8081", "http://localhost:8082", "http://127.0.0.1:8082", "http://localhost:8083", "http://127.0.0.1:8083", "http://localhost:8084", "http://127.0.0.1:8084", "http://localhost:8085", "http://127.0.0.1:8085", "http://localhost:8086", "http://127.0.0.1:8086"],
        methods: ["GET", "POST"],
        credentials: true
      }
    });

    this.port = process.env.PORT || 3000;
    this.db = new DatabaseService();
    this.groupManager = new GroupManager(this.db);
    this.decisionEngine = new DecisionEngine();

    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeSocketHandlers();
  }

  initializeMiddleware() {
    // Security middleware
    this.app.use(helmet());
    this.app.use(compression());
    
    // CORS configuration for Flutter web
    this.app.use(cors({
      origin: ["http://localhost:8080", "http://127.0.0.1:8080", "http://localhost:8081", "http://127.0.0.1:8081", "http://localhost:8082", "http://127.0.0.1:8082", "http://localhost:8083", "http://127.0.0.1:8083", "http://localhost:8084", "http://127.0.0.1:8084", "http://localhost:8085", "http://127.0.0.1:8085", "http://localhost:8086", "http://127.0.0.1:8086"],
      credentials: true
    }));

    // Logging and parsing
    this.app.use(morgan('combined'));
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));

    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        version: '1.0.0'
      });
    });
  }

  initializeRoutes() {
    // API Routes
    this.app.use('/api/groups', require('./routes/groups'));
    this.app.use('/api/decisions', require('./routes/decisions'));
    this.app.use('/api/restaurants', require('./routes/restaurants'));

    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({ 
        error: 'Endpoint not found',
        message: 'The requested endpoint does not exist'
      });
    });

    // Global error handler
    this.app.use((err, req, res, next) => {
      console.error('Server Error:', err);
      res.status(500).json({ 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    });
  }

  initializeSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`👥 User connected: ${socket.id}`);

      // Group Management Events
      socket.on('create-group', async (data) => {
        try {
          console.log(`📝 Create group request received from ${socket.id}:`, JSON.stringify(data, null, 2));
          const group = await this.groupManager.createGroup(socket.id, data);
          socket.join(group.id);
          socket.emit('group-created', {
            groupId: group.id,
            groupCode: group.code,
            groupData: group
          });
          console.log(`🎯 Group created: ${group.code} by ${socket.id}`);
        } catch (error) {
          console.error(`❌ Create group error for ${socket.id}:`, error.message);
          console.error(`❌ Error stack:`, error.stack);
          socket.emit('error', { message: 'Failed to create group', error: error.message });
        }
      });

      socket.on('join-group', async (data) => {
        try {
          const group = await this.groupManager.joinGroup(socket.id, data.groupCode, data.userName);
          if (group) {
            socket.join(group.id);
            socket.emit('group-joined', { group });
            
            // Notify all group members
            socket.to(group.id).emit('member-joined', {
              memberId: socket.id,
              userName: data.userName,
              members: group.members
            });
            
            console.log(`🤝 User ${socket.id} joined group: ${group.code}`);
          } else {
            socket.emit('error', { message: 'Group not found' });
          }
        } catch (error) {
          socket.emit('error', { message: 'Failed to join group', error: error.message });
        }
      });

      socket.on('leave-group', async (data) => {
        try {
          const group = await this.groupManager.leaveGroup(socket.id, data.groupId);
          if (group) {
            socket.leave(data.groupId);
            socket.to(data.groupId).emit('member-left', {
              memberId: socket.id,
              members: group.members
            });
          }
        } catch (error) {
          socket.emit('error', { message: 'Failed to leave group', error: error.message });
        }
      });

      // Decision Session Events
      socket.on('start-decision', async (data) => {
        try {
          const recommendations = await this.decisionEngine.generateRecommendations(
            data.groupId, 
            data.category, 
            data.filters
          );
          
          await this.groupManager.startDecisionSession(data.groupId, {
            category: data.category,
            options: recommendations,
            filters: data.filters
          });

          // Notify all group members
          this.io.to(data.groupId).emit('decision-started', {
            category: data.category,
            options: recommendations,
            totalOptions: recommendations.length
          });

          console.log(`🎲 Decision session started for group: ${data.groupId}`);
        } catch (error) {
          socket.emit('error', { message: 'Failed to start decision', error: error.message });
        }
      });

      socket.on('submit-swipe', async (data) => {
        try {
          const result = await this.groupManager.recordSwipeDecision(
            socket.id,
            data.groupId,
            data.optionId,
            data.decision
          );

          // Notify group of progress
          socket.to(data.groupId).emit('member-swiped', {
            memberId: socket.id,
            progress: result.progress,
            totalMembers: result.totalMembers
          });

          // Check if consensus reached
          if (result.allMembersComplete) {
            const consensus = await this.decisionEngine.calculateConsensus(
              data.groupId,
              result.allDecisions
            );

            this.io.to(data.groupId).emit('consensus-reached', {
              results: consensus.topChoices,
              consensus: consensus
            });

            console.log(`🎊 Consensus reached for group: ${data.groupId}`);
          }
        } catch (error) {
          socket.emit('error', { message: 'Failed to record decision', error: error.message });
        }
      });

      // Disconnection handling
      socket.on('disconnect', () => {
        console.log(`👋 User disconnected: ${socket.id}`);
        this.groupManager.handleUserDisconnect(socket.id);
      });

      // Heartbeat for connection monitoring
      socket.on('ping', () => {
        socket.emit('pong', { timestamp: Date.now() });
      });
    });
  }

  async start() {
    try {
      // Initialize database
      await this.db.initialize();
      console.log('✅ Database initialized');

      // Start server
      this.server.listen(this.port, () => {
        console.log(`🚀 Consensus Backend Server running on port ${this.port}`);
        console.log(`🌐 Health check: http://localhost:${this.port}/health`);
        console.log(`🔗 Socket.io ready for connections`);
      });
    } catch (error) {
      console.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }
}

// Start the server
const server = new ConsensusServer();
server.start();

module.exports = ConsensusServer;