import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, token } = useAuth();

  useEffect(() => {
    if (user && token) {
      connectSocket();
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [user, token]);

  const connectSocket = () => {
    if (!user || !token) return;

    const socketUrl = process.env.REACT_APP_SOCKET_URL || 'http://localhost:3000';
    
    const newSocket = io(socketUrl, {
      auth: {
        token: token
      },
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('✅ Socket connected successfully');
      console.log('🔌 Socket ID:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setIsConnected(false);
    });

    setSocket(newSocket);
  };

  const disconnectSocket = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
    }
  };

  const emit = (event, data) => {
    if (socket && isConnected) {
      socket.emit(event, data);
    } else {
      console.warn('Socket not connected');
    }
  };

  const on = (event, callback) => {
    if (socket) {
      socket.on(event, callback);
    }
  };

  const off = (event, callback) => {
    if (socket) {
      socket.off(event, callback);
    }
  };

  // Chat-specific socket methods
  const sendMessage = (conversationId, content) => {
    emit('message:send', { conversationId, content });
  };

  const startTyping = (conversationId) => {
    emit('typing:start', { conversationId });
  };

  const stopTyping = (conversationId) => {
    emit('typing:stop', { conversationId });
  };

  const markMessageAsRead = (conversationId, messageId) => {
    emit('message:read', { conversationId, messageId });
  };

  const joinConversation = (conversationId) => {
    console.log('🚀 Joining conversation:', conversationId);
    emit('conversation:join', { conversationId });
  };

  const leaveConversation = (conversationId) => {
    emit('conversation:leave', { conversationId });
  };

  const value = {
    socket,
    isConnected,
    connectSocket,
    disconnectSocket,
    emit,
    on,
    off,
    sendMessage,
    startTyping,
    stopTyping,
    markMessageAsRead,
    joinConversation,
    leaveConversation
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
