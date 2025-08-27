import 'package:flutter/foundation.dart';

class GroupManager extends ChangeNotifier {
  Group? _currentGroup;
  List<Group> _recentGroups = [];

  Group? get currentGroup => _currentGroup;
  List<Group> get recentGroups => _recentGroups;

  Future<Group> createGroup(String name, String category) async {
    // TODO: Implement actual group creation
    await Future.delayed(const Duration(seconds: 1));
    
    final group = Group(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      name: name,
      category: category,
      code: _generateGroupCode(),
      hostId: 'current-user-id',
      members: ['current-user-id'],
      createdAt: DateTime.now(),
    );
    
    _currentGroup = group;
    _recentGroups.insert(0, group);
    notifyListeners();
    
    return group;
  }

  String _generateGroupCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    final random = DateTime.now().millisecondsSinceEpoch;
    String result = '';
    
    for (int i = 0; i < 6; i++) {
      result += chars[(random + i) % chars.length];
    }
    
    return result;
  }

  Future<bool> joinGroup(String code) async {
    // TODO: Implement actual group joining
    await Future.delayed(const Duration(seconds: 1));
    
    // Simulate finding a group
    final group = Group(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      name: 'Joined Group',
      category: 'restaurant',
      code: code,
      hostId: 'other-user-id',
      members: ['other-user-id', 'current-user-id'],
      createdAt: DateTime.now(),
    );
    
    _currentGroup = group;
    _recentGroups.insert(0, group);
    notifyListeners();
    
    return true;
  }

  void leaveGroup() {
    _currentGroup = null;
    notifyListeners();
  }
}

class Group {
  final String id;
  final String name;
  final String category;
  final String code;
  final String hostId;
  final List<String> members;
  final DateTime createdAt;

  Group({
    required this.id,
    required this.name,
    required this.category,
    required this.code,
    required this.hostId,
    required this.members,
    required this.createdAt,
  });
}