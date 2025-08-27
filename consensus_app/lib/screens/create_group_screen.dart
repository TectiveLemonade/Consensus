import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../services/socket_service.dart';
import '../services/auth_service.dart';

class CreateGroupScreen extends StatefulWidget {
  const CreateGroupScreen({super.key});

  @override
  State<CreateGroupScreen> createState() => _CreateGroupScreenState();
}

class _CreateGroupScreenState extends State<CreateGroupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _groupNameController = TextEditingController();
  final _hostNameController = TextEditingController();
  String _selectedCategory = 'restaurant';
  int _maxMembers = 6;
  bool _isCreating = false;

  @override
  void dispose() {
    _groupNameController.dispose();
    _hostNameController.dispose();
    super.dispose();
  }

  void _createGroup() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isCreating = true;
    });

    final socketService = Provider.of<SocketService>(context, listen: false);
    
    // Check connection status first
    if (!socketService.isConnected) {
      _showErrorDialog('Not connected to server. Please check your internet connection and try again.');
      setState(() {
        _isCreating = false;
      });
      return;
    }
    
    try {
      // Create group via Socket.io with timeout
      final success = await socketService.createGroup(
        _hostNameController.text.trim(),
        {
          'name': _groupNameController.text.trim(),
          'category': _selectedCategory,
          'maxMembers': _maxMembers,
        },
      ).timeout(
        const Duration(seconds: 10),
        onTimeout: () {
          throw Exception('Group creation timed out. Please try again.');
        },
      );

      if (success) {
        // Wait for the group-created event or timeout
        _showSuccessDialog();
      } else {
        _showErrorDialog('Failed to send group creation request. Please check your connection.');
      }
      
    } catch (error) {
      _showErrorDialog(error.toString());
    } finally {
      setState(() {
        _isCreating = false;
      });
    }
  }

  void _showSuccessDialog() {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) => Consumer<SocketService>(
        builder: (context, socketService, child) {
          final groupData = socketService.groupData;
          
          if (groupData.isNotEmpty) {
            return AlertDialog(
              title: const Row(
                children: [
                  Icon(Icons.check_circle, color: Colors.green),
                  SizedBox(width: 8),
                  Text('Group Created!'),
                ],
              ),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Group Name: ${groupData['name'] ?? 'Unknown'}'),
                  const SizedBox(height: 8),
                  GestureDetector(
                    onTap: () => _copyGroupCode(socketService.currentGroupCode),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.primary.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                          color: Theme.of(context).colorScheme.primary.withOpacity(0.3),
                          width: 1,
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.code,
                            color: Theme.of(context).colorScheme.primary,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Code: ${socketService.currentGroupCode ?? 'Loading...'}',
                              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.bold,
                                color: Theme.of(context).colorScheme.primary,
                              ),
                            ),
                          ),
                          Icon(
                            Icons.copy,
                            color: Theme.of(context).colorScheme.primary,
                            size: 20,
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Icon(
                        Icons.touch_app,
                        size: 16,
                        color: Colors.grey[600],
                      ),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          'Tap the code above to copy it, then share with your friends!',
                          style: TextStyle(color: Colors.grey[600]),
                        ),
                      ),
                    ],
                  ),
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
          
          return const AlertDialog(
            title: Text('Creating Group...'),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                CircularProgressIndicator(),
                SizedBox(height: 16),
                Text('Setting up your group...'),
              ],
            ),
          );
        },
      ),
    );
  }

  Future<void> _copyGroupCode(String? groupCode) async {
    if (groupCode == null || groupCode.isEmpty) {
      _showSnackBar('Group code not available yet');
      return;
    }

    try {
      await Clipboard.setData(ClipboardData(text: groupCode));
      _showSnackBar('Group code "$groupCode" copied to clipboard!');
    } catch (e) {
      _showSnackBar('Failed to copy group code');
    }
  }

  void _showSnackBar(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        duration: const Duration(seconds: 2),
        behavior: SnackBarBehavior.floating,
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
        content: Text('Failed to create group: $error'),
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
        title: const Text('Create Group'),
        backgroundColor: Theme.of(context).colorScheme.primary,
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
                'Start a New Group',
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(
                'Create a group and invite friends to make decisions together',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Colors.grey[600],
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),
              
              // Group Name Field
              TextFormField(
                controller: _groupNameController,
                decoration: const InputDecoration(
                  labelText: 'Group Name',
                  hintText: 'e.g., "Friday Night Dinner"',
                  prefixIcon: Icon(Icons.group),
                  border: OutlineInputBorder(),
                ),
                validator: (value) {
                  if (value == null || value.trim().isEmpty) {
                    return 'Please enter a group name';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 16),
              
              // Host Name Field
              TextFormField(
                controller: _hostNameController,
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
              const SizedBox(height: 16),
              
              // Category Selection
              DropdownButtonFormField<String>(
                value: _selectedCategory,
                decoration: const InputDecoration(
                  labelText: 'Decision Category',
                  prefixIcon: Icon(Icons.category),
                  border: OutlineInputBorder(),
                ),
                items: const [
                  DropdownMenuItem(value: 'restaurant', child: Text('Restaurants')),
                  DropdownMenuItem(value: 'movie', child: Text('Movies')),
                  DropdownMenuItem(value: 'activity', child: Text('Activities')),
                ],
                onChanged: (value) {
                  setState(() {
                    _selectedCategory = value!;
                  });
                },
              ),
              const SizedBox(height: 16),
              
              // Max Members Slider
              Text(
                'Max Members: $_maxMembers',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              Slider(
                value: _maxMembers.toDouble(),
                min: 2,
                max: 10,
                divisions: 8,
                label: _maxMembers.toString(),
                onChanged: (value) {
                  setState(() {
                    _maxMembers = value.round();
                  });
                },
              ),
              const SizedBox(height: 32),
              
              // Create Button
              SizedBox(
                height: 56,
                child: ElevatedButton(
                  onPressed: _isCreating ? null : _createGroup,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Theme.of(context).colorScheme.primary,
                    foregroundColor: Colors.white,
                  ),
                  child: _isCreating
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
                            Text('Creating...'),
                          ],
                        )
                      : const Text(
                          'Create Group',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}