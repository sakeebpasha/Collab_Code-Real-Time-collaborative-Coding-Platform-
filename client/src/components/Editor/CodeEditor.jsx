import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import Editor from '@monaco-editor/react';
import * as Y from 'yjs';
import { SocketIOProvider } from 'y-socket.io';
import { MonacoBinding } from 'y-monaco';
import { BACKEND_URL } from '../../config';

const CodeEditor = forwardRef(({ roomId, username, language }, ref) => {
  const editorRef = useRef(null);
  const [status, setStatus] = useState('connecting...');

  // Using a predefined list of colors for cursors
  const colors = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'];
  const userColor = useRef(colors[Math.floor(Math.random() * colors.length)]).current;

  useImperativeHandle(ref, () => ({
    getValue: () => {
      return editorRef.current ? editorRef.current.getValue() : '';
    },
    setValue: (val) => {
      if (editorRef.current) {
        editorRef.current.setValue(val);
      }
    }
  }));

  useEffect(() => {
    // Cleanup refs for Yjs resources
    let binding, provider, ydoc;

    // We store cleanup in a ref so handleEditorDidMount can register it
    return () => {
      if (cleanupRef.current) cleanupRef.current();
    };
  }, []);

  const cleanupRef = useRef(null);

  function handleEditorDidMount(editor) {
    editorRef.current = editor;

    // 1. Initialize Yjs document
    const ydoc = new Y.Doc();

    // 2. Initialize socket.io provider
    const provider = new SocketIOProvider(
      BACKEND_URL,
      roomId,
      ydoc,
      { autoConnect: true }
    );

    // 3. Status updates
    provider.on('status', ({ status }) => {
      setStatus(status);
    });

    // 4. Awareness protocol (cursor positions & names)
    const awareness = provider.awareness;
    awareness.setLocalStateField('user', {
      name: username || 'Anonymous',
      color: userColor
    });

    // 5. Setup Monaco Binding
    const ytext = ydoc.getText('monaco');
    const binding = new MonacoBinding(
      ytext,
      editorRef.current.getModel(),
      new Set([editorRef.current]),
      awareness
    );

    // Register cleanup
    cleanupRef.current = () => {
      binding.destroy();
      provider.destroy();
      ydoc.destroy();
    };
  }

  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ 
        padding: '0.5rem 1rem', 
        background: 'var(--bg-elevated)', 
        borderBottom: '1px solid var(--border-light)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '0.875rem',
        color: 'var(--text-secondary)'
      }}>
        <span>CRDT Sync Protocol: <span style={{ color: status === 'connected' ? 'var(--success)' : 'var(--warning)', fontWeight: 600 }}>{status}</span></span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
           <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: userColor }}></div>
           <span>You: {username}</span>
        </div>
      </div>
      <div style={{ flex: 1, position: 'relative' }}>
        <Editor
          height="100%"
          language={language || 'javascript'}
          theme="vs-dark"
          onMount={handleEditorDidMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: 'JetBrains Mono',
            padding: { top: 16 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: true,
          }}
        />
        
        {/* CSS for custom Monaco cursor tooltips injected globally */}
        <style>{`
          .yRemoteSelection { 
            background-color: rgb(250, 129, 0, 0.5);
            margin-top: -2px;
            margin-bottom: -2px;
          }
          .yRemoteSelectionHead {
            position: absolute;
            border-left: 2px solid orange;
            border-top: 2px solid orange;
            border-bottom: 2px solid orange;
            height: 100%;
            box-sizing: border-box;
          }
          .yRemoteSelectionHead::after {
            position: absolute;
            content: ' ';
            border: 3px solid orange;
            border-radius: 4px;
            left: -4px;
            top: -5px;
          }
          .yRemoteSelectionHead:hover::before {
            content: attr(data-clientid);
            position: absolute;
            background-color: orange;
            color: white;
            font-size: 12px;
            padding: 2px 6px;
            border-radius: 4px;
            top: -24px;
            left: -2px;
            white-space: nowrap;
            z-index: 10;
          }
        `}</style>
      </div>
    </div>
  );
});

export default CodeEditor;
