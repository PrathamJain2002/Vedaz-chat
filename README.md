# Vedaz Chatbot - Real-time 1:1 Chat App

A real-time chat application built with React Native (mobile) and Node.js (backend) featuring Socket.IO for real-time messaging, JWT authentication, and MongoDB database.

## Features

- 🔐 **Authentication**: JWT-based register/login
- 👥 **User Management**: Browse and select users to chat with
- 💬 **Real-time Messaging**: Instant message delivery with Socket.IO
- 📱 **Mobile-First**: React Native app for iOS and Android
- 🗄️ **Data Persistence**: MongoDB storage for messages and user data
- 📊 **Status Indicators**: Online/offline status, typing indicators
- ✅ **Message Receipts**: Delivery and read confirmations

## Project Structure

```
vedaz-chatbot/
├── server/          # Node.js + Express + Socket.IO backend
├── mobile/          # React Native mobile app
├── shared/          # Common types and utilities
└── README.md        # This file
```

## Tech Stack

### Backend
- **Node.js** + **Express**
- **Socket.IO** for real-time communication
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **bcrypt** for password hashing

### Frontend
- **React Native** (Expo)
- **Socket.IO Client**
- **AsyncStorage** for local data
- **React Navigation** for routing

## Prerequisites

- Node.js (v16+)
- MongoDB (local or Atlas)
- React Native development environment
- Expo CLI (for mobile development)

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Environment Setup

#### Server (.env)
```bash
cd server
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
```

#### Mobile (.env)
```bash
cd mobile
cp .env.example .env
# Edit .env with your server URL
```

### 3. Start Development Servers

```bash
# Terminal 1: Start backend server
npm run dev:server

# Terminal 2: Start mobile app
npm run dev:mobile
```

## API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login

### Users
- `GET /users` - Get all users (authenticated)

### Conversations
- `GET /conversations/:id/messages` - Get conversation messages
- `POST /conversations/:id/messages` - Send message

## Socket Events

### Client → Server
- `message:send` - Send new message
- `typing:start` - Start typing indicator
- `typing:stop` - Stop typing indicator
- `message:read` - Mark message as read

### Server → Client
- `message:new` - Receive new message
- `typing:start` - User started typing
- `typing:stop` - User stopped typing
- `message:read` - Message read confirmation

## Database Schema

### Users
```javascript
{
  _id: ObjectId,
  username: String,
  email: String,
  password: String (hashed),
  avatar: String,
  isOnline: Boolean,
  lastSeen: Date
}
```

### Messages
```javascript
{
  _id: ObjectId,
  conversationId: ObjectId,
  senderId: ObjectId,
  content: String,
  timestamp: Date,
  isRead: Boolean,
  deliveredAt: Date,
  readAt: Date
}
```

### Conversations
```javascript
{
  _id: ObjectId,
  participants: [ObjectId],
  lastMessage: ObjectId,
  lastMessageAt: Date
}
```

## Sample Users

The app comes with sample users for testing:
- **john_doe** / **password123**
- **jane_smith** / **password123**
- **bob_wilson** / **password123**

## Development

### Backend Development
```bash
cd server
npm run dev          # Start with nodemon
npm run build        # Build for production
npm start           # Start production build
```

### Mobile Development
```bash
cd mobile
npm start           # Start Expo development server
npm run android     # Run on Android emulator
npm run ios         # Run on iOS simulator
```

## Environment Variables

### Server (.env)
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/vedaz-chat
JWT_SECRET=your-super-secret-jwt-key
NODE_ENV=development
```

### Mobile (.env)
```env
EXPO_PUBLIC_SERVER_URL=http://localhost:3000
EXPO_PUBLIC_SOCKET_URL=http://localhost:3000
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions, please open an issue on GitHub.
