import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const ChatScreen = () => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);
  
  const { user } = useAuth();
  
  // Debug: Log user object when it changes
  useEffect(() => {
    console.log('🔍 User object changed:', user);
    console.log('🔍 User ID:', user?._id);
    console.log('🔍 User ID type:', typeof user?._id);
  }, [user]);
  const { socket, isConnected, sendMessage, startTyping, stopTyping, joinConversation, leaveConversation } = useSocket();
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);



          useEffect(() => {
    if (conversationId) {
      // Load conversation and messages when conversationId changes
      const loadData = async () => {
        try {
          const response = await api.getConversation(conversationId);
          setConversation(response.data.conversation);
        } catch (error) {
          console.error('Error loading conversation:', error);
        }

        setLoading(true);
        try {
          const response = await api.getMessages(conversationId);
          const messages = response.data.messages || [];
          console.log('📨 Loaded messages:', messages);
          console.log('📨 First message senderId:', messages[0]?.senderId);
          console.log('📨 Current user ID:', user._id);
          setMessages(messages);
        } catch (error) {
          console.error('Error loading messages:', error);
        } finally {
          setLoading(false);
        }
      };

      loadData();
      joinConversation(conversationId);
    }

    return () => {
      if (conversationId) {
        leaveConversation(conversationId);
      }
    };
  }, [conversationId, joinConversation, leaveConversation]);



  useEffect(() => {
    scrollToBottom();
  }, [messages]);



  const handleNewMessage = useCallback((data) => {
    if (data.conversationId === conversationId) {
      setMessages(prev => {
        // Check if message already exists to prevent duplicates
        const exists = prev.some(msg => msg._id === data._id);
        if (exists) {
          return prev;
        }
        return [...prev, data];
      });
    }
  }, [conversationId]);

  const handleTypingStart = useCallback((data) => {
    const userId = typeof user._id === 'object' ? user._id._id || JSON.stringify(user._id) : user._id;
    const dataUserId = typeof data.userId === 'object' ? data.userId._id || JSON.stringify(data.userId) : data.userId;
    if (data.conversationId === conversationId && String(dataUserId) !== String(userId)) {
      setTypingUsers(prev => [...prev.filter(id => id !== data.userId), data.userId]);
    }
  }, [conversationId, user._id]);

  const handleTypingStop = useCallback((data) => {
    if (data.conversationId === conversationId) {
      setTypingUsers(prev => prev.filter(id => id !== data.userId));
    }
  }, [conversationId]);

  const handleMessageRead = useCallback((data) => {
    if (data.conversationId === conversationId) {
      setMessages(prev => 
        prev.map(msg => 
          msg._id === data.messageId ? { ...msg, isRead: true } : msg
        )
      );
    }
  }, [conversationId]);

  const handleSendMessage = useCallback(async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !isConnected) return;

    try {
      // Send message via socket for real-time delivery
      if (socket && isConnected) {
        socket.emit('message:send', {
          conversationId,
          content: newMessage.trim()
        });
        
        // Clear input immediately for better UX
        setNewMessage('');
        stopTyping(conversationId);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  }, [conversationId, newMessage, isConnected, stopTyping, socket]);

  const handleTyping = useCallback((e) => {
    setNewMessage(e.target.value);
    if (e.target.value.trim()) {
      startTyping(conversationId);
    } else {
      stopTyping(conversationId);
    }
  }, [conversationId, startTyping, stopTyping]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getOtherParticipant = useCallback(() => {
    if (!conversation) return null;
    const userId = typeof user._id === 'object' ? user._id._id || JSON.stringify(user._id) : user._id;
    const other = conversation.participants.find(p => {
      const participantId = typeof p._id === 'object' ? p._id._id || JSON.stringify(p._id) : p._id;
      return String(participantId) !== String(userId);
    });
    return other;
  }, [conversation, user._id]);

  const otherUser = getOtherParticipant();

  // Socket event listeners - set up after all functions are defined
  useEffect(() => {
    if (socket) {
      const handleMessageNew = (data) => {
        if (data.conversationId === conversationId) {
          setMessages(prev => {
            // Check if message already exists to prevent duplicates
            const exists = prev.some(msg => msg._id === data._id);
            if (exists) {
              return prev;
            }
            return [...prev, data];
          });
        }
      };

      const handleTypingStartEvent = (data) => {
        const userId = typeof user._id === 'object' ? user._id._id || JSON.stringify(user._id) : user._id;
        const dataUserId = typeof data.userId === 'object' ? data.userId._id || JSON.stringify(data.userId) : data.userId;
        if (data.conversationId === conversationId && String(dataUserId) !== String(userId)) {
          setTypingUsers(prev => [...prev.filter(id => id !== data.userId), data.userId]);
        }
      };

      const handleTypingStopEvent = (data) => {
        if (data.conversationId === conversationId) {
          setTypingUsers(prev => prev.filter(id => id !== data.userId));
        }
      };

      const handleMessageReadEvent = (data) => {
        if (data.conversationId === conversationId) {
          setMessages(prev => 
            prev.map(msg => 
              msg._id === data.messageId ? { ...msg, isRead: true } : msg
            )
          );
        }
      };

      console.log("messages", messages);

      socket.on('message:new', handleMessageNew);
      socket.on('typing:start', handleTypingStartEvent);
      socket.on('typing:stop', handleTypingStopEvent);
      socket.on('message:read', handleMessageReadEvent);

      return () => {
        socket.off('message:new', handleMessageNew);
        socket.off('typing:start', handleTypingStartEvent);
        socket.off('typing:stop', handleTypingStopEvent);
        socket.off('message:read', handleMessageReadEvent);
      };
    }
  }, [socket, conversationId, user._id]);

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button 
            className="btn" 
            onClick={() => navigate('/')}
            style={{ width: 'auto', backgroundColor: '#6c757d', color: 'white' }}
          >
            ← Back
          </button>
                     <div>
             <h3 style={{ margin: 0, color: '#333' }}>
               {otherUser?.username || 'Chat'}
             </h3>
             <small style={{ 
               color: otherUser?.isOnline ? '#28a745' : '#dc3545',
               fontWeight: 'bold',
               display: 'flex',
               alignItems: 'center',
               gap: '0.5rem'
             }}>
               <span style={{
                 width: '8px',
                 height: '8px',
                 borderRadius: '50%',
                 backgroundColor: otherUser?.isOnline ? '#28a745' : '#dc3545',
                 display: 'inline-block'
               }}></span>
               {otherUser?.isOnline ? 'Online' : 'Offline'}
             </small>
           </div>
        </div>
      </div>

             <div className="chat-messages">
         {/* Debug info */}
                   {/* <div style={{ 
            background: '#f0f0f0', 
            padding: '0.5rem', 
            margin: '0.5rem', 
            borderRadius: '4px',
            fontSize: '0.8rem',
            fontFamily: 'monospace'
          }}>
            <strong>DEBUG:</strong> Current User ID: {typeof user._id === 'object' ? user._id._id || JSON.stringify(user._id) : user._id} | 
            Messages: {messages.length} | 
            Socket: {isConnected ? 'Connected' : 'Disconnected'}
            <br />
            <strong>User Object:</strong> <pre style={{ fontSize: '0.7rem', overflow: 'auto' }}>{JSON.stringify(user, null, 2)}</pre>
            <br />
            <strong>Message Classification:</strong>
            {messages.map((msg, idx) => {
              const senderId = typeof msg.senderId === 'object' ? msg.senderId._id || JSON.stringify(msg.senderId) : msg.senderId;
              const userId = typeof user._id === 'object' ? user._id._id || JSON.stringify(user._id) : user._id;
              const isMatch = String(senderId) === String(userId);
              
              return (
                <span key={idx} style={{ 
                  marginRight: '1rem',
                  color: isMatch ? '#007bff' : '#666'
                }}>
                  {msg.content.substring(0, 10)}... → {isMatch ? 'SENT' : 'RECEIVED'}
                  <br />
                  <small>senderId: {senderId} | userId: {userId} | Match: {isMatch ? 'YES' : 'NO'}</small>
                </span>
              );
            })}
          </div> */}
         
         {loading ? (
           <div style={{ textAlign: 'center', padding: '2rem' }}>
             Loading messages...
           </div>
         ) : (
           <>
                         {messages.map(message => {
               const senderId = typeof message.senderId === 'object' ? message.senderId._id || JSON.stringify(message.senderId) : message.senderId;
               const userId = typeof user._id === 'object' ? user._id._id || JSON.stringify(user._id) : user._id;
               const isSent = String(senderId) === String(userId);
               const messageClass = `message ${isSent ? 'sent' : 'received'}`;
               
               console.log(`Message: "${message.content}"`);
               console.log(`  senderId: "${senderId}" (type: ${typeof senderId})`);
               console.log(`  userId: "${userId}" (type: ${typeof userId})`);
               console.log(`  isSent: ${isSent}`);
               console.log(`  class: ${messageClass}`);
               console.log(`  Match: ${isSent ? 'YES' : 'NO'}`);
               console.log(`  String comparison: ${String(senderId) === String(userId) ? 'YES' : 'NO'}`);
               
               return (
                  <div 
                    key={message._id} 
                    className={messageClass}
                    style={{
                      border: '3px solid',
                      borderColor: isSent ? '#007bff' : '#e9ecef',
                      backgroundColor: isSent ? '#007bff' : '#e9ecef',
                      color: isSent ? 'white' : '#333',
                      marginLeft: isSent ? 'auto' : '0',
                      marginRight: isSent ? '0' : 'auto',
                      textAlign: isSent ? 'right' : 'left',
                      float: isSent ? 'right' : 'left',
                      clear: 'both'
                    }}
                  >
                   {/* Sender name for received messages */}
                   {!isSent && (
                     <div style={{ 
                       fontSize: '0.75rem', 
                       fontWeight: 'bold', 
                       marginBottom: '0.25rem',
                       color: '#666'
                     }}>
                       {conversation?.participants.find(p => {
                         const participantId = typeof p._id === 'object' ? p._id._id || JSON.stringify(p._id) : p._id;
                         return String(participantId) === String(senderId);
                       })?.username || 'Unknown'}
                     </div>
                   )}
                   
                   <div>{message.content}</div>
                   
                                        <small style={{ 
                       opacity: 0.7, 
                       fontSize: '0.8rem',
                       marginTop: '0.25rem',
                       display: 'block',
                       textAlign: isSent ? 'right' : 'left'
                     }}>
                                           {new Date(message.createdAt).toLocaleTimeString()}
                      {isSent && (
                        <span style={{ marginLeft: '0.5rem' }}>
                          {(() => {
                            console.log(`📖 Message "${message.content}" read status:`, message.isRead);
                            return message.isRead ? '✓✓' : '✓';
                          })()}
                        </span>
                      )}
                   </small>
                 </div>
               );
             })}
            
                         {typingUsers.length > 0 && (
               <div className="message received typing-indicator">
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                   <span style={{ fontSize: '0.8rem', color: '#666' }}>
                     {conversation?.participants.find(p => {
                       const typingUserId = typeof typingUsers[0] === 'object' ? typingUsers[0]._id || JSON.stringify(typingUsers[0]) : typingUsers[0];
                       const participantId = typeof p._id === 'object' ? p._id._id || JSON.stringify(p._id) : p._id;
                       return String(typingUserId) === String(participantId);
                     })?.username || 'Someone'}
                   </span>
                   <span style={{ fontSize: '0.8rem', color: '#666' }}>is typing</span>
                   <div style={{ display: 'flex', gap: '2px' }}>
                     <span style={{ 
                       width: '4px', 
                       height: '4px', 
                       borderRadius: '50%', 
                       backgroundColor: '#666',
                       animation: 'typing 1.4s infinite ease-in-out'
                     }}></span>
                     <span style={{ 
                       width: '4px', 
                       height: '4px', 
                       borderRadius: '50%', 
                       backgroundColor: '#666',
                       animation: 'typing 1.4s infinite ease-in-out 0.2s'
                     }}></span>
                     <span style={{ 
                       width: '4px', 
                       height: '4px', 
                       borderRadius: '50%', 
                       backgroundColor: '#666',
                       animation: 'typing 1.4s infinite ease-in-out 0.4s'
                     }}></span>
                   </div>
                 </div>
               </div>
             )}
            
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <form onSubmit={handleSendMessage} className="chat-input">
        <input
          type="text"
          value={newMessage}
          onChange={handleTyping}
          placeholder="Type a message..."
          disabled={!isConnected}
        />
        <button 
          type="submit" 
          disabled={!newMessage.trim() || !isConnected}
        >
          Send
        </button>
      </form>
    </div>
  );
};

export default ChatScreen;
