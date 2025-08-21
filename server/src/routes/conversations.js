const express = require('express');
const { body, validationResult } = require('express-validator');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /conversations - Get all conversations for current user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
      isActive: true
    })
    .populate('participants', 'username avatar isOnline lastSeen status')
    .populate('lastMessage', 'content createdAt senderId')
    .sort({ lastMessageAt: -1 });

    // Format conversations to show other participants and unread counts
    const formattedConversations = conversations.map(conv => {
      const otherParticipants = conv.participants.filter(p => !p._id.equals(req.user._id));
      const unreadCount = conv.getUnreadCount(req.user._id);
      
      return {
        _id: conv._id,
        participants: otherParticipants,
        lastMessage: conv.lastMessage,
        lastMessageAt: conv.lastMessageAt,
        unreadCount,
        isGroup: conv.isGroup,
        groupName: conv.groupName,
        groupAvatar: conv.groupAvatar
      };
    });

    res.json({ conversations: formattedConversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to get conversations' });
  }
});

// GET /conversations/:id - Get specific conversation
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate('participants', 'username avatar isOnline lastSeen status');

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    // Check if user is participant
    if (!conversation.participants.some(p => p._id.equals(req.user._id))) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ conversation });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ error: 'Failed to get conversation' });
  }
});

// GET /conversations/:id/messages - Get messages for a conversation
router.get('/:id/messages', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const conversationId = req.params.id;

    // Check if user is participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (!conversation.participants.includes(req.user._id)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get messages with pagination
    const messages = await Message.find({ conversationId })
      .populate('senderId', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Get total count for pagination
    const total = await Message.countDocuments({ conversationId });

    // Mark messages as read for current user
    const unreadMessages = messages.filter(msg => 
      !msg.isRead && !msg.senderId._id.equals(req.user._id)
    );

    if (unreadMessages.length > 0) {
      await Message.updateMany(
        { _id: { $in: unreadMessages.map(m => m._id) } },
        { isRead: true, readAt: new Date() }
      );

      // Reset unread count for this conversation
      await conversation.resetUnreadCount(req.user._id);
    }

    res.json({
      messages: messages.reverse(), // Reverse to show oldest first
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        hasMore: page * limit < total
      }
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to get messages' });
  }
});

// POST /conversations/:id/messages - Send a message
router.post('/:id/messages', [
  authenticateToken,
  body('content')
    .notEmpty()
    .withMessage('Message content is required')
    .isLength({ max: 1000 })
    .withMessage('Message cannot exceed 1000 characters')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const conversationId = req.params.id;
    const { content, replyTo } = req.body;

    // Check if user is participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (!conversation.participants.includes(req.user._id)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Create new message
    const message = new Message({
      conversationId,
      senderId: req.user._id,
      content,
      replyTo: replyTo || null
    });

    await message.save();

    // Update conversation's last message
    await conversation.updateLastMessage(message._id, message.createdAt);

    // Increment unread count for other participants
    const otherParticipants = conversation.participants.filter(p => !p.equals(req.user._id));
    for (const participantId of otherParticipants) {
      await conversation.incrementUnreadCount(participantId);
    }

    // Populate sender info for response
    await message.populate('senderId', 'username avatar');

    res.status(201).json({
      message: 'Message sent successfully',
      data: message
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// POST /conversations/start - Start a new conversation with a user
router.post('/start', [
  authenticateToken,
  body('userId')
    .notEmpty()
    .withMessage('User ID is required')
    .isMongoId()
    .withMessage('Invalid user ID')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { userId } = req.body;

    // Check if target user exists
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if conversation already exists
    let conversation = await Conversation.findOrCreateConversation(req.user._id, userId);

    // Populate participants
    await conversation.populate('participants', 'username avatar isOnline lastSeen status');

    res.json({
      message: 'Conversation started',
      conversation
    });

  } catch (error) {
    console.error('Start conversation error:', error);
    res.status(500).json({ error: 'Failed to start conversation' });
  }
});

// PUT /conversations/:id/messages/:messageId/read - Mark message as read
router.put('/:id/messages/:messageId/read', authenticateToken, async (req, res) => {
  try {
    const { id: conversationId, messageId } = req.params;

    // Check if user is participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    if (!conversation.participants.includes(req.user._id)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Mark message as read
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    if (message.conversationId.toString() !== conversationId) {
      return res.status(400).json({ error: 'Message does not belong to conversation' });
    }

    await message.markAsRead();

    // Reset unread count for this conversation
    await conversation.resetUnreadCount(req.user._id);

    res.json({ message: 'Message marked as read' });

  } catch (error) {
    console.error('Mark message read error:', error);
    res.status(500).json({ error: 'Failed to mark message as read' });
  }
});

module.exports = router;
