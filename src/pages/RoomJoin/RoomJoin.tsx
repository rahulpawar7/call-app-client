import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiVideo,
  FiVideoOff,
  FiMic,
  FiMicOff,
  FiCopy,
  FiCheck,
  FiRefreshCw,
  FiArrowRight,
  FiUsers,
} from 'react-icons/fi';
import Icon from '../../utils/Icon';
import socket from '../../constants/socket';
import './RoomJoin.scss';

const generateRoomId = () => {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  const segment = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${segment(3)}-${segment(4)}-${segment(3)}`;
};

const RoomJoin = () => {
  const [roomName, setRoomName] = useState('');
  const [userName, setUserName] = useState('');
  const [err, setErr] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [streamReady, setStreamReady] = useState(false);

  const navigate = useNavigate();
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startPreview = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErr(true);
        setErrMsg('Secure connection (HTTPS) is required for camera and microphone access on mobile.');
        setStreamReady(false);
        return;
      }
      
      let stream: MediaStream | null = null;
      let videoAllowed = true;
      let audioAllowed = true;

      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch (err) {
        console.warn('Failed to capture both video and audio for preview, trying video only:', err);
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          audioAllowed = false;
          setMicOn(false);
        } catch (errVideo) {
          console.warn('Failed to capture video for preview, trying audio only:', errVideo);
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
            videoAllowed = false;
            setCameraOn(false);
          } catch (errAudio) {
            console.warn('Failed to capture audio/video for preview, using empty stream:', errAudio);
            stream = new MediaStream();
            videoAllowed = false;
            audioAllowed = false;
            setCameraOn(false);
            setMicOn(false);
          }
        }
      }

      streamRef.current = stream;
      if (previewVideoRef.current && stream.getVideoTracks().length > 0) {
        previewVideoRef.current.srcObject = stream;
      }
      setStreamReady(true);
    } catch (e) {
      console.warn('Camera/mic not available for preview:', e);
      setStreamReady(false);
    }
  }, []);

  const stopPreview = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    startPreview();

    const handleErrorUserExist = ({ error }: { error: boolean }) => {
      if (!error) {
        stopPreview();
        sessionStorage.setItem('user', userName);
        sessionStorage.setItem('initialVideo', cameraOn.toString());
        sessionStorage.setItem('initialAudio', micOn.toString());
        navigate(`/room/${roomName}`);
      } else {
        setErr(true);
        setErrMsg('Username already exists in this room');
      }
    };

    socket.on('FE-error-user-exist', handleErrorUserExist);

    return () => {
      socket.off('FE-error-user-exist', handleErrorUserExist);
      stopPreview();
    };
  }, [navigate, userName, roomName, startPreview, stopPreview]);

  const toggleCamera = () => {
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track) { track.enabled = !cameraOn; setCameraOn(!cameraOn); }
    }
  };

  const toggleMic = () => {
    if (streamRef.current) {
      const track = streamRef.current.getAudioTracks()[0];
      if (track) { track.enabled = !micOn; setMicOn(!micOn); }
    }
  };

  const handleGenerateRoom = () => { setRoomName(generateRoomId()); setErr(false); };

  const handleCopy = () => {
    if (roomName) {
      navigator.clipboard.writeText(roomName);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const clickJoin = () => {
    const trimmedRoom = roomName.trim();
    const trimmedUser = userName.trim();
    if (!trimmedRoom || !trimmedUser) {
      setErr(true);
      setErrMsg(!trimmedRoom ? 'Please enter or generate a room ID' : 'Please enter your name');
      return;
    }
    setErr(false);
    socket.emit('BE-check-user', { roomId: trimmedRoom, userName: trimmedUser });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') clickJoin(); };

  return (
    <div className="join-page">
      <div className="bg-blob blob-1" />
      <div className="bg-blob blob-2" />
      <div className="bg-blob blob-3" />

      <div className="join-wrapper">
        {/* Left: Camera Preview */}
        <div className="preview-panel">
          <div className="preview-video-container">
            {streamReady ? (
              <video
                ref={previewVideoRef}
                autoPlay
                muted
                playsInline
                className={`preview-video ${!cameraOn ? 'camera-off' : ''}`}
              />
            ) : (
              <div className="no-camera">
                <Icon icon={FiVideoOff} size={48} />
                <p>Camera unavailable</p>
              </div>
            )}

            {streamReady && !cameraOn && (
              <div className="camera-off-overlay">
                <div className="avatar-circle">
                  {userName ? userName[0].toUpperCase() : '?'}
                </div>
                <p>Camera is off</p>
              </div>
            )}

            <div className="preview-controls">
              <button
                className={`preview-btn ${!micOn ? 'inactive' : ''}`}
                onClick={toggleMic}
                title={micOn ? 'Mute microphone' : 'Unmute microphone'}
              >
                <Icon icon={micOn ? FiMic : FiMicOff} size={18} />
              </button>
              <button
                className={`preview-btn ${!cameraOn ? 'inactive' : ''}`}
                onClick={toggleCamera}
                title={cameraOn ? 'Turn off camera' : 'Turn on camera'}
              >
                <Icon icon={cameraOn ? FiVideo : FiVideoOff} size={18} />
              </button>
            </div>
          </div>

          <div className="preview-caption">
            <Icon icon={FiUsers} size={14} />
            <span>Your preview — others will see this when you join</span>
          </div>
        </div>

        {/* Right: Join Form */}
        <div className="join-card">
          <div className="join-header">
            <div className="meet-logo">
              <div className="logo-icon">
                <Icon icon={FiVideo} size={20} />
              </div>
              <span>MeetUp</span>
            </div>
            <h1>Join a Meeting</h1>
            <p>Connect with anyone, anywhere</p>
          </div>

          <div className="form-group">
            <label htmlFor="userName">Your Name</label>
            <input
              id="userName"
              type="text"
              placeholder="Enter your display name"
              value={userName}
              onChange={(e) => { setUserName(e.target.value); setErr(false); }}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />
          </div>

          <div className="form-group">
            <label htmlFor="roomId">Meeting ID</label>
            <div className="room-input-wrapper">
              <input
                id="roomId"
                type="text"
                placeholder="e.g. abc-defg-hij"
                value={roomName}
                onChange={(e) => { setRoomName(e.target.value); setErr(false); }}
                onKeyDown={handleKeyDown}
                autoComplete="off"
              />
              <div className="room-actions">
                {roomName && (
                  <button className="icon-btn" onClick={handleCopy} title="Copy meeting ID">
                    <Icon icon={copied ? FiCheck : FiCopy} size={15} color={copied ? '#34a853' : undefined} />
                  </button>
                )}
                <button className="icon-btn" onClick={handleGenerateRoom} title="Generate a random meeting ID">
                  <Icon icon={FiRefreshCw} size={15} />
                </button>
              </div>
            </div>
            {roomName && <span className="room-hint">Share this ID with others to invite them</span>}
          </div>

          {err && <div className="error-banner"><span>{errMsg}</span></div>}

          <button className="join-btn" onClick={clickJoin}>
            <span>Join Now</span>
            <Icon icon={FiArrowRight} size={18} />
          </button>

          <p className="join-footer">By joining, you agree to our terms of service</p>
        </div>
      </div>
    </div>
  );
};

export default RoomJoin;
