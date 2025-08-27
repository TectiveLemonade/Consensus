import 'package:flutter/foundation.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'dart:convert';

class SocketService extends ChangeNotifier {
  late IO.Socket _socket;
  bool _isConnected = false;
  String? _currentGroupId;
  String? _currentGroupCode;
  Map<String, dynamic> _groupData = {};
  List<dynamic> _groupMembers = [];
  Map<String, dynamic> _decisionProgress = {};
  
  bool get isConnected => _isConnected;
  String? get currentGroupId => _currentGroupId;
  String? get currentGroupCode => _currentGroupCode;
  Map<String, dynamic> get groupData => _groupData;
  List<dynamic> get groupMembers => _groupMembers;
  Map<String, dynamic> get decisionProgress => _decisionProgress;

  SocketService() {
    _initializeSocket();
  }

  void _initializeSocket() {
    // Connect to our Consensus backend server
    const String backendUrl = 'http://localhost:3000';
    
    _socket = IO.io(backendUrl, <String, dynamic>{
      'autoConnect': true,
      'timeout': 20000,
      'reconnection': true,
      'reconnectionDelay': 1000,
      'reconnectionAttempts': 5,
      'forceNew': false,
    });

    _socket.on('connect', (_) {
      debugPrint('✅ Connected to server');
      _isConnected = true;
      notifyListeners();
    });

    _socket.on('disconnect', (reason) {
      debugPrint('❌ Disconnected from server. Reason: $reason');
      _isConnected = false;
      notifyListeners();
    });

    _socket.on('connect_error', (error) {
      debugPrint('❌ Connection error: $error');
      _isConnected = false;
      notifyListeners();
    });

    _socket.on('reconnect', (attemptNumber) {
      debugPrint('🔄 Reconnected after $attemptNumber attempts');
      _isConnected = true;
      notifyListeners();
    });

    _socket.on('reconnect_error', (error) {
      debugPrint('❌ Reconnection error: $error');
    });

    _socket.on('group-created', (data) {
      _handleGroupCreated(data);
    });

    _socket.on('group-joined', (data) {
      _handleGroupJoined(data);
    });

    _socket.on('member-joined', (data) {
      _handleMemberJoined(data);
    });

    _socket.on('decision-started', (data) {
      _handleDecisionStarted(data);
    });

    _socket.on('member-swiped', (data) {
      _handleMemberSwiped(data);
    });

    _socket.on('consensus-reached', (data) {
      _handleConsensusReached(data);
    });

    _socket.on('error', (data) {
      _handleError(data);
    });
  }

  // Group Management Methods
  Future<bool> createGroup(String hostName, Map<String, dynamic> settings) async {
    debugPrint('🔄 Creating group - Connected: $_isConnected');
    debugPrint('📤 Group data: hostName=$hostName, settings=$settings');
    
    // Wait a moment for connection to be established if needed
    if (!_isConnected) {
      debugPrint('⏳ Waiting for connection...');
      await Future.delayed(const Duration(milliseconds: 500));
      if (!_isConnected) {
        debugPrint('❌ Socket not connected! Cannot create group.');
        return false;
      }
    }
    
    try {
      _socket.emit('create-group', {
        'hostName': hostName,
        'settings': settings,
      });
      debugPrint('✅ Emitted create-group event');
      return true;
    } catch (error) {
      debugPrint('❌ Failed to emit create-group event: $error');
      return false;
    }
  }

  Future<bool> joinGroup(String groupCode, String userName) async {
    debugPrint('🔄 Joining group - Connected: $_isConnected');
    debugPrint('📤 Join data: groupCode=$groupCode, userName=$userName');
    
    // Wait a moment for connection to be established if needed
    if (!_isConnected) {
      debugPrint('⏳ Waiting for connection...');
      await Future.delayed(const Duration(milliseconds: 500));
      if (!_isConnected) {
        debugPrint('❌ Socket not connected! Cannot join group.');
        return false;
      }
    }
    
    try {
      _socket.emit('join-group', {
        'groupCode': groupCode,
        'userName': userName,
      });
      debugPrint('✅ Emitted join-group event');
      return true;
    } catch (error) {
      debugPrint('❌ Failed to emit join-group event: $error');
      return false;
    }
  }

  void leaveGroup() {
    if (_currentGroupId != null) {
      _socket.emit('leave-group', {'groupId': _currentGroupId});
      _currentGroupId = null;
      _currentGroupCode = null;
      _groupData = {};
      _groupMembers = [];
      notifyListeners();
    }
  }

  // Decision Session Methods
  void startDecisionSession(String category, Map<String, dynamic> filters) {
    if (_currentGroupId == null) return;
    
    _socket.emit('start-decision', {
      'groupId': _currentGroupId,
      'category': category,
      'filters': filters,
    });
  }

  void submitSwipeDecision(String optionId, String decision) {
    if (_currentGroupId == null) return;
    
    _socket.emit('submit-swipe', {
      'groupId': _currentGroupId,
      'optionId': optionId,
      'decision': decision, // 'like', 'dislike', or 'skip'
    });
  }

  // Event Handlers
  void _handleGroupCreated(dynamic data) {
    _currentGroupId = data['groupId'];
    _currentGroupCode = data['groupCode'];
    _groupData = data['groupData'];
    _groupMembers = [data['host']];
    notifyListeners();
  }

  void _handleGroupJoined(dynamic data) {
    final group = data['group'];
    _currentGroupId = group['id'];
    _currentGroupCode = group['code'];
    _groupData = group;
    _groupMembers = List.from(group['members'] ?? []);
    debugPrint('🎯 Successfully joined group: ${group['code']} (${group['id']})');
    notifyListeners();
  }

  void _handleMemberJoined(dynamic data) {
    _groupMembers = data['members'];
    notifyListeners();
  }

  void _handleDecisionStarted(dynamic data) {
    _decisionProgress = {
      'category': data['category'],
      'options': data['options'],
      'totalOptions': data['options'].length,
      'memberProgress': {},
    };
    notifyListeners();
  }

  void _handleMemberSwiped(dynamic data) {
    final String memberId = data['memberId'];
    final int progress = data['progress'];
    
    _decisionProgress['memberProgress'][memberId] = progress;
    notifyListeners();
  }

  void _handleConsensusReached(dynamic data) {
    _decisionProgress['results'] = data['results'];
    _decisionProgress['consensus'] = data['consensus'];
    notifyListeners();
  }

  void _handleError(dynamic data) {
    debugPrint('Socket Error: ${data['message']}');
    // TODO: Implement proper error handling
  }

  @override
  void dispose() {
    _socket.dispose();
    super.dispose();
  }
}