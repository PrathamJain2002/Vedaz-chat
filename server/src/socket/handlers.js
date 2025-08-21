const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');

// Store typing states
const typingUsers = new Map();

const setupSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.user.username} (${socket.userId})`);

    // Join user to their personal room for notifications
    socket.join(`user:${socket.userId}`);

    // Handle message sending
    socket.on('message:send', async (data) => {
      try {
        const { conversationId, content, replyTo } = data;

        if (!conversationId || !content) {
          socket.emit('error', { message: 'Missing required fields' });
          return;
        }

        // Verify user is participant in conversation
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.includes(socket.userId)) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        // Create new message
        const message = new Message({
          conversationId,
          senderId: socket.userId,
          content,
          replyTo: replyTo || null
        });

        await message.save();

        // Update conversation's last message
        await conversation.updateLastMessage(message._id, message.createdAt);

        // Increment unread count for other participants
        const otherParticipants = conversation.participants.filter(p => !p.equals(socket.userId));
        for (const participantId of otherParticipants) {
          await conversation.incrementUnreadCount(participantId);
        }

        // Populate sender info
        await message.populate('senderId', 'username avatar');

        // Emit to all participants in the conversation
        const messageData = {
          _id: message._id,
          conversationId: message.conversationId,
          senderId: message.senderId,
          content: message.content,
          createdAt: message.createdAt,
          isRead: message.isRead,
          deliveredAt: message.deliveredAt,
          readAt: message.readAt,
          replyTo: message.replyTo,
          edited: message.edited,
          editedAt: message.editedAt
        };

        // Emit to conversation room (including sender for immediate feedback)
        console.log(`📤 Emitting message to room: conversation:${conversationId}`);
        console.log(`📤 Message data:`, messageData);
        io.to(`conversation:${conversationId}`).emit('message:new', messageData);

        // Emit delivery confirmation to sender
        socket.emit('message:delivered', {
          messageId: message._id,
          conversationId,
          deliveredAt: new Date()
        });

        // Mark message as delivered
        await message.markAsDelivered();

        console.log(`📨 Message sent: ${socket.user.username} -> ${conversationId}`);

      } catch (error) {
        console.error('Socket message send error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('typing:start', async (data) => {
      try {
        const { conversationId } = data;

        if (!conversationId) {
          return;
        }

        // Verify user is participant in conversation
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.includes(socket.userId)) {
          return;
        }

        // Store typing state
        const key = `${conversationId}:${socket.userId}`;
        typingUsers.set(key, {
          userId: socket.userId,
          username: socket.user.username,
          timestamp: Date.now()
        });

        // Emit typing start to other participants
        socket.to(`conversation:${conversationId}`).emit('typing:start', {
          userId: socket.userId,
          username: socket.user.username,
          conversationId
        });

      } catch (error) {
        console.error('Socket typing start error:', error);
      }
    });

    socket.on('typing:stop', async (data) => {
      try {
        const { conversationId } = data;

        if (!conversationId) {
          return;
        }

        // Remove typing state
        const key = `${conversationId}:${socket.userId}`;
        typingUsers.delete(key);

        // Emit typing stop to other participants
        socket.to(`conversation:${conversationId}`).emit('typing:stop', {
          userId: socket.userId,
          conversationId
        });

      } catch (error) {
        console.error('Socket typing stop error:', error);
      }
    });

    // Handle message read receipts
    socket.on('message:read', async (data) => {
      try {
        const { messageId, conversationId } = data;

        if (!messageId || !conversationId) {
          return;
        }

        // Verify user is participant in conversation
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.includes(socket.userId)) {
          return;
        }

        // Mark message as read
        const message = await Message.findById(messageId);
        if (!message || message.conversationId.toString() !== conversationId) {
          return;
        }

        if (!message.isRead) {
          await message.markAsRead();
          
          // Reset unread count for this conversation
          await conversation.resetUnreadCount(socket.userId);

          // Emit read receipt to message sender
          io.to(`user:${message.senderId}`).emit('message:read', {
            messageId,
            conversationId,
            readBy: socket.userId,
            readAt: new Date()
          });
        }

      } catch (error) {
        console.error('Socket message read error:', error);
      }
    });

    // Handle joining conversation room
    socket.on('conversation:join', async (data) => {
      try {
        const { conversationId } = data;

        if (!conversationId) {
          return;
        }

        // Verify user is participant in conversation
        const conversation = await Conversation.findById(conversationId);
        if (!conversation || !conversation.participants.includes(socket.userId)) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        // Leave previous conversation room if any
        socket.rooms.forEach(room => {
          if (room.startsWith('conversation:')) {
            socket.leave(room);
          }
        });

        // Join new conversation room
        socket.join(`conversation:${conversationId}`);
        
        // Debug: Check which rooms the socket is in
        console.log(`👥 User ${socket.user.username} joined conversation: ${conversationId}`);
        console.log(`🏠 Socket rooms:`, Array.from(socket.rooms));

      } catch (error) {
        console.error('Socket conversation join error:', error);
        socket.emit('error', { message: 'Failed to join conversation' });
      }
    });

    // Handle leaving conversation room
    socket.on('conversation:leave', (data) => {
      const { conversationId } = data;
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
        console.log(`👋 User ${socket.user.username} left conversation: ${conversationId}`);
      }
    });

    // Handle user status updates
    socket.on('user:status', async (data) => {
      try {
        const { status } = data;
        
        if (['online', 'away', 'busy'].includes(status)) {
          await User.findByIdAndUpdate(socket.userId, { status });
          
          // Emit status update to all connected users
          io.emit('user:status:update', {
            userId: socket.userId,
            status
          });
        }
      } catch (error) {
        console.error('Socket user status error:', error);
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      try {
        console.log(`🔌 User disconnected: ${socket.user.username} (${socket.userId})`);

        // Update user's online status
        await User.findByIdAndUpdate(socket.userId, { 
          isOnline: false, 
          lastSeen: new Date(),
          status: 'offline'
        });

        // Remove typing states for this user
        for (const [key, value] of typingUsers.entries()) {
          if (value.userId === socket.userId) {
            typingUsers.delete(key);
            
            // Emit typing stop to conversation
            const conversationId = key.split(':')[0];
            socket.to(`conversation:${conversationId}`).emit('typing:stop', {
              userId: socket.userId,
              conversationId
            });
          }
        }

        // Emit user offline status
        io.emit('user:offline', {
          userId: socket.userId,
          lastSeen: new Date()
        });

      } catch (error) {
        console.error('Socket disconnect error:', error);
      }
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  });

  // Clean up expired typing indicators every 30 seconds
  setInterval(() => {
    const now = Date.now();
    for (const [key, value] of typingUsers.entries()) {
      // Remove typing indicators older than 10 seconds
      if (now - value.timestamp > 10000) {
        typingUsers.delete(key);
        
        // Emit typing stop
        const [conversationId, userId] = key.split(':');
        io.to(`conversation:${conversationId}`).emit('typing:stop', {
          userId,
          conversationId
        });
      }
    }
  }, 30000);
};

module.exports = { setupSocketHandlers };
