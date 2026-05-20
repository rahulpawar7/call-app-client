import React, { useCallback } from 'react';
import {
  FiVideo,
  FiVideoOff,
  FiMic,
  FiMicOff,
  FiMessageSquare,
  FiMonitor,
  FiPhoneOff,
  FiChevronUp,
} from 'react-icons/fi';
import Icon from '../../utils/Icon';
import './Bottom.scss';

interface BottomBarProps {
  clickChat: (e: React.MouseEvent) => void;
  clickCameraDevice: (e: React.MouseEvent) => void;
  goToBack: (e?: React.MouseEvent) => void;
  toggleCameraAudio: (e: React.MouseEvent<HTMLElement>) => void;
  userVideoAudio: { video: boolean; audio: boolean } | undefined;
  clickScreenSharing: () => void | Promise<void>;
  screenShare: boolean;
  videoDevices: MediaDeviceInfo[];
  showVideoDevices: boolean;
  setShowVideoDevices: React.Dispatch<React.SetStateAction<boolean>>;
  unreadCount?: number;
}

const BottomBar: React.FC<BottomBarProps> = ({
  clickChat,
  clickCameraDevice,
  goToBack,
  toggleCameraAudio,
  userVideoAudio,
  clickScreenSharing,
  screenShare,
  videoDevices,
  showVideoDevices,
  setShowVideoDevices,
  unreadCount = 0,
}) => {
  const isCameraOn = userVideoAudio?.video !== false;
  const isMicOn = userVideoAudio?.audio !== false;

  const handleToggleDevices = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowVideoDevices((s) => !s);
    },
    [setShowVideoDevices],
  );

  return (
    <div className="bottom-bar">
      <div className="bottom-bar-inner">
        {/* ── Left Group: Mic & Camera ── */}
        <div className="bar-group">
          {/* Mic */}
          <div className="bar-btn-wrapper">
            <button
              className={`bar-btn ${!isMicOn ? 'bar-btn--danger' : ''}`}
              data-switch="audio"
              onClick={toggleCameraAudio as any}
              title={isMicOn ? 'Mute microphone' : 'Unmute microphone'}
            >
              <Icon icon={isMicOn ? FiMic : FiMicOff} size={20} />
            </button>
            <span className="bar-label">{isMicOn ? 'Mute' : 'Unmuted'}</span>
          </div>

          {/* Camera + device picker */}
          <div className="bar-btn-wrapper">
            <div className="camera-combo">
              <button
                className={`bar-btn ${!isCameraOn ? 'bar-btn--danger' : ''}`}
                data-switch="video"
                onClick={toggleCameraAudio as any}
                title={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
              >
                <Icon icon={isCameraOn ? FiVideo : FiVideoOff} size={20} />
              </button>
              {videoDevices.length > 1 && (
                <button
                  className="device-chevron"
                  onClick={handleToggleDevices}
                  title="Switch camera"
                >
                  <Icon
                    icon={FiChevronUp}
                    size={12}
                    style={{
                      transform: showVideoDevices ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: '0.2s',
                      display: 'block',
                    }}
                  />
                </button>
              )}
            </div>
            <span className="bar-label">{isCameraOn ? 'Camera' : 'Start cam'}</span>

            {/* Camera device picker popup */}
            {showVideoDevices && (
              <div className="device-popup" onClick={(e) => e.stopPropagation()}>
                <div className="device-popup-header">Select Camera</div>
                {videoDevices.map((device) => (
                  <div
                    key={device.deviceId}
                    className="device-option"
                    data-value={device.deviceId}
                    onClick={clickCameraDevice}
                  >
                    <Icon icon={FiVideo} size={13} />
                    {device.label || `Camera ${device.deviceId.slice(0, 6)}`}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Center Group: Chat & Screen ── */}
        <div className="bar-group bar-group--center">
          <div className="bar-btn-wrapper">
            <button
              className={`bar-btn ${screenShare ? 'bar-btn--active' : ''}`}
              onClick={clickScreenSharing}
              title={screenShare ? 'Stop sharing' : 'Share screen'}
            >
              <Icon icon={FiMonitor} size={20} />
              {screenShare && <span className="sharing-dot" />}
            </button>
            <span className="bar-label">{screenShare ? 'Stop share' : 'Share'}</span>
          </div>

          <div className="bar-btn-wrapper">
            <button className="bar-btn" onClick={clickChat} title="Open chat">
              <Icon icon={FiMessageSquare} size={20} />
              {unreadCount > 0 && (
                <span className="unread-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </button>
            <span className="bar-label">Chat</span>
          </div>
        </div>

        {/* ── Right Group: Leave ── */}
        <div className="bar-group bar-group--right">
          <div className="bar-btn-wrapper">
            <button
              className="bar-btn bar-btn--leave"
              onClick={goToBack as any}
              title="Leave meeting"
            >
              <Icon icon={FiPhoneOff} size={20} />
            </button>
            <span className="bar-label">Leave</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BottomBar;
