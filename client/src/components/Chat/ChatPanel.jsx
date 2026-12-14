import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import io from 'socket.io-client';
import { BACKEND_URL } from '../../config';

export default function ChatPanel({ roomId, username }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Connect to standard Socket.io backend
    const newSocket = io(BACKEND_URL);
    setSocket(newSocket);

    newSocket.emit('join-room-presence', { roomId, username, color: '#ffffff' });

    // Listen for chat messages
    newSocket.on('chat-message', (data) => {
      setMessages(prev => [...prev, data]);
    });

    // Listen for join announcements
    newSocket.on('user-joined', (data) => {
      if (data.username !== username) {
        setMessages(prev => [...prev, { system: true, text: `${data.username} joined the session.` }]);
      }
    });

    return () => {
      newSocket.off('chat-message');
      newSocket.off('user-joined');
      newSocket.disconnect();
    };
  }, [roomId, username]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket) return;

    const data = {
      roomId,
      username,
      text: newMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    socket.emit('send-chat', data);
    setMessages(prev => [...prev, data]); // Add locally
    setNewMessage('');
  };

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', border: 'none', borderLeft: '1px solid var(--border-light)', borderRadius: 0, backgroundColor: 'var(--bg-surface)' }}>
      <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <MessageSquare size={18} color="var(--accent-primary)" />
        <h4 style={{ fontWeight: 600 }}>Room Chat</h4>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {messages.map((msg, i) => (
          msg.system ? (
            <div key={i} style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-tertiary)', margin: '0.5rem 0' }}>
              {msg.text}
            </div>
          ) : (
            <div key={i} style={{ 
              alignSelf: msg.username === username ? 'flex-end' : 'flex-start',
              backgroundColor: msg.username === username ? 'var(--accent-primary)' : 'var(--bg-elevated)',
              padding: '0.5rem 0.75rem', 
              borderRadius: 'var(--radius-md)',
              maxWidth: '85%',
              borderBottomRightRadius: msg.username === username ? 0 : 'var(--radius-md)',
              borderBottomLeftRadius: msg.username !== username ? 0 : 'var(--radius-md)'
            }}>
              {msg.username !== username && (
                <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginBottom: '0.25rem', fontWeight: 600 }}>
                  {msg.username}
                </div>
              )}
              <div style={{ fontSize: '0.875rem', wordBreak: 'break-word', color: msg.username === username ? '#ffffff' : 'var(--text-primary)' }}>
                {msg.text}
              </div>
              <div style={{ fontSize: '0.65rem', color: msg.username === username ? 'rgba(255,255,255,0.7)' : 'var(--text-tertiary)', textAlign: 'right', marginTop: '0.25rem' }}>
                {msg.timestamp}
              </div>
            </div>
          )
        ))}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendMessage} style={{ padding: '1rem', borderTop: '1px solid var(--border-light)', display: 'flex', gap: '0.5rem' }}>
        <input 
          type="text" 
          className="input-field" 
          value={newMessage} 
          onChange={(e) => setNewMessage(e.target.value)} 
          placeholder="Message room..." 
          style={{ padding: '0.5rem', flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }}
        />
        <button type="submit" className="btn-primary" style={{ padding: '0.5rem 0.75rem' }} disabled={!newMessage.trim()}>
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
