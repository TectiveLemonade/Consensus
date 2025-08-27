import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:flutter_card_swiper/flutter_card_swiper.dart';
import '../services/socket_service.dart';
import '../widgets/decision_card.dart';
import '../widgets/group_progress_bar.dart';

class SwipeDecisionScreen extends StatefulWidget {
  final String groupId;
  
  const SwipeDecisionScreen({super.key, required this.groupId});

  @override
  State<SwipeDecisionScreen> createState() => _SwipeDecisionScreenState();
}

class _SwipeDecisionScreenState extends State<SwipeDecisionScreen> {
  final CardSwiperController _swiperController = CardSwiperController();
  List<Map<String, dynamic>> _options = [];
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    _loadOptions();
  }

  void _loadOptions() {
    final socketService = Provider.of<SocketService>(context, listen: false);
    final decisionProgress = socketService.decisionProgress;
    
    if (decisionProgress.containsKey('options')) {
      setState(() {
        _options = List<Map<String, dynamic>>.from(decisionProgress['options']);
      });
    }
  }

  bool _onSwipe(int index, int? previousIndex, CardSwiperDirection direction) {
    final socketService = Provider.of<SocketService>(context, listen: false);
    final option = _options[index];
    
    String decision;
    switch (direction) {
      case CardSwiperDirection.right:
        decision = 'like';
        _showFeedback('Liked!', Colors.green);
        break;
      case CardSwiperDirection.left:
        decision = 'dislike';
        _showFeedback('Passed', Colors.red);
        break;
      case CardSwiperDirection.top:
        decision = 'love';
        _showFeedback('Super Like!', Colors.purple);
        break;
      case CardSwiperDirection.bottom:
        decision = 'skip';
        _showFeedback('Skipped', Colors.grey);
        break;
      case CardSwiperDirection.none:
      default:
        decision = 'skip';
        break;
    }
    
    socketService.submitSwipeDecision(option['id'], decision);
    
    setState(() {
      _currentIndex++;
    });
    
    if (_currentIndex >= _options.length) {
      _onDecisionComplete();
    }
    
    return true;
  }

  void _showFeedback(String message, Color color) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: color,
        duration: const Duration(milliseconds: 500),
      ),
    );
  }

  void _onDecisionComplete() {
    // Navigate to waiting screen or results
    Navigator.pushReplacementNamed(context, '/results/${widget.groupId}');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Consumer<SocketService>(
          builder: (context, socketService, child) {
            final progress = socketService.decisionProgress;
            
            return Column(
              children: [
                // Header with group progress
                Container(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      Text(
                        'Finding Consensus',
                        style: Theme.of(context).textTheme.headlineSmall,
                      ),
                      const SizedBox(height: 8),
                      GroupProgressBar(
                        groupMembers: socketService.groupMembers,
                        memberProgress: progress['memberProgress'] ?? {},
                      ),
                    ],
                  ),
                ),
                
                // Swipe Cards Area
                Expanded(
                  child: _options.isEmpty
                      ? const Center(child: CircularProgressIndicator())
                      : Padding(
                          padding: const EdgeInsets.all(20),
                          child: CardSwiper(
                            controller: _swiperController,
                            cardsCount: _options.length,
                            numberOfCardsDisplayed: 2,
                            backCardOffset: const Offset(0, 35),
                            padding: const EdgeInsets.all(0),
                            onSwipe: _onSwipe,
                            cardBuilder: (context, index, horizontalThreshold, verticalThreshold) {
                              return DecisionCard(
                                option: _options[index],
                                onTap: () => _showOptionDetails(_options[index]),
                              );
                            },
                          ),
                        ),
                ),
                
                // Action Buttons
                Container(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    children: [
                      _buildActionButton(
                        Icons.close,
                        Colors.red,
                        () => _swiperController.swipe(CardSwiperDirection.left),
                      ),
                      _buildActionButton(
                        Icons.info_outline,
                        Colors.blue,
                        () => _showCurrentOptionDetails(),
                        isSmall: true,
                      ),
                      _buildActionButton(
                        Icons.skip_next,
                        Colors.grey,
                        () => _swiperController.swipe(CardSwiperDirection.bottom),
                        isSmall: true,
                      ),
                      _buildActionButton(
                        Icons.favorite,
                        Colors.green,
                        () => _swiperController.swipe(CardSwiperDirection.right),
                      ),
                    ],
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _buildActionButton(IconData icon, Color color, VoidCallback onPressed, {bool isSmall = false}) {
    final size = isSmall ? 48.0 : 64.0;
    final iconSize = isSmall ? 24.0 : 32.0;
    
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        shape: BoxShape.circle,
        border: Border.all(color: color, width: 2),
      ),
      child: IconButton(
        icon: Icon(icon, size: iconSize),
        color: color,
        onPressed: onPressed,
      ),
    );
  }

  void _showOptionDetails(Map<String, dynamic> option) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) => Container(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              option['name'],
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 16),
            // Add more details based on option type (restaurant, movie, activity)
            Text(option['description'] ?? 'No description available'),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Close'),
            ),
          ],
        ),
      ),
    );
  }

  void _showCurrentOptionDetails() {
    if (_currentIndex < _options.length) {
      _showOptionDetails(_options[_currentIndex]);
    }
  }

  @override
  void dispose() {
    _swiperController.dispose();
    super.dispose();
  }
}