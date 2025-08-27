import 'package:flutter/foundation.dart';

class AuthService extends ChangeNotifier {
  User? _currentUser;
  bool _isAuthenticated = false;

  User? get currentUser => _currentUser;
  bool get isAuthenticated => _isAuthenticated;

  Future<void> signIn(String email, String password) async {
    // TODO: Implement actual authentication
    await Future.delayed(const Duration(seconds: 1));
    
    _currentUser = User(
      id: '1',
      name: 'Demo User',
      email: email,
    );
    _isAuthenticated = true;
    notifyListeners();
  }

  Future<void> signUp(String name, String email, String password) async {
    // TODO: Implement actual user registration
    await Future.delayed(const Duration(seconds: 1));
    
    _currentUser = User(
      id: '1',
      name: name,
      email: email,
    );
    _isAuthenticated = true;
    notifyListeners();
  }

  Future<void> signOut() async {
    _currentUser = null;
    _isAuthenticated = false;
    notifyListeners();
  }
}

class User {
  final String id;
  final String name;
  final String email;

  User({
    required this.id,
    required this.name,
    required this.email,
  });
}