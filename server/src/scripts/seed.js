const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const sampleUsers = [
  {
    username: 'john_doe',
    email: 'john@example.com',
    password: 'password123',
    avatar: 'https://via.placeholder.com/150/007bff/ffffff?text=J'
  },
  {
    username: 'jane_smith',
    email: 'jane@example.com',
    password: 'password123',
    avatar: 'https://via.placeholder.com/150/28a745/ffffff?text=J'
  },
  {
    username: 'bob_wilson',
    email: 'bob@example.com',
    password: 'password123',
    avatar: 'https://via.placeholder.com/150/dc3545/ffffff?text=B'
  },
  {
    username: 'alice_johnson',
    email: 'alice@example.com',
    password: 'password123',
    avatar: 'https://via.placeholder.com/150/ffc107/ffffff?text=A'
  },
  {
    username: 'mike_brown',
    email: 'mike@example.com',
    password: 'password123',
    avatar: 'https://via.placeholder.com/150/6f42c1/ffffff?text=M'
  }
];

const sampleMessages = [
  "Hey! How are you doing today?",
  "I'm doing great, thanks for asking! How about you?",
  "Pretty good! Just working on some new projects.",
  "That sounds exciting! What kind of projects?",
  "Mostly web development stuff. Building a chat app actually!",
  "Wow, that's awesome! I'd love to see it when it's done.",
  "Thanks! I'll definitely share it with you.",
  "Looking forward to it! 😊",
  "Me too! Should be ready soon.",
  "Can't wait! Let me know if you need any help testing it."
];

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('🗄️  MongoDB Connected for seeding');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};

const seedUsers = async () => {
  try {
    // Clear existing users
    await User.deleteMany({});
    console.log('🧹 Cleared existing users');

    // Create sample users
    const createdUsers = [];
    for (const userData of sampleUsers) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
      console.log(`👤 Created user: ${user.username}`);
    }

    return createdUsers;
  } catch (error) {
    console.error('Error seeding users:', error);
    throw error;
  }
};

const seedConversations = async (users) => {
  try {
    // Clear existing conversations
    await Conversation.deleteMany({});
    console.log('🧹 Cleared existing conversations');

    // Create conversations between users
    const conversations = [];
    
    // John and Jane
    const conv1 = await Conversation.findOrCreateConversation(users[0]._id, users[1]._id);
    conversations.push(conv1);
    
    // John and Bob
    const conv2 = await Conversation.findOrCreateConversation(users[0]._id, users[2]._id);
    conversations.push(conv2);
    
    // Jane and Alice
    const conv3 = await Conversation.findOrCreateConversation(users[1]._id, users[3]._id);
    conversations.push(conv3);
    
    // Bob and Mike
    const conv4 = await Conversation.findOrCreateConversation(users[2]._id, users[4]._id);
    conversations.push(conv4);

    console.log(`💬 Created ${conversations.length} conversations`);
    return conversations;
  } catch (error) {
    console.error('Error seeding conversations:', error);
    throw error;
  }
};

const seedMessages = async (conversations, users) => {
  try {
    // Clear existing messages
    await Message.deleteMany({});
    console.log('🧹 Cleared existing messages');

    let messageCount = 0;

    // Add sample messages to conversations
    for (let i = 0; i < conversations.length; i++) {
      const conversation = conversations[i];
      const participants = conversation.participants;
      
      // Add 5-10 messages to each conversation
      const messageCountForConv = Math.floor(Math.random() * 6) + 5;
      
      for (let j = 0; j < messageCountForConv; j++) {
        const sender = participants[j % participants.length];
        const messageIndex = (i * messageCountForConv + j) % sampleMessages.length;
        
        const message = new Message({
          conversationId: conversation._id,
          senderId: sender._id,
          content: sampleMessages[messageIndex],
          timestamp: new Date(Date.now() - (messageCountForConv - j) * 60000) // Spread messages over time
        });

        await message.save();
        messageCount++;

        // Update conversation's last message
        await conversation.updateLastMessage(message._id, message.timestamp);
      }

      console.log(`💬 Added ${messageCountForConv} messages to conversation ${i + 1}`);
    }

    console.log(`📨 Total messages created: ${messageCount}`);
  } catch (error) {
    console.error('Error seeding messages:', error);
    throw error;
  }
};

const main = async () => {
  try {
    await connectDB();

    console.log('🌱 Starting database seeding...\n');

    // Seed users
    const users = await seedUsers();
    console.log('');

    // Seed conversations
    const conversations = await seedConversations(users);
    console.log('');

    // Seed messages
    await seedMessages(conversations, users);
    console.log('');

    console.log('✅ Database seeding completed successfully!');
    console.log('\n📱 Sample users created:');
    sampleUsers.forEach(user => {
      console.log(`   Username: ${user.username} | Password: ${user.password}`);
    });
    console.log('\n🚀 You can now start the server and test the app!');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
};

// Run seeding if this file is executed directly
if (require.main === module) {
  main();
}

module.exports = { main };
