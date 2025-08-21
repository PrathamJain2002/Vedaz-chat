import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const HomeScreen = () => {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load both users and conversations regardless of active tab
      const [usersResponse, conversationsResponse] = await Promise.all([
        api.getUsers(),
        api.getConversations()
      ]);
      
      setUsers(usersResponse.data.users || []);
      setConversations(conversationsResponse.data.conversations || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserPress = async (selectedUser) => {
    try {
      console.log('Starting conversation with user:', selectedUser);
      // Try to find existing conversation
      const existingConv = conversations.find(conv => 
        conv.participants.some(p => p._id === selectedUser._id)
      );
      
      if (existingConv) {
        console.log('Found existing conversation:', existingConv._id);
        navigate(`/chat/${existingConv._id}`);
      } else {
        // Create new conversation
        console.log('Creating new conversation with:', selectedUser._id);
        const response = await api.startConversation(selectedUser._id);
        console.log('New conversation created:', response.data.conversation._id);
        
        // Refresh conversations list to include the new one
        await loadData();
        
        navigate(`/chat/${response.data.conversation._id}`);
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
    }
  };

  const handleConversationPress = (conversation) => {
    console.log('Opening existing conversation:', conversation._id);
    navigate(`/chat/${conversation._id}`);
  };

  const handleLogout = () => {
    logout();
  };

  const filteredUsers = users.filter(user => 
    (user.username && user.username.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredConversations = conversations.filter(conv => 
    conv.participants.some(p => 
      p.username && p.username.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  return (
    <div className="home-container">
      <div className="home-header">
        <h1>Welcome, {user?.username}!</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <input
            type="text"
            className="search-bar"
            placeholder="Search users or conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button 
            className="btn btn-primary" 
            onClick={() => navigate('/profile')}
            style={{ width: 'auto' }}
          >
            Profile
          </button>
          <button 
            className="btn" 
            onClick={handleLogout}
            style={{ width: 'auto', backgroundColor: '#dc3545', color: 'white' }}
          >
            Logout
          </button>
        </div>
      </div>

      <div className="tabs">
        <div 
          className={`tab ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Users ({filteredUsers.length})
        </div>
        <div 
          className={`tab ${activeTab === 'conversations' ? 'active' : ''}`}
          onClick={() => setActiveTab('conversations')}
        >
          Conversations ({filteredConversations.length})
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          Loading...
        </div>
      ) : (
        <div>
          {activeTab === 'users' ? (
            <div className="user-list">
              {filteredUsers.map(user => (
                <div 
                  key={user._id} 
                  className="user-item"
                  onClick={() => handleUserPress(user)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3>{user.username}</h3>
                      <p style={{ color: '#666', margin: 0 }}>{user.email}</p>
                    </div>
                    <div style={{ 
                      width: '12px', 
                      height: '12px', 
                      borderRadius: '50%', 
                      backgroundColor: user.isOnline ? '#28a745' : '#6c757d' 
                    }}></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="conversation-list">
              {filteredConversations.map(conversation => (
                <div 
                  key={conversation._id} 
                  className="conversation-item"
                  onClick={() => handleConversationPress(conversation)}
                >
                                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                     <div style={{ flex: 1, textAlign: 'left' }}>
                       <h3 style={{ margin: '0 0 0.5rem 0', textAlign: 'left' }}>
                         {conversation.participants
                           .filter(p => p._id !== user._id)
                           .map(p => p.username)
                           .join(', ')}
                       </h3>
                       {conversation.lastMessage && (
                         <p style={{ color: '#666', margin: '0 0 0.5rem 0', fontSize: '0.9rem', textAlign: 'left' }}>
                           {conversation.lastMessage.content}
                         </p>
                       )}
                       <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'flex-start' }}>
                         {conversation.unreadCount > 0 && (
                           <span style={{ 
                             backgroundColor: '#007bff', 
                             color: 'white', 
                             padding: '0.2rem 0.5rem', 
                             borderRadius: '10px', 
                             fontSize: '0.8rem'
                           }}>
                             {conversation.unreadCount} new
                           </span>
                         )}
                       </div>
                     </div>
                    <div style={{ textAlign: 'right', minWidth: '80px' }}>
                      {conversation.lastMessageAt && (
                        <div style={{ fontSize: '0.8rem', color: '#999' }}>
                          <div>{new Date(conversation.lastMessageAt).toLocaleDateString()}</div>
                          <div>{new Date(conversation.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HomeScreen;
