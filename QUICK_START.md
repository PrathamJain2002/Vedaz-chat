# Quick Start Guide - Vedaz Chatbot

## 🚀 Get Started in 5 Minutes

### Prerequisites
- Node.js (v16+)
- MongoDB (local or Atlas)
- Expo CLI: `npm install -g @expo/cli`

### 1. Setup Environment Variables

#### Backend (.env)
```bash
cd server
cp env.example .env
# Edit .env with your MongoDB URI and JWT secret
```

#### Mobile (.env)
```bash
cd mobile
cp env.example .env
# Edit .env with your server URL
```

### 2. Install & Start (Windows)
```bash
# Double-click start.bat or run:
start.bat
```

### 3. Install & Start (Mac/Linux)
```bash
# Make executable and run:
chmod +x start.sh
./start.sh
```

### 4. Manual Setup
```bash
# Install all dependencies
npm run install:all

# Terminal 1: Start backend
npm run dev:server

# Terminal 2: Start mobile
npm run dev:mobile
```

### 5. Test the App

#### Backend Health Check
- Open: http://localhost:3000/health
- Should see: `{"status":"OK","timestamp":"..."}`

#### Mobile App
- Scan QR code with Expo Go app
- Login with demo accounts:
  - `john_doe` / `password123`
  - `jane_smith` / `password123`

### 6. Database Seeding (Optional)
```bash
cd server
npm run seed
```

## 🔧 Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running on localhost:27017
- Check MongoDB connection string in server/.env

### Port Already in Use
- Change PORT in server/.env
- Update mobile/.env with new server URL

### Mobile App Won't Connect
- Check server is running on correct port
- Verify network connectivity
- Check Expo CLI version: `expo --version`

## 📱 Features to Test

1. **Authentication**
   - Register new user
   - Login with existing user
   - Logout

2. **Real-time Chat**
   - Start conversation with another user
   - Send messages
   - See typing indicators
   - Message delivery receipts

3. **User Management**
   - View all users
   - See online/offline status
   - Search users

4. **Profile**
   - Edit username
   - View connection status
   - See last seen

## 🎯 Next Steps

- Customize UI themes
- Add file/image sharing
- Implement push notifications
- Add group chat functionality
- Deploy to production

## 📞 Support

- Check console logs for errors
- Verify all dependencies are installed
- Ensure MongoDB is accessible
- Check network connectivity

Happy chatting! 🎉
