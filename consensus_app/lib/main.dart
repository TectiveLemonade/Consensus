import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'services/group_manager.dart';
import 'services/socket_service.dart';
import 'services/auth_service.dart';
import 'screens/splash_screen.dart';
import 'screens/onboarding_screen.dart';
import 'screens/home_screen.dart';
import 'screens/create_group_screen.dart';
import 'screens/join_group_screen.dart';
import 'screens/swipe_decision_screen.dart';
import 'screens/results_screen.dart';

void main() {
  runApp(const ConsensusApp());
}

class ConsensusApp extends StatelessWidget {
  const ConsensusApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthService()),
        ChangeNotifierProvider(create: (_) => GroupManager()),
        ChangeNotifierProvider(create: (_) => SocketService()),
      ],
      child: MaterialApp.router(
        title: 'Consensus',
        debugShowCheckedModeBanner: false,
        theme: _buildTheme(),
        routerConfig: _router,
      ),
    );
  }

  ThemeData _buildTheme() {
    return ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF6366F1), // Indigo primary
        brightness: Brightness.light,
      ),
      textTheme: GoogleFonts.interTextTheme(),
      useMaterial3: true,
      cardTheme: CardThemeData(
        elevation: 4,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 16),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
    );
  }

  static GoRouter get _router => GoRouter(
    initialLocation: '/splash',
    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/home',
        builder: (context, state) => const HomeScreen(),
      ),
      GoRoute(
        path: '/create-group',
        builder: (context, state) => const CreateGroupScreen(),
      ),
      GoRoute(
        path: '/join-group/:code',
        builder: (context, state) => JoinGroupScreen(
          groupCode: state.pathParameters['code'] ?? '',
        ),
      ),
      GoRoute(
        path: '/swipe/:groupId',
        builder: (context, state) => SwipeDecisionScreen(
          groupId: state.pathParameters['groupId'] ?? '',
        ),
      ),
      GoRoute(
        path: '/results/:groupId',
        builder: (context, state) => ResultsScreen(
          groupId: state.pathParameters['groupId'] ?? '',
        ),
      ),
    ],
  );
}