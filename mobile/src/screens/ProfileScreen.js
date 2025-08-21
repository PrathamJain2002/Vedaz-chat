import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProfileScreen = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
    }
  }, [user]);

  const handleSave = async () => {
    if (!username.trim()) {
      setError('Username cannot be empty');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await updateProfile({ username: username.trim() });
      if (result.success) {
        setSuccess('Profile updated successfully!');
        setIsEditing(false);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleCancel = () => {
    setUsername(user?.username || '');
    setIsEditing(false);
    setError('');
    setSuccess('');
  };

  return (
    <div className="profile-container">
      <div className="profile-card">
        <div className="profile-avatar">
          {user?.username?.charAt(0)?.toUpperCase() || 'U'}
        </div>

        <h2>Profile</h2>

        {error && (
          <div style={{ color: 'red', marginBottom: '1rem', textAlign: 'center' }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ color: 'green', marginBottom: '1rem', textAlign: 'center' }}>
            {success}
          </div>
        )}

        <div className="profile-info">
          <label>Username</label>
          {isEditing ? (
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
            />
          ) : (
            <div style={{ 
              padding: '0.5rem', 
              backgroundColor: '#f8f9fa', 
              borderRadius: '4px',
              border: '1px solid #ddd'
            }}>
              {user?.username || 'No username set'}
            </div>
          )}
        </div>

        <div className="profile-info">
          <label>Email</label>
          <div style={{ 
            padding: '0.5rem', 
            backgroundColor: '#f8f9fa', 
            borderRadius: '4px',
            border: '1px solid #ddd'
          }}>
            {user?.email || 'No email set'}
          </div>
        </div>

        <div className="profile-info">
          <label>Status</label>
          <div style={{ 
            padding: '0.5rem', 
            backgroundColor: '#f8f9fa', 
            borderRadius: '4px',
            border: '1px solid #ddd'
          }}>
            {user?.isOnline ? 'Online' : 'Offline'}
          </div>
        </div>

        <div className="profile-info">
          <label>Member Since</label>
          <div style={{ 
            padding: '0.5rem', 
            backgroundColor: '#f8f9fa', 
            borderRadius: '4px',
            border: '1px solid #ddd'
          }}>
            {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}
          </div>
        </div>

        <div className="profile-actions">
          {isEditing ? (
            <>
              <button 
                className="btn btn-primary" 
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
              <button 
                className="btn" 
                onClick={handleCancel}
                style={{ backgroundColor: '#6c757d', color: 'white' }}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button 
                className="btn btn-primary" 
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </button>
              <button 
                className="btn" 
                onClick={() => navigate('/')}
                style={{ backgroundColor: '#6c757d', color: 'white' }}
              >
                Back to Home
              </button>
            </>
          )}
        </div>

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <button 
            className="btn" 
            onClick={handleLogout}
            style={{ backgroundColor: '#dc3545', color: 'white' }}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileScreen;
