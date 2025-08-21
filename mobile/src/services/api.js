import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_SERVER_URL || 'http://localhost:3000';

class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Add response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  setAuthToken(token) {
    if (token) {
      this.api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete this.api.defaults.headers.common['Authorization'];
    }
  }

  // Auth endpoints
  async register(username, email, password) {
    return this.api.post('/auth/register', { username, email, password });
  }

  async login(email, password) {
    return this.api.post('/auth/login', { email, password });
  }

  async logout() {
    return this.api.post('/auth/logout');
  }

  async getCurrentUser() {
    return this.api.get('/auth/me');
  }

  // User endpoints
  async getUsers() {
    return this.api.get('/users');
  }

  async searchUsers(query) {
    return this.api.get(`/users/search?q=${query}`);
  }

  async getUserProfile(userId) {
    return this.api.get(`/users/${userId}`);
  }

  async updateProfile(updates) {
    return this.api.put('/users/profile', updates);
  }

  async getUsersWithConversations() {
    return this.api.get('/users/conversations');
  }

  // Conversation endpoints
  async getConversations() {
    return this.api.get('/conversations');
  }

  async getConversation(conversationId) {
    return this.api.get(`/conversations/${conversationId}`);
  }

  async getMessages(conversationId, page = 1, limit = 50) {
    return this.api.get(`/conversations/${conversationId}/messages?page=${page}&limit=${limit}`);
  }

  async sendMessage(conversationId, content) {
    return this.api.post(`/conversations/${conversationId}/messages`, { content });
  }

  async startConversation(participantId) {
    return this.api.post('/conversations/start', { userId: participantId });
  }

  async markMessageAsRead(conversationId, messageId) {
    return this.api.put(`/conversations/${conversationId}/messages/${messageId}/read`);
  }

  // Generic methods for backward compatibility
  async get(url, config) {
    return this.api.get(url, config);
  }

  async post(url, data, config) {
    return this.api.post(url, data, config);
  }

  async put(url, data, config) {
    return this.api.put(url, data, config);
  }

  async delete(url, config) {
    return this.api.delete(url, config);
  }
}

export default new ApiService();
