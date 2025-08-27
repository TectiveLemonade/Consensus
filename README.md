# Consensus - Group Decision Making App

A Flutter-based mobile and web application that helps groups make decisions together through real-time voting and consensus building.

## Features

✅ **Real-time Group Coordination** - Create and join groups with unique 6-character codes  
✅ **Cross-Platform Support** - Works on Flutter web, iOS, and Android  
✅ **Socket.io Integration** - Real-time communication between all group members  
✅ **Material Design 3** - Beautiful, modern UI with gradient themes  
✅ **Copy-to-Clipboard** - Easy sharing of group codes  
✅ **Robust Error Handling** - Comprehensive connection management and retries  
✅ **Web Scraping Ready** - Infrastructure for gathering restaurant/activity data  

## Architecture

### Frontend (Flutter)
- **Framework**: Flutter 3.35.2
- **State Management**: Provider pattern
- **Navigation**: Go Router for declarative routing
- **Real-time**: Socket.io client with auto-reconnection
- **UI**: Material Design 3 with Google Fonts

### Backend (Node.js)
- **Runtime**: Node.js with Express.js
- **Real-time**: Socket.io server with CORS support
- **Database**: SQLite with organized schema
- **Data Sources**: Web scraping services (Cheerio, Playwright)
- **Architecture**: Service-oriented with dependency injection

## Getting Started

### Backend Setup
```bash
cd consensus-backend
npm install
node src/server.js
```
Server runs on http://localhost:3000

### Frontend Setup
```bash
cd consensus_app
flutter pub get
flutter run -d chrome --web-port=8080
```
App runs on http://localhost:8080

## Core Functionality

### Group Creation
- Host creates a group with a name and settings
- System generates unique 6-character code (e.g., "ABC123")
- Copy-to-clipboard functionality for easy sharing

### Group Joining
- Members enter the 6-character group code
- Real-time updates when new members join
- Maximum member limits enforced

### Decision Process
- Host starts decision session with category selection
- All members participate in swipe-based voting
- Real-time progress tracking across all devices
- Consensus algorithm determines final results

## Development Status

**Phase 1: Core Infrastructure** ✅ Complete  
**Phase 2: Group Management** ✅ Complete  
**Phase 3: Decision Engine** 🚧 In Progress  

## Contributing

This project was developed collaboratively with Claude Code. All major features have been implemented with comprehensive error handling and real-time capabilities.

## License

MIT License - Feel free to use this code for your own group decision-making applications!

---

🤖 *Generated with Claude Code*

*Co-Authored-By: Claude <noreply@anthropic.com>*