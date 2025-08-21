const express = require('express');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /users - Get all users (excluding current user)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const users = await User.find({
      _id: { $ne: req.user._id }
    })
    .select('username avatar isOnline lastSeen status')
    .sort({ isOnline: -1, username: 1 });

    res.json({ users });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
});

// GET /users/search - Search users by username
router.get('/search', authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({ error: 'Search query must be at least 2 characters' });
    }

    const users = await User.find({
      _id: { $ne: req.user._id },
      username: { $regex: q, $options: 'i' }
    })
    .select('username avatar isOnline lastSeen status')
    .limit(10)
    .sort({ username: 1 });

    res.json({ users });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// GET /users/:id - Get specific user profile
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('username avatar isOnline lastSeen status createdAt');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// GET /users/conversations - Get users with conversation history
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    // Get all conversations for current user
    const conversations = await Conversation.find({
      participants: req.user._id,
      isGroup: false
    })
    .populate('participants', 'username avatar isOnline lastSeen status')
    .populate('lastMessage', 'content timestamp')
    .sort({ lastMessageAt: -1 });

    // Format response to show other user and last message
    const usersWithConversations = conversations.map(conv => {
      const otherUser = conv.participants.find(p => !p._id.equals(req.user._id));
      const unreadCount = conv.getUnreadCount(req.user._id);
      
      return {
        user: otherUser,
        conversationId: conv._id,
        lastMessage: conv.lastMessage,
        lastMessageAt: conv.lastMessageAt,
        unreadCount
      };
    });

    res.json({ users: usersWithConversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to get conversations' });
  }
});

// PUT /users/profile - Update current user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { username, avatar } = req.body;
    const updates = {};

    if (username && username !== req.user.username) {
      // Check if username is already taken
      const existingUser = await User.findOne({ username });
      if (existingUser) {
        return res.status(400).json({ error: 'Username already taken' });
      }
      updates.username = username;
    }

    if (avatar) {
      updates.avatar = avatar;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid updates provided' });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ 
      message: 'Profile updated successfully',
      user: updatedUser
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// GET /users/online - Get online users count
router.get('/online/count', authenticateToken, async (req, res) => {
  try {
    const onlineCount = await User.countDocuments({ isOnline: true });
    res.json({ onlineCount });
  } catch (error) {
    console.error('Get online count error:', error);
    res.status(500).json({ error: 'Failed to get online count' });
  }
});

module.exports = router;
