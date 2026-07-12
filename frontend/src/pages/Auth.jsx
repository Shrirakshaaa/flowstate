import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import './Auth.css';

export const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login, register } = useApp();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password, fullName);
      }
    } catch (err) {
      setError(err);
      setIsSubmitting(false);
    }
  };

  const handleToggleMode = () => {
    setIsLogin(!isLogin);
    setEmail('');
    setPassword('');
    setFullName('');
    setError('');
  };

  return (
    <div className="auth-container">
      <div className="auth-card glass-card animate-fade-in">
        <div className="auth-header">
          <h2>FlowState</h2>
          <p>{isLogin ? 'Welcome back! Log in to your workspace' : 'Get started with a free collaborative workspace'}</p>
        </div>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="John Doe"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button className="auth-submit-btn" type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <span>Connecting...</span>
            ) : (
              <span>{isLogin ? 'Log In' : 'Create Account'}</span>
            )}
          </button>
        </form>

        <div className="auth-toggle">
          {isLogin ? (
            <p>
              New to FlowState? <span onClick={handleToggleMode}>Create an account</span>
            </p>
          ) : (
            <p>
              Already have an account? <span onClick={handleToggleMode}>Sign in</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
