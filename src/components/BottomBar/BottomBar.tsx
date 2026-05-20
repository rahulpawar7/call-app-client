import React, { useCallback } from "react";
import "./Bottom.scss";

const BottomBar = ({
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
}: any) => {
  const handleToggle = useCallback(
    (e: any) => {
      setShowVideoDevices((state: any) => !state);
    },
    [setShowVideoDevices]
  );

  return (
    <div className="bar">
      <div className="left">
        <div
          onClick={toggleCameraAudio}
          data-switch="video"
          className="camera-button"
        >
          <div>
            {userVideoAudio ? (
              <>
                {userVideoAudio?.video ? (
                  <div className="fas fa-video fa-icon"></div>
                ) : (
                  <div className="fas fa-video-slash fa-icon"></div>
                )}
              </>
            ) : (
              <div className="fas fa-video fa-icon"></div>
            )}
          </div>
          Camera
        </div>
        {showVideoDevices && (
          <div className="switch-list">
            {videoDevices?.length > 0 &&
              videoDevices?.map(
                (device: {
                  deviceId: React.Key | null | undefined;
                  label:
                    | string
                    | number
                    | boolean
                    | React.ReactElement<
                        any,
                        string | React.JSXElementConstructor<any>
                      >
                    | Iterable<React.ReactNode>
                    | React.ReactPortal
                    | null
                    | undefined;
                }) => {
                  return (
                    <div
                      key={device.deviceId}
                      onClick={clickCameraDevice}
                      data-value={device.deviceId}
                    >
                      {device.label}
                    </div>
                  );
                }
              )}
            <div>Switch Camera</div>
          </div>
        )}
        <div
          onClick={handleToggle}
          className="switch-menu"
          style={{ display: videoDevices?.length === 0 ? "none" : "block" }}
        >
          <i className="fas fa-angle-up"></i>
        </div>
        <div
          onClick={toggleCameraAudio}
          data-switch="audio"
          className="camera-button"
        >
          <div>
            {userVideoAudio ? (
              <>
                {userVideoAudio?.audio ? (
                  <div className="fas fa-microphone fa-icon"></div>
                ) : (
                  <div className="fas fa-microphone-slash fa-icon"></div>
                )}
              </>
            ) : (
              <div className="fas fa-microphone fa-icon"></div>
            )}
          </div>
          Audio
        </div>
      </div>
      <div className="center">
        <div className="chat-button" onClick={clickChat}>
          <div>
            <div className="fas fa-comments fa-icon"></div>
          </div>
          Chat
        </div>
        <div className="screen-button" onClick={clickScreenSharing}>
          <div>
            <div
              className={`fas fa-desktop ${
                screenShare ? "sharing" : ""
              } fa-icon`}
            ></div>
          </div>
          Share Screen
        </div>
      </div>
      <div>
        <div onClick={goToBack} className="stop-button">
          Stop
        </div>
      </div>
    </div>
  );
};

export default BottomBar;
