import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Video, VideoOff, ScreenShare, PhoneOff, 
  Maximize2, Minimize2, Users, Radio, Shield, Sparkles
} from 'lucide-react';
import io from 'socket.io-client';
import axios from 'axios';
import { BACKEND_URL } from '../../config';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' }
  ]
};

export default function LiveKitVideoPanel({
  roomId,
  username,
  role = 'developer',
  onClose,
  isDocked = false
}) {
  // Local state
  const [micEnabled, setMicEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [status, setStatus] = useState('connecting'); // 'connecting' | 'connected' | 'fallback'

  // Remote peer state
  const [remotePeer, setRemotePeer] = useState(null); // { socketId, username, role }
  const [remoteVideoEnabled, setRemoteVideoEnabled] = useState(true);
  const [remoteAudioEnabled, setRemoteAudioEnabled] = useState(true);
  const [isPeerConnected, setIsPeerConnected] = useState(false);

  // Refs for media elements & WebRTC
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const screenVideoRef = useRef(null);

  const mediaStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const socketRef = useRef(null);
  const candidateQueueRef = useRef([]);

  // Initialize Media and WebRTC Call
  useEffect(() => {
    let isMounted = true;

    async function setupCall() {
      try {
        setStatus('connecting');

        // Optional LiveKit token fetch (preserves existing architecture)
        try {
          await axios.get(`${BACKEND_URL}/api/livekit/token?room=${roomId}&username=${encodeURIComponent(username)}`);
        } catch {
          // Fallback gracefully without throwing
        }

        // 1. Get User Media (Camera & Mic)
        let localStream = null;
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          try {
            localStream = await navigator.mediaDevices.getUserMedia({
              video: { width: { ideal: 640 }, height: { ideal: 360 } },
              audio: true
            });
          } catch (mediaErr) {
            console.warn('Camera/mic access warning:', mediaErr.message);
            // Fallback audio-only or empty stream
            try {
              localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
              setVideoEnabled(false);
            } catch {
              console.warn('Mic access also blocked.');
            }
          }
        }

        if (!isMounted) {
          if (localStream) localStream.getTracks().forEach(t => t.stop());
          return;
        }

        mediaStreamRef.current = localStream;
        if (localVideoRef.current && localStream) {
          localVideoRef.current.srcObject = localStream;
        }
        setStatus('connected');

        // 2. Setup Socket.io connection for WebRTC signaling
        const socket = io(BACKEND_URL);
        socketRef.current = socket;

        // Helper: create peer connection
        const createPeerConnection = (targetSocketId) => {
          if (peerConnectionRef.current) {
            peerConnectionRef.current.close();
          }

          const pc = new RTCPeerConnection(ICE_SERVERS);
          peerConnectionRef.current = pc;
          candidateQueueRef.current = [];

          // Add local media tracks to peer connection
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => {
              pc.addTrack(track, mediaStreamRef.current);
            });
          }

          // Handle incoming remote tracks (Candidate or Interviewer)
          pc.ontrack = (event) => {
            console.log('[WebRTC] Received remote stream track:', event.track.kind);
            const [stream] = event.streams;
            if (remoteVideoRef.current && stream) {
              remoteVideoRef.current.srcObject = stream;
            }
            setIsPeerConnected(true);
          };

          // Handle ICE candidate generation
          pc.onicecandidate = (event) => {
            if (event.candidate && targetSocketId) {
              socket.emit('webrtc-ice-candidate', {
                to: targetSocketId,
                candidate: event.candidate
              });
            }
          };

          pc.onconnectionstatechange = () => {
            console.log('[WebRTC] Connection state:', pc.connectionState);
            if (pc.connectionState === 'connected') {
              setIsPeerConnected(true);
            } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
              setIsPeerConnected(false);
            }
          };

          return pc;
        };

        // Socket Event: New peer joined the call room
        socket.on('peer-joined-call', async (peerData) => {
          console.log('[WebRTC] Peer joined call:', peerData);
          setRemotePeer(peerData);

          const pc = createPeerConnection(peerData.socketId);

          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit('webrtc-offer', {
              to: peerData.socketId,
              offer,
              username,
              role
            });
          } catch (err) {
            console.error('[WebRTC] Error creating offer:', err);
          }
        });

        // Socket Event: Received offer from existing peer
        socket.on('webrtc-offer', async ({ from, offer, username: peerName, role: peerRole }) => {
          console.log('[WebRTC] Received offer from:', peerName, peerRole);
          setRemotePeer({ socketId: from, username: peerName, role: peerRole });

          const pc = createPeerConnection(from);

          try {
            await pc.setRemoteDescription(new RTCSessionDescription(offer));

            // Flush any queued ICE candidates
            while (candidateQueueRef.current.length > 0) {
              const cand = candidateQueueRef.current.shift();
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            }

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);

            socket.emit('webrtc-answer', {
              to: from,
              answer
            });
          } catch (err) {
            console.error('[WebRTC] Error handling offer:', err);
          }
        });

        // Socket Event: Received answer to our offer
        socket.on('webrtc-answer', async ({ from, answer }) => {
          console.log('[WebRTC] Received answer from:', from);
          const pc = peerConnectionRef.current;
          if (pc) {
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(answer));
              // Flush any queued ICE candidates
              while (candidateQueueRef.current.length > 0) {
                const cand = candidateQueueRef.current.shift();
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              }
            } catch (err) {
              console.error('[WebRTC] Error setting remote description:', err);
            }
          }
        });

        // Socket Event: Received ICE Candidate
        socket.on('webrtc-ice-candidate', async ({ candidate }) => {
          const pc = peerConnectionRef.current;
          if (pc && pc.remoteDescription && pc.remoteDescription.type) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (err) {
              console.error('[WebRTC] Error adding ICE candidate:', err);
            }
          } else {
            candidateQueueRef.current.push(candidate);
          }
        });

        // Socket Event: Remote peer toggled audio or video
        socket.on('remote-track-status-changed', ({ trackType, enabled }) => {
          if (trackType === 'video') setRemoteVideoEnabled(enabled);
          if (trackType === 'audio') setRemoteAudioEnabled(enabled);
        });

        // Socket Event: Peer left call
        socket.on('peer-left-call', () => {
          console.log('[WebRTC] Remote peer left call');
          setRemotePeer(null);
          setIsPeerConnected(false);
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = null;
          }
        });

        // Join the video call signaling room
        socket.emit('join-video-call', { roomId, username, role });

      } catch (err) {
        console.error('Setup call error:', err);
        setStatus('fallback');
      }
    }

    setupCall();

    return () => {
      isMounted = false;

      // Notify socket we are leaving call
      if (socketRef.current) {
        socketRef.current.emit('leave-video-call', { roomId });
        socketRef.current.disconnect();
      }

      // Close WebRTC connection
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
      }

      // Stop local audio/video media tracks
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, [roomId, username, role]);

  // Toggle Microphone
  const toggleMic = () => {
    const nextState = !micEnabled;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = nextState;
      });
    }
    setMicEnabled(nextState);

    if (socketRef.current) {
      socketRef.current.emit('track-status-changed', {
        roomId,
        trackType: 'audio',
        enabled: nextState
      });
    }
  };

  // Toggle Camera
  const toggleVideo = async () => {
    const nextState = !videoEnabled;
    if (mediaStreamRef.current) {
      const videoTracks = mediaStreamRef.current.getVideoTracks();
      if (videoTracks.length > 0) {
        videoTracks.forEach(track => {
          track.enabled = nextState;
        });
        setVideoEnabled(nextState);
      } else if (nextState) {
        try {
          const newStream = await navigator.mediaDevices.getUserMedia({ video: true });
          const newTrack = newStream.getVideoTracks()[0];
          mediaStreamRef.current.addTrack(newTrack);
          if (peerConnectionRef.current) {
            peerConnectionRef.current.addTrack(newTrack, mediaStreamRef.current);
          }
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = mediaStreamRef.current;
          }
          setVideoEnabled(true);
        } catch (e) {
          console.error('Error re-enabling video:', e);
        }
      }
    } else {
      setVideoEnabled(nextState);
    }

    if (socketRef.current) {
      socketRef.current.emit('track-status-changed', {
        roomId,
        trackType: 'video',
        enabled: nextState
      });
    }
  };

  // Toggle Screen Share
  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach(t => t.stop());
        screenStreamRef.current = null;
      }
      setIsScreenSharing(false);
    } else {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
          const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
          screenStreamRef.current = screenStream;
          if (screenVideoRef.current) {
            screenVideoRef.current.srcObject = screenStream;
          }
          screenStream.getVideoTracks()[0].onended = () => {
            setIsScreenSharing(false);
            screenStreamRef.current = null;
          };
          setIsScreenSharing(true);
        }
      } catch (err) {
        console.warn('Screen share canceled or error:', err.message);
      }
    }
  };

  const handleEndCall = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(t => t.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    if (onClose) onClose();
  };

  // ── Minimized Floating Picture-in-Picture Bar ──────────────────────
  if (isMinimized) {
    return (
      <div 
        style={{
          position: 'fixed',
          bottom: '1.5rem',
          right: '1.5rem',
          background: 'rgba(15, 17, 26, 0.96)',
          border: '1px solid rgba(139, 92, 246, 0.4)',
          borderRadius: '14px',
          padding: '0.65rem 1.1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
          boxShadow: '0 12px 36px rgba(0,0,0,0.6)',
          zIndex: 9999,
          backdropFilter: 'blur(16px)',
          animation: 'slideUp 0.2s ease-out'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ 
            width: '10px', 
            height: '10px', 
            borderRadius: '50%', 
            background: isPeerConnected ? '#10B981' : '#F59E0B',
            boxShadow: isPeerConnected ? '0 0 10px #10B981' : '0 0 10px #F59E0B'
          }} />
          <span style={{ fontSize: '0.85rem', color: '#FFFFFF', fontWeight: 600 }}>
            {isPeerConnected 
              ? `Live Call: ${remotePeer?.username || 'Peer'}`
              : 'Waiting for Peer...'
            }
          </span>
        </div>
        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <button 
            onClick={toggleMic}
            style={{
              background: micEnabled ? 'rgba(255,255,255,0.08)' : 'rgba(239, 68, 68, 0.2)',
              color: micEnabled ? '#FFFFFF' : '#EF4444',
              border: 'none',
              borderRadius: '8px',
              padding: '7px',
              cursor: 'pointer'
            }}
            title={micEnabled ? 'Mute' : 'Unmute'}
          >
            {micEnabled ? <Mic size={15} /> : <MicOff size={15} />}
          </button>
          <button 
            onClick={() => setIsMinimized(false)}
            style={{
              background: 'rgba(255,255,255,0.08)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '7px',
              cursor: 'pointer'
            }}
            title="Expand Call Window"
          >
            <Maximize2 size={15} />
          </button>
          <button 
            onClick={handleEndCall}
            style={{
              background: 'rgba(239, 68, 68, 0.85)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '7px',
              cursor: 'pointer'
            }}
            title="Leave Call"
          >
            <PhoneOff size={15} />
          </button>
        </div>
      </div>
    );
  }

  // Determine dynamic badge colors
  const isInterviewer = role?.toLowerCase() === 'interviewer';
  const myRoleColor = isInterviewer ? '#A855F7' : '#06B6D4';
  const remoteRoleColor = remotePeer?.role?.toLowerCase() === 'interviewer' ? '#A855F7' : '#06B6D4';

  return (
    <div 
      style={{
        position: isDocked ? 'relative' : 'fixed',
        bottom: isDocked ? 'auto' : '1.5rem',
        right: isDocked ? 'auto' : '1.5rem',
        width: isDocked ? '100%' : '660px',
        maxWidth: '92vw',
        background: 'rgba(13, 15, 23, 0.96)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75), 0 0 20px rgba(139, 92, 246, 0.15)',
        zIndex: 9999,
        backdropFilter: 'blur(20px)',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* ── Top Header Bar ─────────────────────────────────────────── */}
      <div 
        style={{
          padding: '0.85rem 1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0) 100%)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%)',
            padding: '7px',
            borderRadius: '8px',
            display: 'flex',
            color: '#FFFFFF',
            boxShadow: '0 4px 12px rgba(139, 92, 246, 0.35)'
          }}>
            <Radio size={16} />
          </div>
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '8px' }}>
              Live Interview Call
              <span style={{
                fontSize: '0.68rem',
                background: 'rgba(139, 92, 246, 0.2)',
                color: '#C4B5FD',
                padding: '2px 8px',
                borderRadius: '12px',
                border: '1px solid rgba(139, 92, 246, 0.3)'
              }}>
                WebRTC P2P
              </span>
            </div>
            <div style={{ fontSize: '0.74rem', color: isPeerConnected ? '#10B981' : '#F59E0B', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
              <span style={{ 
                width: '7px', 
                height: '7px', 
                borderRadius: '50%', 
                background: isPeerConnected ? '#10B981' : '#F59E0B',
                boxShadow: isPeerConnected ? '0 0 8px #10B981' : '0 0 8px #F59E0B'
              }}></span>
              {isPeerConnected 
                ? `Connected with ${remotePeer?.username || 'Peer'}`
                : `Waiting for ${isInterviewer ? 'Candidate' : 'Interviewer'} to join...`
              }
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          {!isDocked && (
            <button 
              onClick={() => setIsMinimized(true)}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94A3B8',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '6px',
                transition: 'all 0.2s'
              }}
              title="Minimize to PIP"
            >
              <Minimize2 size={15} />
            </button>
          )}
          <button 
            onClick={handleEndCall}
            style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#EF4444',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              transition: 'all 0.2s'
            }}
            title="Leave Call"
          >
            <PhoneOff size={15} />
          </button>
        </div>
      </div>

      {/* ── Video Streams Container (TWO BOXES SIDE-BY-SIDE) ───────── */}
      <div style={{ padding: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div 
          style={{
            display: 'grid',
            gridTemplateColumns: isDocked ? '1fr' : 'repeat(2, minmax(0, 1fr))',
            gap: '0.75rem'
          }}
        >
          {/* ════ BOX 1: LOCAL USER (YOU) ════ */}
          <div 
            style={{
              position: 'relative',
              width: '100%',
              height: '190px',
              background: '#090B10',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {videoEnabled ? (
              <video 
                ref={localVideoRef}
                autoPlay 
                playsInline 
                muted 
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scaleX(-1)' // Mirror for natural webcam look
                }}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: '#94A3B8' }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #8B5CF6, #3B82F6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.3rem',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  boxShadow: '0 4px 16px rgba(139, 92, 246, 0.4)'
                }}>
                  {username ? username.charAt(0).toUpperCase() : 'U'}
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>Camera Off</span>
              </div>
            )}

            {/* Bottom-left: Name & Mic indicator */}
            <div 
              style={{
                position: 'absolute',
                bottom: '8px',
                left: '8px',
                background: 'rgba(0, 0, 0, 0.75)',
                backdropFilter: 'blur(8px)',
                padding: '4px 9px',
                borderRadius: '7px',
                fontSize: '0.75rem',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                border: '1px solid rgba(255, 255, 255, 0.08)'
              }}
            >
              <span style={{ fontWeight: 600 }}>{username}</span>
              <span style={{ color: '#94A3B8', fontSize: '0.7rem' }}>(You)</span>
              {!micEnabled && <MicOff size={13} style={{ color: '#EF4444' }} />}
            </div>

            {/* Top-right: Role Badge */}
            <div 
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                background: `rgba(${isInterviewer ? '168, 85, 247' : '6, 182, 212'}, 0.25)`,
                border: `1px solid ${myRoleColor}`,
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '0.68rem',
                color: '#FFFFFF',
                textTransform: 'uppercase',
                fontWeight: 700,
                letterSpacing: '0.5px'
              }}
            >
              {role}
            </div>
          </div>

          {/* ════ BOX 2: REMOTE USER (INTERVIEWEE / INTERVIEWER) ════ */}
          <div 
            style={{
              position: 'relative',
              width: '100%',
              height: '190px',
              background: '#090B10',
              borderRadius: '12px',
              overflow: 'hidden',
              border: isPeerConnected 
                ? '1px solid rgba(16, 185, 129, 0.35)' 
                : '1px dashed rgba(255, 255, 255, 0.15)',
              boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isPeerConnected ? (
              remoteVideoEnabled ? (
                <video 
                  ref={remoteVideoRef}
                  autoPlay 
                  playsInline 
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: '#94A3B8' }}>
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #10B981, #06B6D4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.3rem',
                    fontWeight: 700,
                    color: '#FFFFFF'
                  }}>
                    {remotePeer?.username ? remotePeer.username.charAt(0).toUpperCase() : 'P'}
                  </div>
                  <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>Camera Off</span>
                </div>
              )
            ) : (
              /* Waiting Card when 2nd participant hasn't joined */
              <div style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                justifyContent: 'center', 
                padding: '1.25rem',
                textAlign: 'center',
                gap: '0.6rem'
              }}>
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94A3B8',
                  position: 'relative'
                }}>
                  <Users size={20} />
                  <span style={{
                    position: 'absolute',
                    top: '-2px',
                    right: '-2px',
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: '#F59E0B',
                    animation: 'pulse 1.8s infinite'
                  }}></span>
                </div>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#E2E8F0' }}>
                    Waiting for {isInterviewer ? 'Candidate' : 'Interviewer'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                    Live video connects automatically when peer opens call
                  </div>
                </div>
              </div>
            )}

            {/* Bottom-left: Remote Participant Name & Mic */}
            {isPeerConnected && (
              <div 
                style={{
                  position: 'absolute',
                  bottom: '8px',
                  left: '8px',
                  background: 'rgba(0, 0, 0, 0.75)',
                  backdropFilter: 'blur(8px)',
                  padding: '4px 9px',
                  borderRadius: '7px',
                  fontSize: '0.75rem',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  border: '1px solid rgba(255, 255, 255, 0.08)'
                }}
              >
                <span style={{ fontWeight: 600 }}>{remotePeer?.username || 'Peer'}</span>
                {!remoteAudioEnabled && <MicOff size={13} style={{ color: '#EF4444' }} />}
              </div>
            )}

            {/* Top-right: Remote Role Badge */}
            {isPeerConnected && (
              <div 
                style={{
                  position: 'absolute',
                  top: '8px',
                  right: '8px',
                  background: `rgba(${remotePeer?.role === 'interviewer' ? '168, 85, 247' : '6, 182, 212'}, 0.25)`,
                  border: `1px solid ${remoteRoleColor}`,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  fontSize: '0.68rem',
                  color: '#FFFFFF',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  letterSpacing: '0.5px'
                }}
              >
                {remotePeer?.role || 'Peer'}
              </div>
            )}
          </div>
        </div>

        {/* ── Screen Share Box (If Active) ────────────────────────── */}
        {isScreenSharing && (
          <div 
            style={{
              position: 'relative',
              width: '100%',
              height: '180px',
              background: '#090B10',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid rgba(59, 130, 246, 0.45)',
              boxShadow: '0 6px 20px rgba(59, 130, 246, 0.15)'
            }}
          >
            <video 
              ref={screenVideoRef}
              autoPlay 
              playsInline 
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
            <div 
              style={{
                position: 'absolute',
                top: '8px',
                left: '8px',
                background: 'rgba(59, 130, 246, 0.8)',
                backdropFilter: 'blur(6px)',
                padding: '3px 8px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                color: '#FFFFFF',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <ScreenShare size={12} />
              Your Screen Presentation
            </div>
          </div>
        )}
      </div>

      {/* ── Control Bar ─────────────────────────────────────────────── */}
      <div 
        style={{
          padding: '0.75rem 1.25rem',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.75rem',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(0, 0, 0, 0.3)'
        }}
      >
        {/* Mic Button */}
        <button 
          onClick={toggleMic}
          style={{
            background: micEnabled ? 'rgba(255, 255, 255, 0.08)' : 'rgba(239, 68, 68, 0.25)',
            border: micEnabled ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgba(239, 68, 68, 0.5)',
            color: micEnabled ? '#FFFFFF' : '#EF4444',
            padding: '8px 14px',
            borderRadius: '9px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.82rem',
            fontWeight: 500,
            transition: 'all 0.2s'
          }}
          title={micEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
        >
          {micEnabled ? <Mic size={16} /> : <MicOff size={16} />}
          <span>{micEnabled ? 'Mute' : 'Unmuted'}</span>
        </button>

        {/* Video Button */}
        <button 
          onClick={toggleVideo}
          style={{
            background: videoEnabled ? 'rgba(255, 255, 255, 0.08)' : 'rgba(239, 68, 68, 0.25)',
            border: videoEnabled ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgba(239, 68, 68, 0.5)',
            color: videoEnabled ? '#FFFFFF' : '#EF4444',
            padding: '8px 14px',
            borderRadius: '9px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.82rem',
            fontWeight: 500,
            transition: 'all 0.2s'
          }}
          title={videoEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
        >
          {videoEnabled ? <Video size={16} /> : <VideoOff size={16} />}
          <span>{videoEnabled ? 'Stop Video' : 'Start Video'}</span>
        </button>

        {/* Screen Share Button */}
        <button 
          onClick={toggleScreenShare}
          style={{
            background: isScreenSharing ? 'rgba(59, 130, 246, 0.25)' : 'rgba(255, 255, 255, 0.08)',
            border: isScreenSharing ? '1px solid rgba(59, 130, 246, 0.6)' : '1px solid rgba(255, 255, 255, 0.15)',
            color: isScreenSharing ? '#60A5FA' : '#FFFFFF',
            padding: '8px 14px',
            borderRadius: '9px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.82rem',
            fontWeight: 500,
            transition: 'all 0.2s'
          }}
          title={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
        >
          <ScreenShare size={16} />
          <span>{isScreenSharing ? 'Sharing' : 'Share'}</span>
        </button>

        {/* Leave Call Button */}
        <button 
          onClick={handleEndCall}
          style={{
            background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
            border: 'none',
            color: '#FFFFFF',
            padding: '8px 16px',
            borderRadius: '9px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.82rem',
            fontWeight: 600,
            boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
            transition: 'all 0.2s'
          }}
          title="Leave Call"
        >
          <PhoneOff size={16} />
          <span>Leave</span>
        </button>
      </div>
    </div>
  );
}
