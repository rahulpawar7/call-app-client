import React, { SetStateAction, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Peer from "simple-peer";
import BottomBar from "../../components/BottomBar/BottomBar";
import Chat from "../../components/Chat/Chat";
import VideoCard from "../../components/Video/VideoCard";
import socket from "../../constants/socket";
import "./Room.scss";

const Room = () => {
  const currentUser = sessionStorage.getItem("user");
  const [peers, setPeers] = useState<any[]>([]);
  const [userVideoAudio, setUserVideoAudio] = useState<any>();
  const [videoDevices, setVideoDevices] = useState<React.SetStateAction<any[]>>(
    []
  );
  const [displayChat, setDisplayChat] = useState(false);
  const [screenShare, setScreenShare] = useState(false);
  const [showVideoDevices, setShowVideoDevices] = useState(false);
  const peersRef: React.MutableRefObject<any> = useRef([]);
  const userVideoRef: React.MutableRefObject<any> = useRef();
  const screenTrackRef: React.MutableRefObject<any> = useRef();
  const userStream: React.MutableRefObject<any> = useRef();
  let { roomId } = useParams();

  // const roomId = match && match?.params && match?.params?.roomId;
  const [mediaStream, setMediaStream] =
    useState<SetStateAction<SetStateAction<any>>>(null);

  // useEffect(() => {
  //   // Get Video Devices
  //   navigator?.mediaDevices?.enumerateDevices()?.then((devices) => {
  //     const filtered = devices?.filter((device) => device.kind === "videoinput");
  //     setVideoDevices(filtered);
  //   });

  //   // Set Back Button Event
  //   window.addEventListener("popstate", goToBack);

  //   // Connect Camera & Mic
  //   // navigator.mediaDevices
  //   //   .getUserMedia({ video: true, audio: true })
  //   //   .then((stream) => {
  //   //     userVideoRef.current.srcObject = stream;
  //   //     userStream.current = stream;

  //   //     socket.emit("BE-join-room", { roomId, userName: currentUser });
  //   //     socket.on("FE-user-join", (users) => {
  //   //       // all users
  //   //       const peers = [];
  //   //       users.forEach(({ userId, info }) => {
  //   //         let { userName, video, audio } = info;

  //   //         if (userName !== currentUser) {
  //   //           const peer = createPeer(userId, socket.id, stream);

  //   //           peer.userName = userName;
  //   //           peer.peerID = userId;

  //   //           peersRef.current.push({
  //   //             peerID: userId,
  //   //             peer,
  //   //             userName,
  //   //           });
  //   //           peers.push(peer);

  //   //           setUserVideoAudio((preList) => {
  //   //             return {
  //   //               ...preList,
  //   //               [peer.userName]: { video, audio },
  //   //             };
  //   //           });
  //   //         }
  //   //       });

  //   //       setPeers(peers);
  //   //     });

  //   //     socket.on("FE-receive-call", ({ signal, from, info }) => {
  //   //       let { userName, video, audio } = info;
  //   //       const peerIdx = findPeer(from);

  //   //       if (!peerIdx) {
  //   //         const peer = addPeer(signal, from, stream);

  //   //         peer.userName = userName;

  //   //         peersRef.current.push({
  //   //           peerID: from,
  //   //           peer,
  //   //           userName: userName,
  //   //         });
  //   //         setPeers((users) => {
  //   //           return [...users, peer];
  //   //         });
  //   //         setUserVideoAudio((preList) => {
  //   //           return {
  //   //             ...preList,
  //   //             [peer.userName]: { video, audio },
  //   //           };
  //   //         });
  //   //       }
  //   //     });

  //   //     socket.on("FE-call-accepted", ({ signal, answerId }) => {
  //   //       const peerIdx = findPeer(answerId);
  //   //       peerIdx.peer.signal(signal);
  //   //     });

  //   //     socket.on("FE-user-leave", ({ userId, userName }) => {
  //   //       const peerIdx = findPeer(userId);
  //   //       peerIdx.peer.destroy();
  //   //       setPeers((users) => {
  //   //         users = users.filter((user) => user.peerID !== peerIdx.peer.peerID);
  //   //         return [...users];
  //   //       });
  //   //       peersRef.current = peersRef.current.filter(
  //   //         ({ peerID }) => peerID !== userId
  //   //       );
  //   //     });
  //   //   });

  //   const getMediaStream = async () => {
  //     try {
  //       // Request permission to access video and audio devices
  //       const stream: any = await navigator?.mediaDevices?.getUserMedia({
  //         video: true,
  //         audio: true,
  //       });
  //       setMediaStream(stream);
  //       console.log("Media stream obtained:", stream);
  //       userVideoRef.current.srcObject = stream;
  //       userStream.current = stream;

  //       socket.emit("BE-join-room", { roomId, userName: currentUser });
  //       console.log("users",userStream.current);
  //       socket.on("FE-user-join", (users: { userId: any; info: any }[]) => {
  //         // all users
  //         console.log("users111",users);
  //         const peers: ((prevState: never[]) => never[]) | any[] = [];

  //         users.forEach(({ userId, info }) => {
  //           let { userName, video, audio } = info;

  //           if (userName !== currentUser) {
  //             const peer: any = createPeer(userId, socket.id, stream);

  //             peer.userName = userName;
  //             peer.peerID = userId;

  //             peersRef.current.push({
  //               peerID: userId,
  //               peer,
  //               userName,
  //             });
  //             peers.push(peer);

  //             setUserVideoAudio((preList: any) => {
  //               return {
  //                 ...preList,
  //                 [peer.userName]: { video, audio },
  //               };
  //             });
  //           }
  //         });

  //         setPeers(peers);
  //       });

  //       socket.on("FE-receive-call", ({ signal, from, info }) => {
  //         let { userName, video, audio } = info;
  //         const peerIdx = findPeer(from);

  //         if (!peerIdx) {
  //           const peer: any = addPeer(signal, from, stream);

  //           peer.userName = userName;

  //           peersRef.current.push({
  //             peerID: from,
  //             peer,
  //             userName: userName,
  //           });
  //           setPeers((users: any) => {
  //             return [...users, peer];
  //           });
  //           setUserVideoAudio((preList: any) => {
  //             return {
  //               ...preList,
  //               [peer.userName]: { video, audio },
  //             };
  //           });
  //         }
  //       });

  //       socket.on("FE-call-accepted", ({ signal, answerId }) => {
  //         const peerIdx = findPeer(answerId);
  //         peerIdx.peer.signal(signal);
  //       });

  //       socket.on("FE-user-leave", ({ userId, userName }) => {
  //         const peerIdx = findPeer(userId);
  //         peerIdx.peer.destroy();
  //         setPeers((users: any[]) => {
  //           users = users.filter(
  //             (user: { peerID: any }) => user.peerID !== peerIdx.peer.peerID
  //           );
  //           return [...users];
  //         });
  //         peersRef.current = peersRef?.current?.filter(
  //           ({ peerID }: any) => peerID !== userId
  //         );
  //       });
  //       // You can now use the 'stream' object, for example, display it in a video element
  //     } catch (error) {
  //       console.error("Error accessing media devices:", error);
  //     }
  //   };

  //   getMediaStream();

  //   socket.on("FE-toggle-camera", ({ userId, switchTarget }) => {
  //     const peerIdx = findPeer(userId);

  //     setUserVideoAudio((preList: any) => {
  //       let video = preList && preList[peerIdx.userName]?.video;
  //       let audio = preList && preList[peerIdx.userName]?.audio;

  //       if (switchTarget === "video") video = !video;
  //       else audio = !audio;

  //       return {
  //         ...preList,
  //         [peerIdx.userName]: { video, audio },
  //       };
  //     });
  //   });

  //   return () => {
  //     socket.disconnect();
  //     if (mediaStream) {
  //       mediaStream
  //         ?.getTracks()
  //         ?.forEach((track: { stop: () => any }) => track.stop());
  //     }
  //   };
  //   // eslint-disable-next-line
  // }, []);

  useEffect(() => {
    let isStreamReady = false;

    // Get Video Devices
    navigator?.mediaDevices?.enumerateDevices()?.then((devices) => {
      const filtered = devices?.filter(
        (device) => device.kind === "videoinput"
      );
      setVideoDevices(filtered);
    });

    const getMediaStream = async () => {
      try {
        // Request permission to access video and audio devices
        const stream: MediaStream = await navigator?.mediaDevices?.getUserMedia(
          {
            video: true,
            audio: true,
          }
        );

        setMediaStream(stream);
        userVideoRef.current.srcObject = stream;
        userStream.current = stream;

        socket.emit("BE-join-room", { roomId, userName: currentUser });

        socket.on("FE-user-join", (users: { userId: any; info: any }[]) => {
          const peers: any[] = [];

          users.forEach(({ userId, info }) => {
            const { userName, video, audio } = info;

            if (userName !== currentUser) {
              const peerIdx = findPeer(userId);

              if (!peerIdx) {
                const peer: any = createPeer(userId, socket.id, stream);
                peer.userName = userName;
                peer.peerID = userId;

                peersRef.current.push({
                  peerID: userId,
                  peer,
                  userName,
                });
                peers.push(peer);

                setUserVideoAudio((preList: any) => ({
                  ...preList,
                  [peer.userName]: { video, audio },
                }));
              } else {
                peers.push(peerIdx.peer);
              }
            }
          });

          setPeers(peers);
        });

        socket.on("FE-receive-call", ({ signal, from, info }) => {
          const { userName, video, audio } = info;
          const peerIdx = findPeer(from);

          if (!peerIdx) {
            const peer: any = addPeer(signal, from, stream);
            peer.userName = userName;

            peersRef.current.push({
              peerID: from,
              peer,
              userName,
            });
            setPeers((users: any) => [...users, peer]);
            setUserVideoAudio((preList: any) => ({
              ...preList,
              [peer.userName]: { video, audio },
            }));
          }
        });

        socket.on("FE-call-accepted", ({ signal, answerId }) => {
          const peerIdx = findPeer(answerId);
          if (peerIdx && peerIdx.peer) {
            try {
              peerIdx.peer.signal(signal);
            } catch (err) {
              console.error("Error signaling in FE-call-accepted:", err);
            }
          }
        });

        socket.on("FE-user-leave", ({ userId, userName }) => {
          const peerIdx = findPeer(userId);
          if (peerIdx && peerIdx.peer) {
            try {
              peerIdx.peer.destroy();
            } catch (err) {
              console.error("Error destroying peer on leave:", err);
            }
          }
          setPeers((users: any[]) =>
            users.filter((user) => user.peerID !== (peerIdx?.peer?.peerID || userId))
          );
          peersRef.current = peersRef.current.filter(
            ({ peerID }: any) => peerID !== userId
          );
        });

        socket.on("FE-toggle-camera", ({ userId, switchTarget }) => {
          const peerIdx = findPeer(userId);
          if (!peerIdx) return;

          setUserVideoAudio((preList: any) => {
            let video = preList && preList[peerIdx.userName]?.video;
            let audio = preList && preList[peerIdx.userName]?.audio;

            if (switchTarget === "video") video = !video;
            else audio = !audio;

            return {
              ...preList,
              [peerIdx.userName]: { video, audio },
            };
          });
        });

        // Mark that the stream is ready
        isStreamReady = true;
      } catch (error) {
        console.error("Error accessing media devices:", error);
      }
    };

    getMediaStream();

    return () => {
      if (isStreamReady) {
        console.log(
          "Cleaning up: disconnecting socket and stopping media tracks."
        );
        socket.disconnect();
        if (mediaStream) {
          mediaStream
            .getTracks()
            .forEach((track: { stop: () => any }) => track.stop());
        }
      } else {
        console.log("Cleanup skipped as media stream was not ready yet.");
      }
    };
    // eslint-disable-next-line
  }, []);

  // Separate effect to handle media stream cleanup
  useEffect(() => {
    return () => {
      if (mediaStream) {
        mediaStream
          .getTracks()
          .forEach((track: { stop: () => any }) => track.stop());
      }
    };
  }, [mediaStream]);

  function createPeer(userId: any, caller: any, stream: MediaStream) {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream,
    });

    peer.on("signal", (signal: any) => {
      socket.emit("BE-call-user", {
        userToCall: userId,
        from: caller,
        signal,
      });
    });

    peer.on("error", (err: any) => {
      console.error("Peer error in createPeer:", err);
    });

    peer.on("disconnect", () => {
      peer.destroy();
    });

    return peer;
  }

  function addPeer(incomingSignal: any, callerId: any, stream: MediaStream) {
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream,
    });

    peer.on("signal", (signal: any) => {
      socket.emit("BE-accept-call", { signal, to: callerId });
    });

    peer.on("error", (err: any) => {
      console.error("Peer error in addPeer:", err);
    });

    peer.on("disconnect", () => {
      peer.destroy();
    });

    try {
      peer.signal(incomingSignal);
    } catch (err) {
      console.error("Error signaling incoming connection:", err);
    }

    return peer;
  }

  function findPeer(id: any) {
    return peersRef.current.find((p: { peerID: any }) => p.peerID === id);
  }

  function createUserVideo(
    peer: any,
    index: React.Key | null | undefined,
    arr: string | any[]
  ) {
    return (
      <div
        className={`video-box width-peer${
          peers?.length > 8 ? "" : peers?.length
        }`}
        onClick={expandScreen}
        key={index}
      >
        {userVideoAudio ? (
          <>
            {userVideoAudio[peer?.userName]?.audio ? (
              <div className="fas fa-microphone fa-icon mic-icon"></div>
            ) : (
              <div className="fas fa-microphone-slash fa-icon mic-icon"></div>
            )}
          </>
        ) : (
          userVideoAudio &&
          userVideoAudio[peer?.userName]?.audio && (
            <div className="fas fa-microphone fa-icon mic-icon"></div>
          )
        )}
        {writeUserName(peer?.userName)}
        <i className="fas fa-expand fa-icon zoom-icon" />
        <VideoCard key={index} peer={peer} number={arr?.length} />
      </div>
    );
  }

  function writeUserName(userName: any) {
    if (userVideoAudio !== undefined) {
      if (userVideoAudio && userVideoAudio?.hasOwnProperty(userName)) {
        if (!userVideoAudio[userName]?.video) {
          return (
            <div key={userName} className="user-name">
              {userName}
            </div>
          );
        }
      }
    }
  }

  // Open Chat
  const clickChat = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setDisplayChat(!displayChat);
  };

  // BackButton
  const goToBack = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    socket.emit("BE-leave-room", { roomId, leaver: currentUser });
    sessionStorage.removeItem("user");
    window.location.href = "/";
  };

  const toggleCameraAudio = (e: {
    target: { getAttribute: (arg0: string) => any };
  }) => {
    const target = e.target.getAttribute("data-switch");

    setUserVideoAudio((preList: any) => {
      let videoSwitch = preList && preList["localUser"]?.video;
      let audioSwitch = preList && preList["localUser"]?.audio;

      videoSwitch = videoSwitch === undefined ? true : videoSwitch;
      audioSwitch = audioSwitch === undefined ? true : audioSwitch;

      if (target === "video") {
        const userVideoTrack =
          userVideoRef?.current?.srcObject?.getVideoTracks()[0];
        videoSwitch = !videoSwitch;
        userVideoTrack.enabled = videoSwitch;
      } else {
        const userAudioTrack =
          userVideoRef?.current?.srcObject?.getAudioTracks()[0];
        audioSwitch = !audioSwitch;

        if (userAudioTrack) {
          userAudioTrack.enabled = audioSwitch;
        } else {
          userStream.current.getAudioTracks()[0].enabled = audioSwitch;
        }
      }

      return {
        ...preList,
        localUser: { video: videoSwitch, audio: audioSwitch },
      };
    });

    socket.emit("BE-toggle-camera-audio", { roomId, switchTarget: target });
  };

  const clickScreenSharing = () => {
    if (!screenShare) {
      navigator?.mediaDevices
        // ?.getDisplayMedia({ cursor: true })
        ?.getDisplayMedia()
        ?.then((stream) => {
          const screenTrack = stream?.getTracks()[0];

          peersRef?.current?.forEach(({ peer }: any) => {
            if (peer && !peer.destroyed) {
              try {
                // replaceTrack (oldTrack, newTrack, oldStream);
                peer.replaceTrack(
                  peer.streams[0]
                    ?.getTracks()
                    ?.find((track: { kind: string }) => track?.kind === "video"),
                  screenTrack,
                  userStream?.current
                );
              } catch (err) {
                console.error("Error replacing track for screen sharing:", err);
              }
            }
          });

          // Listen click end
          screenTrack.onended = () => {
            peersRef?.current?.forEach(({ peer }: any) => {
              if (peer && !peer.destroyed) {
                try {
                  peer.replaceTrack(
                    screenTrack,
                    peer.streams[0]
                      ?.getTracks()
                      ?.find((track: { kind: string }) => track.kind === "video"),
                    userStream.current
                  );
                } catch (err) {
                  console.error("Error resetting track after screen sharing:", err);
                }
              }
            });
            userVideoRef.current.srcObject = userStream.current;
            setScreenShare(false);
          };

          userVideoRef.current.srcObject = stream;
          screenTrackRef.current = screenTrack;
          setScreenShare(true);
        });
    } else {
      screenTrackRef?.current?.onended();
    }
  };

  const expandScreen = (e: { target: any }) => {
    const elem = e.target;

    if (elem.requestFullscreen) {
      elem.requestFullscreen();
    } else if (elem.mozRequestFullScreen) {
      /* Firefox */
      elem.mozRequestFullScreen();
    } else if (elem.webkitRequestFullscreen) {
      /* Chrome, Safari & Opera */
      elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
      /* IE/Edge */
      elem.msRequestFullscreen();
    }
  };

  const clickBackground = () => {
    if (!showVideoDevices) return;

    setShowVideoDevices(false);
  };

  const clickCameraDevice = (event: {
    target: { dataset: { value: any } };
  }) => {
    if (
      event &&
      event.target &&
      event.target.dataset &&
      event.target.dataset.value
    ) {
      const deviceId = event.target.dataset.value;
      const enabledAudio =
        userVideoRef.current.srcObject.getAudioTracks()[0].enabled;

      navigator.mediaDevices
        .getUserMedia({ video: { deviceId }, audio: enabledAudio })
        .then((stream) => {
          const newStreamTrack = stream
            .getTracks()
            .find((track) => track.kind === "video");
          const oldStreamTrack = userStream.current
            .getTracks()
            .find((track: { kind: string }) => track.kind === "video");

          userStream.current.removeTrack(oldStreamTrack);
          userStream.current.addTrack(newStreamTrack);

          peersRef.current.forEach(({ peer }: any) => {
            if (peer && !peer.destroyed) {
              try {
                // replaceTrack (oldTrack, newTrack, oldStream);
                peer.replaceTrack(
                  oldStreamTrack,
                  newStreamTrack,
                  userStream.current
                );
              } catch (err) {
                console.error("Error replacing track for camera change:", err);
              }
            }
          });
        });
    }
  };

  return (
    <div onClick={clickBackground} className="room-container">
      <div className="video-bar-container">
        <div className="video-container">
          {/* Current User Video */}
          <div
            className={`video-box width-peer${
              peers?.length > 8 ? "" : peers?.length
            }`}
          >
            {/* <div className="fas fa-microphone fa-icon mic-icon" /> */}
            {userVideoAudio ? (
              <>
                {userVideoAudio["localUser"]?.audio ? (
                  <div className="fas fa-microphone fa-icon mic-icon"></div>
                ) : userVideoAudio &&
                  userVideoAudio["localUser"]?.audio !== undefined ? (
                  <div className="fas fa-microphone-slash fa-icon mic-icon"></div>
                ) : (
                  <div className="fas fa-microphone fa-icon mic-icon"></div>
                )}
              </>
            ) : (
              userVideoAudio &&
              userVideoAudio["localUser"]?.audio !== undefined && (
                <div className="fas fa-microphone fa-icon mic-icon"></div>
              )
            )}
            {userVideoAudio !== undefined && (
              <>
                {userVideoAudio && userVideoAudio["localUser"]?.video
                  ? null
                  : userVideoAudio["localUser"]?.video !== undefined && (
                      <div className="user-name">{currentUser}</div>
                    )}
              </>
            )}
            <i className="fas fa-expand fa-icon zoom-icon" />
            <video
              onClick={expandScreen}
              ref={userVideoRef}
              muted
              autoPlay
              playsInline
            />
          </div>
          {/* Joined User Vidoe */}
          {peers &&
            peers?.map(
              (
                peer: any,
                index: React.Key | null | undefined,
                arr: string | any[]
              ) => createUserVideo(peer, index, arr)
            )}
        </div>
        <BottomBar
          clickScreenSharing={clickScreenSharing}
          clickChat={clickChat}
          clickCameraDevice={clickCameraDevice}
          goToBack={goToBack}
          toggleCameraAudio={toggleCameraAudio}
          userVideoAudio={userVideoAudio && userVideoAudio["localUser"]}
          screenShare={screenShare}
          videoDevices={videoDevices}
          showVideoDevices={showVideoDevices}
          setShowVideoDevices={setShowVideoDevices}
        />
      </div>
      <Chat display={displayChat} roomId={roomId} />
    </div>
  );
};

export default Room;
