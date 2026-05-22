import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Peer from 'simple-peer';
import {
  FiCopy, FiCheck, FiUsers, FiMic, FiMicOff,
  FiVideoOff, FiMonitor,
} from 'react-icons/fi';
import Icon from '../../utils/Icon';
import BottomBar from '../../components/BottomBar/BottomBar';
import Chat from '../../components/Chat/Chat';
import VideoCard from '../../components/Video/VideoCard';
import socket from '../../constants/socket';
import './Room.scss';

interface UserAVState {
  video: boolean;
  audio: boolean;
}
interface UserVideoAudio {
  [userName: string]: UserAVState;
}

// ── Helper: replace a video track in a peer connection directly via RTCRtpSender
// This bypasses simple-peer's replaceTrack which has stream-mutation side effects.
function replaceVideoTrack(peer: any, newTrack: MediaStreamTrack | null) {
  try {
    // simple-peer stores the RTCPeerConnection as _pc or _channel's pc
    const pc: RTCPeerConnection | undefined = peer._pc || peer._channel?._pc;
    if (!pc) {
      console.warn('replaceVideoTrack: No _pc found on peer');
      return;
    }
    const senders = pc.getSenders();
    // Find the video sender — it may have a null track if video was previously removed
    const videoSender = senders.find(
      (s) => s.track?.kind === 'video' || (s as any).kind === 'video'
    ) || senders.find(
      (s) => !s.track && s !== senders.find((ss) => ss.track?.kind === 'audio')
    );
    if (videoSender && newTrack) {
      videoSender.replaceTrack(newTrack).catch((err: any) =>
        console.error('replaceTrack failed:', err)
      );
    } else {
      console.warn('replaceVideoTrack: No video sender found, senders:', senders.length);
    }
  } catch (e) {
    console.error('replaceVideoTrack error:', e);
  }
}

const Room = () => {
  const currentUser = sessionStorage.getItem('user') || 'Guest';
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  const [peers, setPeers] = useState<any[]>([]);
  const initialVideo = sessionStorage.getItem('initialVideo') !== 'false';
  const initialAudio = sessionStorage.getItem('initialAudio') !== 'false';

  const [userVideoAudio, setUserVideoAudio] = useState<UserVideoAudio>({
    localUser: { video: initialVideo, audio: initialAudio },
  });
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [displayChat, setDisplayChat] = useState(false);
  const [screenShare, setScreenShare] = useState(false);
  const [showVideoDevices, setShowVideoDevices] = useState(false);
  const [copied, setCopied] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const peersRef = useRef<any[]>([]);
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const screenTrackRef = useRef<MediaStreamTrack | null>(null);
  const userStream = useRef<MediaStream | null>(null);

  // ICE servers for WebRTC (STUN for NAT traversal)
  const iceConfig = useRef({
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
    ],
  });

  // ── Main effect: media + socket ──────────────────────────
  useEffect(() => {
    navigator?.mediaDevices?.enumerateDevices().then((devices) => {
      setVideoDevices(devices.filter((d) => d.kind === 'videoinput'));
    });

    const getMediaStream = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMediaError('Secure context (HTTPS) is required for camera & mic access on mobile.');
        return;
      }
      try {
        let stream: MediaStream = new MediaStream();
        let videoAllowed = true;
        let audioAllowed = true;

        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        } catch (err) {
          console.warn('Failed to capture both video and audio in Room, trying video only:', err);
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            audioAllowed = false;
          } catch (errVideo) {
            console.warn('Failed to capture video in Room, trying audio only:', errVideo);
            try {
              stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
              videoAllowed = false;
            } catch (errAudio) {
              console.warn('Failed to capture audio/video in Room, using empty stream:', errAudio);
              stream = new MediaStream();
              videoAllowed = false;
              audioAllowed = false;
            }
          }
        }

        userStream.current = stream;

        const finalVideoState = videoAllowed ? initialVideo : false;
        const finalAudioState = audioAllowed ? initialAudio : false;

        // Apply initial mic/camera states
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) videoTrack.enabled = finalVideoState;
        const audioTrack = stream.getAudioTracks()[0];
        if (audioTrack) audioTrack.enabled = finalAudioState;

        if (userVideoRef.current && stream.getVideoTracks().length > 0) {
          userVideoRef.current.srcObject = stream;
        }

        setUserVideoAudio((prev) => ({
          ...prev,
          localUser: { video: finalVideoState, audio: finalAudioState },
        }));

        socket.emit('BE-join-room', {
          roomId,
          userName: currentUser,
          video: finalVideoState,
          audio: finalAudioState,
        });

        // ── Helper: destroy & remove a peer by ID ──
        const destroyPeerById = (id: string) => {
          const existing = peersRef.current.find((p) => p.peerID === id);
          if (existing?.peer) {
            try { existing.peer.destroy(); } catch (e) { /* */ }
          }
          peersRef.current = peersRef.current.filter((p) => p.peerID !== id);
        };

        // ── Users already in room call us ──
        socket.on('FE-user-join', (users: { userId: string; info: any }[]) => {
          users.forEach(({ userId, info }) => {
            if (!info || info.userName === currentUser) return;
            // Only create peer if we don't already have one for this user
            const existing = peersRef.current.find((p) => p.peerID === userId);
            if (existing) return; // Already connected, skip

            const currentStream = userStream.current || stream;
            const peer: any = createPeer(userId, socket.id as string, currentStream);
            peer.userName = info.userName;
            peer.peerID = userId;
            peersRef.current.push({ peerID: userId, peer, userName: info.userName });
            setPeers((prev) => [...prev, peer]);
            // Initialise this user's AV state from server's authoritative data
            setUserVideoAudio((prev) => ({
              ...prev,
              [info.userName]: {
                video: typeof info.video === 'boolean' ? info.video : true,
                audio: typeof info.audio === 'boolean' ? info.audio : true,
              },
            }));
          });
        });

        // ── New user calling us ──
        socket.on('FE-receive-call', ({ signal, from, info }: any) => {
          if (!info) return;
          const existing = peersRef.current.find((p) => p.peerID === from);
          if (existing?.peer && !existing.peer.destroyed) {
            // Already have an active connection — don't create a duplicate
            return;
          }
          // Destroy stale/broken peer if any
          destroyPeerById(from);

          const currentStream = userStream.current || stream;
          const peer: any = addPeer(signal, from, currentStream);
          peer.userName = info.userName;
          peersRef.current.push({ peerID: from, peer, userName: info.userName });
          setPeers((prev) => {
            const filtered = prev.filter((p) => p.peerID !== from);
            return [...filtered, peer];
          });
          setUserVideoAudio((prev) => ({
            ...prev,
            [info.userName]: {
              video: typeof info.video === 'boolean' ? info.video : true,
              audio: typeof info.audio === 'boolean' ? info.audio : true,
            },
          }));
        });

        // ── Our offer accepted ──
        socket.on('FE-call-accepted', ({ signal, answerId }: any) => {
          const peerObj = peersRef.current.find((p) => p.peerID === answerId);
          if (peerObj?.peer && !peerObj.peer.destroyed) {
            try { peerObj.peer.signal(signal); }
            catch (e) { console.error('FE-call-accepted signal error:', e); }
          }
        });

        // ── User left ──
        socket.on('FE-user-leave', ({ userId }: any) => {
          destroyPeerById(userId);
          setPeers((prev) => prev.filter((p) => p.peerID !== userId));
        });

        /**
         * ── Remote user toggled camera/mic ──
         * Server now sends the ACTUAL resulting video & audio booleans,
         * so we set state directly instead of toggling (eliminates desync).
         */
        socket.on('FE-toggle-camera', ({ userId, video, audio }: any) => {
          const peerObj = peersRef.current.find((p) => p.peerID === userId);
          if (!peerObj) return;
          setUserVideoAudio((prev) => ({
            ...prev,
            [peerObj.userName]: {
              video: typeof video === 'boolean' ? video : prev[peerObj.userName]?.video ?? true,
              audio: typeof audio === 'boolean' ? audio : prev[peerObj.userName]?.audio ?? true,
            },
          }));
        });

      } catch (error) {
        console.error('Error accessing media devices:', error);
      }
    };

    getMediaStream();

    return () => {
      socket.off('FE-user-join');
      socket.off('FE-receive-call');
      socket.off('FE-call-accepted');
      socket.off('FE-user-leave');
      socket.off('FE-toggle-camera');
      peersRef.current.forEach(({ peer }) => { try { peer.destroy(); } catch (e) {} });
      peersRef.current = [];
      setPeers([]);
      userStream.current?.getTracks().forEach((t) => t.stop());
      userStream.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── WebRTC helpers ──────────────────────────────────────
  function createPeer(userId: string, caller: string, stream: MediaStream) {
    const peer = new Peer({ initiator: true, trickle: false, stream, config: iceConfig.current });
    peer.on('signal', (signal: any) => {
      socket.emit('BE-call-user', { userToCall: userId, from: caller, signal });
    });
    peer.on('error', (err: any) => console.error('Peer error (create):', err));
    return peer;
  }

  function addPeer(incomingSignal: any, callerId: string, stream: MediaStream) {
    const peer = new Peer({ initiator: false, trickle: false, stream, config: iceConfig.current });
    peer.on('signal', (signal: any) => {
      socket.emit('BE-accept-call', { signal, to: callerId });
    });
    peer.on('error', (err: any) => console.error('Peer error (add):', err));
    try { peer.signal(incomingSignal); } catch (e) { console.error('Incoming signal error:', e); }
    return peer;
  }

  // ── Stop screen sharing (used from button and track-ended event) ──
  const stopScreenSharing = useCallback(() => {
    const originalVideoTrack = userStream.current?.getVideoTracks()[0];

    // Restore original webcam track in all peer connections
    peersRef.current.forEach(({ peer }) => {
      if (!peer || peer.destroyed) return;
      if (originalVideoTrack) replaceVideoTrack(peer, originalVideoTrack);
    });

    // Restore local preview
    if (userVideoRef.current && userStream.current) {
      userVideoRef.current.srcObject = userStream.current;
    }

    screenTrackRef.current?.stop();
    screenTrackRef.current = null;
    setScreenShare(false);
  }, []);

  // ── Controls ─────────────────────────────────────────────
  const clickChat = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setDisplayChat((prev) => !prev);
    setUnreadCount(0);
  }, []);

  const onNewMessage = useCallback(() => setUnreadCount((n) => n + 1), []);

  const goToBack = useCallback((e?: React.MouseEvent) => {
    e?.preventDefault();
    socket.emit('BE-leave-room', { roomId, leaver: currentUser });
    sessionStorage.removeItem('user');
    peersRef.current.forEach(({ peer }) => { try { peer.destroy(); } catch (e) {} });
    userStream.current?.getTracks().forEach((t) => t.stop());
    navigate('/');
  }, [roomId, currentUser, navigate]);

  const toggleCameraAudio = useCallback((e: React.MouseEvent<HTMLElement>) => {
    // Use closest() to reliably find data-switch even when touch hits a child element (SVG/path)
    const el = (e.target as HTMLElement).closest('[data-switch]');
    const target = el?.getAttribute('data-switch') as 'video' | 'audio' | null;
    if (!target) return;

    setUserVideoAudio((prev) => {
      const local = prev['localUser'] ?? { video: true, audio: true };
      let { video, audio } = local;

      if (target === 'video') {
        video = !video;
        const track = userStream.current?.getVideoTracks()[0];
        if (track) track.enabled = video;
      } else {
        audio = !audio;
        const track = userStream.current?.getAudioTracks()[0];
        if (track) track.enabled = audio;
      }

      return { ...prev, localUser: { video, audio } };
    });

    socket.emit('BE-toggle-camera-audio', { roomId, switchTarget: target });
  }, [roomId]);

  /**
   * Screen Sharing — uses RTCRtpSender.replaceTrack() directly on the peer connection.
   * Bypasses simple-peer's replaceTrack() which mutates the stream and causes issues.
   */
  const clickScreenSharing = useCallback(async () => {
    if (screenShare) {
      stopScreenSharing();
      return;
    }

    if (!navigator.mediaDevices || !(navigator.mediaDevices as any).getDisplayMedia) {
      alert('Screen sharing is not supported on this browser or mobile device. Please try using a desktop browser (Chrome/Safari/Firefox).');
      return;
    }

    try {
      const screenStream = await (navigator.mediaDevices as any).getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });
      const screenTrack: MediaStreamTrack = screenStream.getVideoTracks()[0];
      screenTrackRef.current = screenTrack;

      // Replace video in all active peer connections
      peersRef.current.forEach(({ peer }) => {
        if (!peer || peer.destroyed) return;
        replaceVideoTrack(peer, screenTrack);
      });

      // Show screen in local preview
      if (userVideoRef.current) userVideoRef.current.srcObject = screenStream;
      setScreenShare(true);

      // Browser's built-in "Stop sharing" button triggers the ended event
      screenTrack.addEventListener('ended', () => stopScreenSharing());
    } catch (e) {
      console.warn('Screen share cancelled or failed:', e);
    }
  }, [screenShare, stopScreenSharing]);

  const expandScreen = useCallback((e: React.MouseEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    if (video.requestFullscreen) video.requestFullscreen();
    else if ((video as any).webkitRequestFullscreen) (video as any).webkitRequestFullscreen();
  }, []);

  const clickBackground = () => {
    if (showVideoDevices) setShowVideoDevices(false);
  };

  const clickCameraDevice = useCallback((event: React.MouseEvent) => {
    const deviceId = (event.target as HTMLElement).dataset.value;
    if (!deviceId) return;
    const enabledAudio = userStream.current?.getAudioTracks()[0]?.enabled ?? true;

    navigator.mediaDevices.getUserMedia({ video: { deviceId }, audio: enabledAudio }).then((newStream) => {
      const newVideoTrack = newStream.getVideoTracks()[0];
      const oldVideoTrack = userStream.current?.getVideoTracks()[0];

      // Update the userStream ref
      if (oldVideoTrack && userStream.current) {
        userStream.current.removeTrack(oldVideoTrack);
        oldVideoTrack.stop();
      }
      if (userStream.current) userStream.current.addTrack(newVideoTrack);

      // Replace in all peer connections
      peersRef.current.forEach(({ peer }) => {
        if (!peer || peer.destroyed) return;
        replaceVideoTrack(peer, newVideoTrack);
      });

      // Update local preview
      if (userVideoRef.current && userStream.current) {
        userVideoRef.current.srcObject = userStream.current;
      }
    }).catch((e) => console.error('Camera switch error:', e));
  }, []);

  const copyRoomId = () => {
    if (roomId) {
      navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // ── Render ────────────────────────────────────────────────
  const totalParticipants = peers.length + 1;
  const peerSizeClass = `width-peer${peers.length > 8 ? '' : peers.length}`;

  // Local user AV state (default: camera on, mic on)
  const localCameraOn = userVideoAudio['localUser']?.video !== false;
  const localMicOn = userVideoAudio['localUser']?.audio !== false;

  return (
    <div className="room-page" onClick={clickBackground}>
      {mediaError && (
        <div className="media-error-overlay">
          <div className="media-error-card">
            <span className="error-icon">⚠️</span>
            <h3>Access Blocked</h3>
            <p>{mediaError}</p>
            <p className="error-tip">Tip: Mobile browsers restrict camera/mic access to secure origins. Try deploying or running with local HTTPS tunnels (like ngrok).</p>
            <button className="error-btn" onClick={() => goToBack()}>Go Back</button>
          </div>
        </div>
      )}
      {/* ── Header ── */}
      <div className="room-header">
        <div className="header-left">
          <div className="meet-logo-sm"><span>MeetUp</span></div>
        </div>
        <div className="header-center">
          <div className="room-id-badge">
            <span>{roomId}</span>
            <button className="copy-id-btn" onClick={copyRoomId} title="Copy meeting ID">
              <Icon icon={copied ? FiCheck : FiCopy} size={13} color={copied ? '#34a853' : undefined} />
            </button>
          </div>
        </div>
        <div className="header-right">
          <div className="participant-count">
            <Icon icon={FiUsers} size={14} />
            <span>{totalParticipants}</span>
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="room-body">
        <div className="video-area">
          <div className="video-grid">

            {/* ── Local User Tile ── */}
            <div className={`video-tile ${peerSizeClass}`}>
              {/* Video element — always mounted, track.enabled controls the feed */}
              <video
                ref={userVideoRef}
                muted
                autoPlay
                playsInline
                onClick={expandScreen}
                className={`tile-video${!localCameraOn ? ' tile-video--hidden' : ''}${screenShare ? ' tile-video--no-mirror' : ''}`}
              />

              {/* Camera OFF overlay */}
              {!localCameraOn && (
                <div className="tile-cam-off">
                  <div className="tile-avatar-ring">
                    <span>{currentUser[0]?.toUpperCase()}</span>
                  </div>
                  <div className="cam-off-label">
                    <Icon icon={FiVideoOff} size={14} />
                    <span>Camera off</span>
                  </div>
                </div>
              )}

              {/* Screen sharing badge on local tile */}
              {screenShare && (
                <div className="presenting-badge">
                  <Icon icon={FiMonitor} size={13} />
                  <span>You are presenting</span>
                </div>
              )}

              {/* Tile footer — always visible */}
              <div className="tile-footer">
                <div className="tile-mic-status">
                  <span className={`mic-dot ${!localMicOn ? 'mic-dot--muted' : ''}`}>
                    <Icon icon={localMicOn ? FiMic : FiMicOff} size={13} />
                  </span>
                </div>
                <div className="tile-name">{currentUser} <span className="you-badge">You</span></div>
                <div className="tile-cam-indicator">
                  {!localCameraOn && <Icon icon={FiVideoOff} size={12} color="#ea4335" />}
                </div>
              </div>
            </div>

            {/* ── Remote Peer Tiles ── */}
            {peers.map((peer: any, idx: number) => {
              // Use !== false so unknown state defaults to "on" (never hides video accidentally)
              const peerCameraOn = userVideoAudio[peer.userName]?.video !== false;
              const peerMicOn = userVideoAudio[peer.userName]?.audio !== false;

              return (
                <div key={idx} className={`video-tile ${peerSizeClass}`}>
                  <VideoCard peer={peer} number={peers.length} />

                  {/* Camera OFF overlay for remote peer */}
                  {!peerCameraOn && (
                    <div className="tile-cam-off">
                      <div className="tile-avatar-ring">
                        <span>{peer.userName?.[0]?.toUpperCase() ?? '?'}</span>
                      </div>
                      <div className="cam-off-label">
                        <Icon icon={FiVideoOff} size={14} />
                        <span>Camera off</span>
                      </div>
                    </div>
                  )}

                  {/* Tile footer — always visible */}
                  <div className="tile-footer">
                    <div className="tile-mic-status">
                      <span className={`mic-dot ${!peerMicOn ? 'mic-dot--muted' : ''}`}>
                        <Icon icon={peerMicOn ? FiMic : FiMicOff} size={13} />
                      </span>
                    </div>
                    <div className="tile-name">{peer.userName || 'Participant'}</div>
                    <div className="tile-cam-indicator">
                      {!peerCameraOn && <Icon icon={FiVideoOff} size={12} color="#ea4335" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Bottom Bar ── */}
          <BottomBar
            clickScreenSharing={clickScreenSharing}
            clickChat={clickChat}
            clickCameraDevice={clickCameraDevice}
            goToBack={goToBack}
            toggleCameraAudio={toggleCameraAudio}
            userVideoAudio={userVideoAudio['localUser']}
            screenShare={screenShare}
            videoDevices={videoDevices}
            showVideoDevices={showVideoDevices}
            setShowVideoDevices={setShowVideoDevices}
            unreadCount={!displayChat ? unreadCount : 0}
          />
        </div>

        {/* ── Chat Panel ── */}
        <Chat
          display={displayChat}
          roomId={roomId}
          currentUser={currentUser}
          onNewMessage={!displayChat ? onNewMessage : undefined}
          onClose={clickChat}
        />
      </div>
    </div>
  );
};

export default Room;
