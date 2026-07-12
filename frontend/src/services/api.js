import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Handle Global Errors (like Unauthorized)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // If we are not already on the auth page, redirect
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: async (email, password) => {
    const response = await apiClient.post('/auth/login', { email, password });
    return response.data;
  },
  register: async (email, password, fullName) => {
    const response = await apiClient.post('/auth/register', { email, password, fullName });
    return response.data;
  },
};

export const workspaceAPI = {
  getWorkspaces: async () => {
    const response = await apiClient.get('/workspaces');
    return response.data;
  },
  getWorkspaceById: async (id) => {
    const response = await apiClient.get(`/workspaces/${id}`);
    return response.data;
  },
  createWorkspace: async (workspaceData) => {
    const response = await apiClient.post('/workspaces', workspaceData);
    return response.data;
  },
  addMember: async (workspaceId, email) => {
    const response = await apiClient.post(`/workspaces/${workspaceId}/members?email=${encodeURIComponent(email)}`);
    return response.data;
  },
};

export const projectAPI = {
  getProjectsByWorkspace: async (workspaceId) => {
    const response = await apiClient.get(`/projects/workspace/${workspaceId}`);
    return response.data;
  },
  getProjectById: async (projectId) => {
    const response = await apiClient.get(`/projects/${projectId}`);
    return response.data;
  },
  createProject: async (projectData) => {
    const response = await apiClient.post('/projects', projectData);
    return response.data;
  },
};

export const taskAPI = {
  getTasksByProject: async (projectId) => {
    const response = await apiClient.get(`/tasks/project/${projectId}`);
    return response.data;
  },
  createTask: async (taskData) => {
    const response = await apiClient.post('/tasks', taskData);
    return response.data;
  },
  updateTask: async (taskId, taskData) => {
    const response = await apiClient.put(`/tasks/${taskId}`, taskData);
    return response.data;
  },
  updateTaskPosition: async (taskId, status, position) => {
    const response = await apiClient.patch(`/tasks/${taskId}/position`, { status, position });
    return response.data;
  },
  deleteTask: async (taskId) => {
    const response = await apiClient.delete(`/tasks/${taskId}`);
    return response.data;
  },
};

export const commentAPI = {
  getCommentsByTask: async (taskId) => {
    const response = await apiClient.get(`/comments/task/${taskId}`);
    return response.data;
  },
  addComment: async (commentData) => {
    const response = await apiClient.post('/comments', commentData);
    return response.data;
  },
  deleteComment: async (commentId) => {
    const response = await apiClient.delete(`/comments/${commentId}`);
    return response.data;
  },
};

export const activityAPI = {
  getActivitiesByProject: async (projectId) => {
    const response = await apiClient.get(`/activities/project/${projectId}`);
    return response.data;
  },
};

export default apiClient;
