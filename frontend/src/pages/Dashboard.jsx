import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { workspaceAPI, projectAPI } from '../services/api';
import './Dashboard.css';

export const Dashboard = () => {
  const { user, logout } = useApp();
  const navigate = useNavigate();

  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newWorkspaceDesc, setNewWorkspaceDesc] = useState('');

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');

  const [showMemberModal, setShowMemberModal] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [memberError, setMemberError] = useState('');
  const [memberSuccess, setMemberSuccess] = useState('');

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  useEffect(() => {
    if (activeWorkspace) {
      fetchProjects(activeWorkspace.id);
    } else {
      setProjects([]);
    }
  }, [activeWorkspace]);

  const fetchWorkspaces = async () => {
    setIsLoading(true);
    try {
      const data = await workspaceAPI.getWorkspaces();
      setWorkspaces(data);
      if (data.length > 0) {
        setActiveWorkspace(data[0]);
      } else {
        setIsLoading(false);
      }
    } catch (err) {
      console.error('Failed to load workspaces', err);
      setIsLoading(false);
    }
  };

  const fetchProjects = async (workspaceId) => {
    try {
      const data = await projectAPI.getProjectsByWorkspace(workspaceId);
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    try {
      const data = await workspaceAPI.createWorkspace({
        name: newWorkspaceName,
        description: newWorkspaceDesc,
      });
      setWorkspaces([...workspaces, data]);
      setActiveWorkspace(data);
      setNewWorkspaceName('');
      setNewWorkspaceDesc('');
      setShowWorkspaceModal(false);
    } catch (err) {
      alert('Failed to create workspace: ' + err.message);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      const data = await projectAPI.createProject({
        name: newProjectName,
        description: newProjectDesc,
        workspaceId: activeWorkspace.id,
      });
      setProjects([...projects, data]);
      setNewProjectName('');
      setNewProjectDesc('');
      setShowProjectModal(false);
    } catch (err) {
      alert('Failed to create project: ' + err.message);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError('');
    setMemberSuccess('');
    try {
      await workspaceAPI.addMember(activeWorkspace.id, newMemberEmail);
      setMemberSuccess('Member added successfully!');
      setNewMemberEmail('');
      const updatedWorkspace = await workspaceAPI.getWorkspaceById(activeWorkspace.id);
      setWorkspaces(workspaces.map(w => w.id === activeWorkspace.id ? updatedWorkspace : w));
      setActiveWorkspace(updatedWorkspace);
    } catch (err) {
      setMemberError(err.response?.data?.message || 'Failed to add member. Make sure they are registered on FlowState.');
    }
  };

  if (isLoading && workspaces.length === 0) {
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
        Loading Dashboard...
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <aside className="dashboard-sidebar">
        <div className="user-profile">
          <div className="user-info">
            <span className="user-name">{user?.fullName}</span>
            <span className="user-email">{user?.email}</span>
          </div>
          <button className="logout-btn" onClick={logout} title="Sign Out">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
          </button>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span>Workspaces</span>
            <button className="add-ws-btn" onClick={() => setShowWorkspaceModal(true)} title="New Workspace">+</button>
          </div>
          
          {workspaces.length === 0 ? (
            <div style={{ color: 'var(--text-dark)', fontSize: '0.85rem', padding: '10px 14px' }}>
              No workspaces. Create one!
            </div>
          ) : (
            <ul className="workspace-list">
              {workspaces.map((ws) => (
                <li
                  key={ws.id}
                  className={`workspace-item ${activeWorkspace?.id === ws.id ? 'active' : ''}`}
                  onClick={() => setActiveWorkspace(ws)}
                >
                  {ws.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      <main className="dashboard-content animate-fade-in">
        {activeWorkspace ? (
          <>
            <div className="workspace-header">
              <div className="workspace-title-section">
                <h1>{activeWorkspace.name}</h1>
                <p className="workspace-desc">{activeWorkspace.description || 'No description provided.'}</p>
              </div>
              <div className="workspace-actions">
                {activeWorkspace.ownerId === user?.id && (
                  <button className="btn-secondary" onClick={() => setShowMemberModal(true)}>
                    Invite Members
                  </button>
                )}
                <button className="btn-primary" onClick={() => setShowProjectModal(true)}>
                  Create Project
                </button>
              </div>
            </div>

            <div className="projects-list-section">
              <div className="projects-section-header">
                <h2>Projects</h2>
              </div>

              {projects.length === 0 ? (
                <div className="glass-card" style={{ padding: '40px', textAlign: 'center', borderRadius: 'var(--radius-md)' }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>No projects created in this workspace yet.</p>
                  <button className="btn-primary" onClick={() => setShowProjectModal(true)}>Create Your First Project</button>
                </div>
              ) : (
                <div className="project-grid">
                  {projects.map((proj) => (
                    <div
                      key={proj.id}
                      className="project-card glass-card"
                      onClick={() => navigate(`/project/${proj.id}`)}
                    >
                      <h3>{proj.name}</h3>
                      <p>{proj.description || 'No description.'}</p>
                      <span className="project-date">
                        Created {new Date(proj.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', flex: 1, gap: '20px' }}>
            <h2>Get Started with FlowState</h2>
            <p style={{ color: 'var(--text-muted)' }}>You must create or join a workspace to begin managing projects.</p>
            <button className="btn-primary" onClick={() => setShowWorkspaceModal(true)}>Create Workspace</button>
          </div>
        )}
      </main>

      {/* Workspace Creation Modal */}
      {showWorkspaceModal && (
        <div className="modal-overlay">
          <div className="modal-content glass animate-fade-in">
            <h3>New Workspace</h3>
            <button className="modal-close-btn" onClick={() => setShowWorkspaceModal(false)}>&times;</button>
            <form className="modal-form" onSubmit={handleCreateWorkspace}>
              <div className="form-group">
                <label>Workspace Name</label>
                <input
                  type="text"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  placeholder="e.g. Acme Development"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description (Optional)</label>
                <input
                  type="text"
                  value={newWorkspaceDesc}
                  onChange={(e) => setNewWorkspaceDesc(e.target.value)}
                  placeholder="What is this workspace for?"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowWorkspaceModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Creation Modal */}
      {showProjectModal && (
        <div className="modal-overlay">
          <div className="modal-content glass animate-fade-in">
            <h3>New Project</h3>
            <button className="modal-close-btn" onClick={() => setShowProjectModal(false)}>&times;</button>
            <form className="modal-form" onSubmit={handleCreateProject}>
              <div className="form-group">
                <label>Project Name</label>
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Website Re-design"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description (Optional)</label>
                <input
                  type="text"
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Scope, goals, etc."
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowProjectModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {showMemberModal && (
        <div className="modal-overlay">
          <div className="modal-content glass animate-fade-in">
            <h3>Invite Member</h3>
            <button className="modal-close-btn" onClick={() => { setShowMemberModal(false); setMemberError(''); setMemberSuccess(''); }} title="Close">&times;</button>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '-10px' }}>Add a collaborator to this workspace by entering their email address.</p>
            {memberError && <div className="auth-error">{memberError}</div>}
            {memberSuccess && <div style={{ color: 'var(--color-done)', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.25)', padding: '12px 16px', borderRadius: 'var(--radius-md)', fontSize: '0.9rem' }}>{memberSuccess}</div>}
            <form className="modal-form" onSubmit={handleAddMember}>
              <div className="form-group">
                <label>User Email Address</label>
                <input
                  type="email"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="collaborator@example.com"
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => { setShowMemberModal(false); setMemberError(''); setMemberSuccess(''); }}>Done</button>
                <button type="submit" className="btn-primary">Invite</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
