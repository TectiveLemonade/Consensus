import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../services/socket_service.dart';

class JoinGroupScreen extends StatefulWidget {
  final String groupCode;
  
  const JoinGroupScreen({super.key, required this.groupCode});

  @override
  State<JoinGroupScreen> createState() => _JoinGroupScreenState();
}

class _JoinGroupScreenState extends State<JoinGroupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _userNameController = TextEditingController();
  late final TextEditingController _groupCodeController;
  bool _isJoining = false;

  @override
  void initState() {
    super.initState();
    _groupCodeController = TextEditingController(text: widget.groupCode);
    
    // Pre-fill username if available
    _userNameController.text = 'User${DateTime.now().millisecondsSinceEpoch % 1000}';
  }

  @override
  void dispose() {
    _userNameController.dispose();
    _groupCodeController.dispose();
    super.dispose();
  }

  void _joinGroup() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isJoining = true;
    });

    final socketService = Provider.of<SocketService>(context, listen: false);
    
    // Check connection status first
    if (!socketService.isConnected) {
      _showErrorDialog('Not connected to server. Please check your internet connection and try again.');
      setState(() {
        _isJoining = false;
      });
      return;
    }
    
    try {
      // Join group via Socket.io with timeout
      final success = await socketService.joinGroup(
        _groupCodeController.text.trim().toUpperCase(),
        _userNameController.text.trim(),
      ).timeout(
        const Duration(seconds: 10),
        onTimeout: () {
          throw Exception('Group join timed out. Please try again.');
        },
      );

      if (success) {
        // Wait for the group-joined event or timeout
        _showJoiningDialog();
      } else {
        _showErrorDialog('Failed to send group join request. Please check your connection.');
      }
      
    } catch (error) {
      _showErrorDialog(error.toString());
    } finally {
      setState(() {
        _isJoining = false;
      });
    }
  }

  void _showJoiningDialog() {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) => Consumer<SocketService>(
        builder: (context, socketService, child) {
          final groupData = socketService.groupData;
          
          // If we successfully joined, show success
          if (groupData.isNotEmpty && socketService.groupMembers.isNotEmpty) {
            return AlertDialog(
              title: const Row(
                children: [
                  Icon(Icons.check_circle, color: Colors.green),
                  SizedBox(width: 8),
                  Text('Joined Group!'),
                ],
              ),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Group: ${groupData['name'] ?? 'Unknown Group'}'),
                  const SizedBox(height: 8),
                  Text('Members: ${socketService.groupMembers.length}'),
                  const SizedBox(height: 12),
                  const Text('You\'ve successfully joined the group. Wait for the host to start the decision process!'),
                ],
              ),
              actions: [
                TextButton(
                  onPressed: () {
                    Navigator.pop(context);
                    context.go('/home');
                  },
                  child: const Text('Back to Home'),
                ),
                ElevatedButton(
                  onPressed: () {
                    Navigator.pop(context);
                    // Navigate to group waiting screen
                    context.go('/swipe/${socketService.currentGroupCode}');
                  },
                  child: const Text('Go to Group'),
                ),
              ],
            );
          }
          
          // Show loading state
          return const AlertDialog(
            title: Text('Joining Group...'),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                CircularProgressIndicator(),
                SizedBox(height: 16),
                Text('Connecting to group...'),
              ],
            ),
          );
        },
      ),
    );
  }

  void _showErrorDialog(String error) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Row(
          children: [
            Icon(Icons.error, color: Colors.red),
            SizedBox(width: 8),
            Text('Error'),
          ],
        ),
        content: Text('Failed to join group: $error\n\nPlease check the group code and try again.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('OK'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Join Group'),
        backgroundColor: Theme.of(context).colorScheme.secondary,
        foregroundColor: Colors.white,
      ),
      body: Form(
        key: _formKey,
        child: Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'Join a Group',
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(
                'Enter the group code shared by your friend',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Colors.grey[600],
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),
              
              // Group Code Field
              TextFormField(
                controller: _groupCodeController,
                decoration: const InputDecoration(
                  labelText: 'Group Code',
                  hintText: 'e.g., ABC123',
                  prefixIcon: Icon(Icons.vpn_key),
                  border: OutlineInputBorder(),
                ),
                textCapitalization: TextCapitalization.characters,
                maxLength: 6,
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please enter the group code';
                  }
                  if (value.trim().length != 6) {
                    return 'Group code must be 6 characters';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              
              // User Name Field
              TextFormField(
                controller: _userNameController,
                decoration: const InputDecoration(
                  labelText: 'Your Name',
                  hintText: 'Enter your name',
                  prefixIcon: Icon(Icons.person),
                  border: OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please enter your name';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 32),
              
              // Join Button
              SizedBox(
                height: 56,
                child: ElevatedButton(
                  onPressed: _isJoining ? null : _joinGroup,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Theme.of(context).colorScheme.secondary,
                    foregroundColor: Colors.white,
                  ),
                  child: _isJoining
                      ? const Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                              ),
                            ),
                            SizedBox(width: 12),
                            Text('Joining...'),
                          ],
                        )
                      : const Text(
                          'Join Group',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                ),
              ),
              const SizedBox(height: 24),
              
              // Help text
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.secondary.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Column(
                  children: [
                    Icon(Icons.info_outline, size: 32),
                    SizedBox(height: 8),
                    Text(
                      'How to Join',
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'Ask the group creator for the 6-character group code, then enter it above along with your name.',
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}