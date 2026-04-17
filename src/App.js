import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './App.css';

const App = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => `session_${Date.now()}`);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [heartbeat, setHeartbeat] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  const API_URL = 'http://localhost:5000/api/chat';
  const UPLOAD_URL = 'http://localhost:5000/api/upload';

  // Heartbeat animation
  useEffect(() => {
    const interval = setInterval(() => {
      setHeartbeat(prev => !prev);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploadProgress(0);
    setLoading(true);

    try {
      const response = await axios.post(UPLOAD_URL, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });

      if (response.data.success) {
        setUploadedFile({
          filename: response.data.filename,
          content: response.data.content,
          type: response.data.type
        });

        const fileMessage = {
          id: Date.now(),
          role: 'system',
          content: `📎 File uploaded: ${response.data.filename}\n\nFile content has been extracted. You can now ask questions about this file.`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, fileMessage]);
      }
    } catch (error) {
      console.error('Upload error:', error);
      const errorMessage = {
        id: Date.now(),
        role: 'system',
        content: `❌ Failed to upload file: ${error.response?.data?.error || error.message}`,
        timestamp: new Date(),
        error: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const sendMessage = async () => {
    if ((!input.trim() && !uploadedFile) || loading) return;

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: input || (uploadedFile ? `I've uploaded a file: ${uploadedFile.filename}. Please analyze it.` : ''),
      timestamp: new Date(),
      hasFile: !!uploadedFile,
      filename: uploadedFile?.filename
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    const currentFile = uploadedFile;
    setInput('');
    setUploadedFile(null);
    setLoading(true);

    try {
      const response = await axios.post(API_URL, {
        message: currentInput,
        sessionId: sessionId,
        fileContext: currentFile
      });

      const aiMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: response.data.response,
        toolUsed: response.data.toolUsed,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error:', error);
      
      const errorMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: error.response?.data?.response || 'I apologize, but I encountered an error. Please try again.',
        error: true,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setUploadedFile(null);
  };

  const newChat = () => {
    setMessages([]);
    setInput('');
    setUploadedFile(null);
    window.location.reload();
  };

  return (
    <div className="app">
      {/* Willow Tree Background */}
      <div className="willow-tree">
        <div className="tree-trunk"></div>
        <div className="branches">
          <div className="branch branch-1"></div>
          <div className="branch branch-2"></div>
          <div className="branch branch-3"></div>
          <div className="branch branch-4"></div>
          <div className="branch branch-5"></div>
        </div>
        <div className="leaves">
          {[...Array(50)].map((_, i) => (
            <div key={i} className="leaf" style={{ 
              animationDelay: `${Math.random() * 5}s`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`
            }}></div>
          ))}
        </div>
        <div className="falling-leaves">
          {[...Array(20)].map((_, i) => (
            <div key={i} className="falling-leaf" style={{
              animationDelay: `${Math.random() * 10}s`,
              left: `${Math.random() * 100}%`,
              animationDuration: `${5 + Math.random() * 5}s`
            }}></div>
          ))}
        </div>
      </div>

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <button className="new-chat-btn" onClick={newChat}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            New Chat
          </button>
        </div>
        
        <div className="sidebar-content">
          <div className="chat-history">
            <div className="history-item active">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
              Current Chat
            </div>
          </div>
        </div>
        
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="avatar">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            <span>AI Chat User</span>
          </div>
        </div>
      </div>

      {/* Toggle Sidebar Button */}
      <button 
        className={`sidebar-toggle ${sidebarOpen ? 'open' : 'closed'}`}
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>

      {/* Main Chat Area */}
      <div className={`main-chat ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        {/* Header with Heartbeat */}
        <div className="chat-header">
          <div className="header-left">
            <div className={`heartbeat-icon ${heartbeat ? 'beat' : ''}`}>
              ❤️
            </div>
            <h1>AI Assistant with Willow & Heart</h1>
          </div>
          <div className="header-actions">
            <button className="action-btn" onClick={clearChat} title="Clear chat">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="3 6 5 6 21 6"></polygon>
                <path d="M8 6V4h8v2"></path>
                <rect x="10" y="10" width="4" height="8"></rect>
              </svg>
            </button>
          </div>
        </div>

        {/* Messages Container */}
        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-icon">
                <div className="heart-pulse">❤️</div>
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                  <circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>
                  <circle cx="17" cy="12" r="1.5" fill="currentColor"></circle>
                  <circle cx="7" cy="12" r="1.5" fill="currentColor"></circle>
                </svg>
              </div>
              <h2>How can I help you today?</h2>
              <p>Upload images, PDFs, or documents - I can read and analyze them!</p>
              <div className="suggestions">
                <button onClick={() => setInput("What's the current time?")}>
                  ⏰ Current Time
                </button>
                <button onClick={() => setInput("What's the weather like in New York?")}>
                  🌤️ Weather
                </button>
                <button onClick={() => setInput("Search for latest AI news")}>
                  🔍 Web Search
                </button>
                <button onClick={() => fileInputRef.current?.click()}>
                  📎 Upload File
                </button>
              </div>
            </div>
          ) : (
            <div className="messages-list">
              {messages.map((message) => (
                <div key={message.id} className={`message ${message.role}`}>
                  <div className="message-avatar">
                    {message.role === 'user' ? (
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                    ) : message.role === 'system' ? (
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                      </svg>
                    ) : (
                      <div className="heart-avatar">
                        ❤️
                      </div>
                    )}
                  </div>
                  <div className="message-content">
                    {message.hasFile && (
                      <div className="file-attachment">
                        📎 {message.filename}
                      </div>
                    )}
                    <div className="message-text">{message.content}</div>
                    {message.toolUsed && (
                      <div className="tool-badge">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
                        </svg>
                        Used: {message.toolUsed}
                      </div>
                    )}
                    <div className="message-time">
                      {message.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="message assistant">
                  <div className="message-avatar">
                    <div className="heart-beat-small">❤️</div>
                  </div>
                  <div className="message-content">
                    {uploadProgress > 0 ? (
                      <div className="upload-progress">
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div>
                        </div>
                        <span>Uploading file... {uploadProgress}%</span>
                      </div>
                    ) : (
                      <div className="typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    )}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="input-container">
          {uploadedFile && (
            <div className="file-preview">
              <div className="file-info">
                <span>📎 {uploadedFile.filename}</span>
                <button onClick={() => setUploadedFile(null)}>✕</button>
              </div>
            </div>
          )}
          <div className="input-wrapper">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={uploadedFile ? "Ask a question about the uploaded file..." : "Send a message or upload a file..."}
              rows="1"
              disabled={loading}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.txt,.doc,.docx"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            <button 
              className="attach-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              title="Attach file"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
              </svg>
            </button>
            <button 
              className="send-button" 
              onClick={sendMessage}
              disabled={loading || (!input.trim() && !uploadedFile)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </div>
          <div className="input-footer">
            <span>Supports images, PDFs, Word docs, and text files (max 10MB)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;