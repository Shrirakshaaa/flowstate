import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useApp } from '../context/AppContext';
import { projectAPI, taskAPI, commentAPI, activityAPI, workspaceAPI } from '../services/api';
import './ProjectBoard.css';

export const ProjectBoard = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useApp();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Active drawer & modals
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false); // Add task
  const [showDetailModal, setShowDetailModal] = useState(false); // View/Edit task
  const [selectedTask, setSelectedTask] = useState(null);
  const [comments, setComments] = useState([]);

  // Form states
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskStatus, setNewTaskStatus] = useState('TODO');
  const [newTaskPriority, setNewTaskPriority] = useState('MEDIUM');

  // Edit form states
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskDesc, setEditTaskDesc] = useState('');
  const [editTaskPriority, setEditTaskPriority] = useState('MEDIUM');

  // Comment state
  const [newCommentText, setNewCommentText] = useState('');

  // Workspace members for task assignee dropdown
  const [workspaceMembers, setWorkspaceMembers] = useState([]);

  // Refs for tracking active task in socket callbacks
  const selectedTaskIdRef = useRef(null);
  const stompClientRef = useRef(null);

  useEffect(() => {
    selectedTaskIdRef.current = selectedTask?.id;
  }, [selectedTask]);

  useEffect(() => {
    fetchInitialData();
    setupWebSocket();

    return () => {
      if (stompClientRef.current) {
        console.log('Disconnecting WebSocket');
        stompClientRef.current.deactivate();
      }
    };
  }, [projectId]);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      const projData = await projectAPI.getProjectById(projectId);
      setProject(projData);
      
      // Fetch workspace members to populate task assignee list
      const wsData = await workspaceAPI.getWorkspaceById(projData.workspaceId);
      // Workspace members include the owner + invitees
      const membersList = [
        { id: wsData.ownerId, fullName: wsData.ownerName },
        ...wsData.memberIds.map(id => ({ id, fullName: `Member #${id}` })) // Fallback placeholder
      ];
      setWorkspaceMembers(membersList);

      await Promise.all([fetchTasks(), fetchActivities()]);
    } catch (err) {
      console.error('Failed to load project details', err);
      alert('Access Denied or Project Not Found');
      navigate('/');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTasks = async () => {
    try {
      const data = await taskAPI.getTasksByProject(projectId);
      setTasks(data);
    } catch (err) {
      console.error('Failed to fetch tasks', err);
    }
  };

  const fetchActivities = async () => {
    try {
      const data = await activityAPI.getActivitiesByProject(projectId);
      setActivities(data);
    } catch (err) {
      console.error('Failed to fetch activities', err);
    }
  };

  const fetchComments = async (taskId) => {
    try {
      const data = await commentAPI.getCommentsByTask(taskId);
      setComments(data);
    } catch (err) {
      console.error('Failed to fetch comments', err);
    }
  };

  const setupWebSocket = () => {
    const wsUrl = import.meta.env.VITE_WS_BASE_URL || 'http://localhost:8081/ws';
    const socket = new SockJS(wsUrl);
    const client = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,
      onConnect: () => {
        console.log('WebSocket Connected to project:', projectId);
        client.subscribe(`/topic/project/${projectId}`, (message) => {
          const event = JSON.parse(message.body);
          handleWebSocketEvent(event);
        });
      },
      onStompError: (frame) => {
        console.error('STOMP error', frame);
      },
    });

    client.activate();
    stompClientRef.current = client;
  };

  const handleWebSocketEvent = (event) => {
    console.log('WebSocket Event received:', event);
    if (event.type.startsWith('TASK_')) {
      fetchTasks();
      fetchActivities();
      // If active task was updated, refresh details
      if (selectedTaskIdRef.current && event.payload && event.payload.id === selectedTaskIdRef.current) {
        if (event.type === 'TASK_DELETED') {
          setShowDetailModal(false);
          setSelectedTask(null);
        } else {
          setSelectedTask(event.payload);
        }
      }
    } else if (event.type.startsWith('COMMENT_')) {
      const commentTaskId = event.payload.taskId || event.payload; // payload can be comment object or deleted comment id
      if (selectedTaskIdRef.current && (commentTaskId === selectedTaskIdRef.current || event.type === 'COMMENT_DELETED')) {
        fetchComments(selectedTaskIdRef.current);
      }
      fetchActivities();
    }
  };

  // Drag and Drop
  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData('text/plain', taskId.toString());
    e.currentTarget.classList.add('dragging');
  };

  const handleDragEnd = (e) => {
    e.currentTarget.classList.remove('dragging');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDragEnter = (e) => {
    e.currentTarget.classList.add('drag-over');
  };

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('drag-over');
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    const taskIdStr = e.dataTransfer.getData('text/plain');
    if (!taskIdStr) return;
    
    const taskId = parseInt(taskIdStr, 10);
    const draggedTask = tasks.find(t => t.id === taskId);
    
    if (!draggedTask || draggedTask.status === targetStatus) return;

    // Optimistically update status on frontend
    const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, status: targetStatus, position: 999 } : t);
    setTasks(updatedTasks);

    try {
      // Send updates to server (position 999 appends to bottom)
      await taskAPI.updateTaskPosition(taskId, targetStatus, 999);
    } catch (err) {
      console.error('Failed to move task', err);
      fetchTasks(); // Rollback
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await taskAPI.createTask({
        title: newTaskTitle,
        description: newTaskDesc,
        status: newTaskStatus,
        priority: newTaskPriority,
        projectId: projectId,
      });
      setNewTaskTitle('');
      setNewTaskDesc('');
      setShowTaskModal(false);
    } catch (err) {
      alert('Failed to create task: ' + err.message);
    }
  };

  const handleOpenDetails = async (task) => {
    setSelectedTask(task);
    setEditTaskTitle(task.title);
    setEditTaskDesc(task.description || '');
    setEditTaskPriority(task.priority);
    setComments([]);
    setShowDetailModal(true);
    fetchComments(task.id);
  };

  const handleUpdateTaskDetails = async (e) => {
    e.preventDefault();
    try {
      await taskAPI.updateTask(selectedTask.id, {
        title: editTaskTitle,
        description: editTaskDesc,
        priority: editTaskPriority,
        projectId: projectId,
        status: selectedTask.status,
        assigneeId: selectedTask.assigneeId,
      });
      // The websocket listener will handle state refresh
    } catch (err) {
      alert('Failed to update task: ' + err.message);
    }
  };

  const handleAssignTask = async (assigneeId) => {
    try {
      await taskAPI.updateTask(selectedTask.id, {
        title: selectedTask.title,
        description: selectedTask.description,
        priority: selectedTask.priority,
        projectId: projectId,
        status: selectedTask.status,
        assigneeId: assigneeId === 'unassigned' ? null : parseInt(assigneeId, 10),
      });
    } catch (err) {
      alert('Failed to assign task: ' + err.message);
    }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await taskAPI.deleteTask(selectedTask.id);
      setShowDetailModal(false);
      setSelectedTask(null);
    } catch (err) {
      alert('Failed to delete task');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    try {
      await commentAPI.addComment({
        content: newCommentText,
        taskId: selectedTask.id,
      });
      setNewCommentText('');
    } catch (err) {
      alert('Failed to post comment');
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentAPI.deleteComment(commentId);
      // Socket event handles refreshing comments
    } catch (err) {
      alert('Failed to delete comment');
    }
  };

  // Group tasks by status
  const getTasksByStatus = (status) => {
    return tasks
      .filter((t) => t.status === status)
      .sort((a, b) => a.position - b.position);
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  if (isLoading && !project) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: 'var(--bg-main)',
        color: 'var(--text-main)',
        fontFamily: 'var(--font-heading)'
      }}>
        Loading Collaborative Board...
      </div>
    );
  }

  return (
    <div className="board-container">
      {/* Board Header */}
      <header className="board-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button className="board-nav-btn" onClick={() => navigate('/')}>
            &larr; Workspaces
          </button>
          <div className="board-info">
            <h2>{project?.name}</h2>
            <p>{project?.description || 'Collaborative Kanban workspace'}</p>
          </div>
        </div>

        <div className="board-meta">
          <button className="board-nav-btn" onClick={() => setShowActivityDrawer(!showActivityDrawer)}>
            <span>Activity Log</span>
            <span style={{
              background: 'var(--primary)',
              color: '#ffffff',
              padding: '2px 6px',
              borderRadius: '4px',
              fontSize: '0.75rem'
            }}>
              {activities.length}
            </span>
          </button>
        </div>
      </header>

      {/* Kanban Board Container */}
      <div className="kanban-board">
        {/* Column Generator */}
        {[
          { key: 'TODO', title: 'To Do', dotClass: 'todo' },
          { key: 'IN_PROGRESS', title: 'In Progress', dotClass: 'in_progress' },
          { key: 'QA', title: 'QA / Review', dotClass: 'qa' },
          { key: 'DONE', title: 'Done', dotClass: 'done' },
        ].map((col) => {
          const colTasks = getTasksByStatus(col.key);
          return (
            <div
              key={col.key}
              className="kanban-column"
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, col.key)}
            >
              <div className="column-header">
                <div className="column-title">
                  <span className={`column-dot ${col.dotClass}`}></span>
                  <span>{col.title}</span>
                </div>
                <span className="column-count">{colTasks.length}</span>
              </div>

              <div className="task-list">
                {colTasks.map((task) => (
                  <div
                    key={task.id}
                    className="task-card glass-card animate-fade-in"
                    draggable
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    onDragEnd={handleDragEnd}
                    onClick={() => handleOpenDetails(task)}
                  >
                    <div className="task-card-title">{task.title}</div>
                    <div className="task-card-footer">
                      <div className="task-tags">
                        <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                          {task.priority}
                        </span>
                      </div>
                      <div className={`avatar ${task.assigneeName ? '' : 'unassigned'}`} title={task.assigneeName || 'Unassigned'}>
                        {getInitials(task.assigneeName)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button className="add-task-btn" onClick={() => { setNewTaskStatus(col.key); setShowTaskModal(true); }}>
                + Add Card
              </button>
            </div>
          );
        })}
      </div>

      {/* Real-time Activity Drawer */}
      {showActivityDrawer && (
        <div className="activity-drawer animate-slide-in">
          <div className="drawer-header">
            <h3>Activity Log</h3>
            <button className="modal-close-btn" onClick={() => setShowActivityDrawer(false)}>&times;</button>
          </div>
          <div className="drawer-content">
            {activities.length === 0 ? (
              <p style={{ color: 'var(--text-dark)', textAlign: 'center', marginTop: '20px' }}>No activities logged yet.</p>
            ) : (
              activities.map((act) => (
                <div key={act.id} className="activity-item">
                  <div className="activity-message">
                    <span className="activity-actor">{act.userName}</span> {act.message}
                  </div>
                  <span className="activity-time">{new Date(act.createdAt).toLocaleTimeString()}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Task Creation Modal */}
      {showTaskModal && (
        <div className="modal-overlay">
          <div className="modal-content glass animate-fade-in">
            <h3>New Card ({newTaskStatus})</h3>
            <button className="modal-close-btn" onClick={() => setShowTaskModal(false)}>&times;</button>
            <form className="modal-form" onSubmit={handleCreateTask}>
              <div className="form-group">
                <label>Card Title</label>
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g. Implement WebSocket routing"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <input
                  type="text"
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  placeholder="What needs to be done?"
                />
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value)}
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    color: '#ffffff',
                    padding: '12px',
                    borderRadius: 'var(--radius-md)'
                  }}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Card</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Detail Modal */}
      {showDetailModal && selectedTask && (
        <div className="modal-overlay">
          <div className="modal-content glass animate-fade-in" style={{ maxWidth: '780px' }}>
            <button className="modal-close-btn" onClick={() => { setShowDetailModal(false); setSelectedTask(null); }} title="Close">&times;</button>
            
            <form onSubmit={handleUpdateTaskDetails}>
              <input
                value={editTaskTitle}
                onChange={(e) => setEditTaskTitle(e.target.value)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: '1px solid transparent',
                  color: '#ffffff',
                  fontSize: '1.5rem',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: '600',
                  width: '90%',
                  paddingBottom: '4px',
                  marginBottom: '10px'
                }}
                onBlur={handleUpdateTaskDetails}
              />
            </form>

            <div className="task-detail-grid">
              {/* Main Section: Description & Comments */}
              <div className="task-detail-main">
                <div className="task-desc-section">
                  <h4>Description</h4>
                  <textarea
                    value={editTaskDesc}
                    onChange={(e) => setEditTaskDesc(e.target.value)}
                    placeholder="Add detailed notes for this card..."
                    style={{
                      width: '100%',
                      minHeight: '100px',
                      backgroundColor: 'rgba(0,0,0,0.2)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-main)',
                      padding: '12px',
                      borderRadius: 'var(--radius-sm)',
                      fontFamily: 'var(--font-body)',
                      resize: 'vertical'
                    }}
                    onBlur={handleUpdateTaskDetails}
                  />
                </div>

                <div className="comments-section">
                  <h4>Comments</h4>
                  <div className="comments-list">
                    {comments.length === 0 ? (
                      <p style={{ color: 'var(--text-dark)', fontSize: '0.85rem' }}>No comments posted yet.</p>
                    ) : (
                      comments.map((comm) => (
                        <div key={comm.id} className="comment-item">
                          <div className="avatar">{getInitials(comm.authorName)}</div>
                          <div className="comment-body">
                            <div className="comment-meta">
                              <span className="comment-author">{comm.authorName}</span>
                              <span className="comment-date">{new Date(comm.createdAt).toLocaleDateString()}</span>
                            </div>
                            <p className="comment-text">{comm.content}</p>
                            {(comm.authorId === user.id) && (
                              <button 
                                onClick={() => handleDeleteComment(comm.id)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--priority-high)',
                                  fontSize: '0.75rem',
                                  cursor: 'pointer',
                                  marginTop: '6px'
                                }}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <form className="comment-input-area" onSubmit={handleAddComment}>
                    <input
                      type="text"
                      value={newCommentText}
                      onChange={(e) => setNewCommentText(e.target.value)}
                      placeholder="Add a comment..."
                      required
                    />
                    <button type="submit" className="btn-primary" style={{ padding: '8px 16px' }}>Send</button>
                  </form>
                </div>
              </div>

              {/* Sidebar Section: Priority, Assignee, Actions */}
              <div className="task-detail-sidebar">
                <div className="sidebar-meta-group">
                  <label>Assignee</label>
                  <select
                    value={selectedTask.assigneeId || 'unassigned'}
                    onChange={(e) => handleAssignTask(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      color: '#ffffff',
                      padding: '8px',
                      borderRadius: 'var(--radius-sm)'
                    }}
                  >
                    <option value="unassigned">Unassigned</option>
                    {workspaceMembers.map(m => (
                      <option key={m.id} value={m.id}>{m.fullName}</option>
                    ))}
                  </select>
                </div>

                <div className="sidebar-meta-group">
                  <label>Priority</label>
                  <select
                    value={editTaskPriority}
                    onChange={(e) => { setEditTaskPriority(e.target.value); setTimeout(() => {
                      taskAPI.updateTask(selectedTask.id, {
                        title: editTaskTitle,
                        description: editTaskDesc,
                        priority: e.target.value,
                        projectId: projectId,
                        status: selectedTask.status,
                        assigneeId: selectedTask.assigneeId
                      });
                    }, 100); }}
                    style={{
                      width: '100%',
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      color: '#ffffff',
                      padding: '8px',
                      borderRadius: 'var(--radius-sm)'
                    }}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div className="sidebar-meta-group" style={{ marginTop: '20px' }}>
                  <button 
                    type="button" 
                    className="btn-secondary" 
                    style={{ borderColor: 'var(--priority-high)', color: 'var(--priority-high)', width: '100%' }}
                    onClick={handleDeleteTask}
                  >
                    Delete Card
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectBoard;
