import React, { useEffect, useRef, useState } from "react";
import Peer from "simple-peer";
import { Socket } from "socket.io-client";

interface UserInfo {
  userName: string;
  video: boolean;
  audio: boolean;
}

interface User {
  userId: string;
  info: UserInfo;
}

interface VideoCallComponentProps {
  roomId: string;
  currentUser: string;
  socket: any;
}

interface UserVideoAudio {
  [userName: string]: {
    video: boolean;
    audio: boolean;
  };
}

const VideoCallComponent: React.FC<VideoCallComponentProps> = ({ roomId, currentUser, socket }) => {
  const userVideoRef = useRef<HTMLVideoElement>(null);
  const userStream = useRef<MediaStream | null>(null);
  const peersRef = useRef<{ peerID: string; peer: Peer.Instance; userName: string }[]>([]);
  const [peers, setPeers] = useState<Peer.Instance[]>([]);
  const [userVideoAudio, setUserVideoAudio] = useState<UserVideoAudio>({});

  // Function to stop all media tracks to free the device
  const stopPreviousStream = (mediaStream: MediaStream | null) => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
    }
  };

  // Function to get media stream (camera and microphone)
  const getMediaStream = async (): Promise<MediaStream | void> => {
    try {
      const constraints: MediaStreamConstraints = {
        video: { width: { ideal: 1280 }, height: { ideal: 720 } }, // Adjust resolution if needed
        audio: true, // Set to true for microphone access
      };

      // Request access to camera and microphone
      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      // Set the video element to display the stream
      if (userVideoRef.current) {
        userVideoRef.current.srcObject = stream;
      }
      userStream.current = stream;

      console.log("Media stream obtained:", stream);

      // Emit user join room event to the server
      socket.emit("BE-join-room", { roomId, userName: currentUser });

      // Handle new user joining
      socket.on("FE-user-join", (users: User[]) => {
        const peers: Peer.Instance[] = [];
        users.forEach(({ userId, info }) => {
          let { userName, video, audio } = info;

          if (userName !== currentUser) {
            const peer: any = createPeer(userId, socket.id, stream);
            peer.userName = userName;
            peer.peerID = userId;

            peersRef.current.push({
              peerID: userId,
              peer,
              userName,
            });
            peers.push(peer);

            setUserVideoAudio((preList) => ({
              ...preList,
              [peer.userName]: { video, audio },
            }));
          }
        });

        setPeers(peers);
      });

      // Handle receiving a call from another user
      socket.on("FE-receive-call", ({ signal, from, info }: { signal: any; from: string; info: UserInfo }) => {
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

          setPeers((users) => [...users, peer]);
          setUserVideoAudio((preList) => ({
            ...preList,
            [peer.userName]: { video, audio },
          }));
        }
      });

      // Handle call acceptance
      socket.on("FE-call-accepted", ({ signal, answerId }: { signal: any; answerId: string }) => {
        const peerIdx = findPeer(answerId);
        if (peerIdx) peerIdx.peer.signal(signal);
      });

      // Handle a user leaving the room
      socket.on("FE-user-leave", ({ userId }: { userId: string }) => {
        const peerIdx: any = findPeer(userId);
        if (peerIdx) {
          peerIdx.peer.destroy();
          setPeers((users) =>
            users.filter((user: any) => user.peerID !== peerIdx.peer.peerID)
          );
          peersRef.current = peersRef.current.filter(
            ({ peerID }) => peerID !== userId
          );
        }
      });

      return stream;

    } catch (error: any) {
      // Handle media device errors
      if (error.name === "NotAllowedError") {
        console.error("Permissions denied: Please allow access to the camera and microphone.");
        alert("Camera or microphone access was denied. Please allow access and reload the page.");
      } else if (error.name === "NotReadableError") {
        console.error("Device in use: Another application is using the device.");
        alert("Your camera or microphone is currently in use by another application. Please close that application and try again.");
      } else if (error.name === "OverconstrainedError") {
        console.error("No available camera/microphone meets the specified constraints.");
        alert("No camera or microphone meeting the requirements was found.");
      } else {
        console.error("Error accessing media devices:", error);
        alert("An error occurred while accessing your camera or microphone. Please try again.");
      }
    }
  };

  // Function to initialize the stream and handle cleanup
  const handleNewStream = async () => {
    stopPreviousStream(userStream.current); // Stop any previous stream
    const stream = await getMediaStream(); // Get a new stream
    if (stream) {
      userStream.current = stream;
    }
  };

  // Start the media stream when component mounts
  useEffect(() => {
    handleNewStream();

    // Handle toggling camera or microphone (if needed in future)
    socket.on("FE-toggle-camera", ({ userId, switchTarget }: { userId: string; switchTarget: "video" | "audio" }) => {
      const peerIdx = findPeer(userId);

      if (peerIdx) {
        setUserVideoAudio((preList) => {
          let video = preList[peerIdx.userName].video;
          let audio = preList[peerIdx.userName].audio;

          if (switchTarget === "video") video = !video;
          else audio = !audio;

          return {
            ...preList,
            [peerIdx.userName]: { video, audio },
          };
        });
      }
    });

    // Cleanup on component unmount (to release media devices)
    return () => {
      socket.disconnect();
      stopPreviousStream(userStream.current); // Stop media tracks on unmount
    };
    // eslint-disable-next-line
  }, []);

  function createPeer(userId: string, caller: string, stream: MediaStream) {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream,
    });

    peer.on("signal", (signal) => {
      socket.emit("BE-call-user", {
        userToCall: userId,
        from: caller,
        signal,
      });
    });
    peer.on("disconnect", () => {
      peer.destroy();
    });

    return peer;
  }

  function addPeer(incomingSignal: any, callerId: string, stream: MediaStream) {
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream,
    });

    peer.on("signal", (signal) => {
      socket.emit("BE-accept-call", { signal, to: callerId });
    });

    peer.on("disconnect", () => {
      peer.destroy();
    });

    peer.signal(incomingSignal);

    return peer;
  }

  function findPeer(id: string) {
    return peersRef.current.find((p) => p.peerID === id);
  }

  return (
    <div>
      <video ref={userVideoRef} autoPlay playsInline />
      {/* Additional UI for peers */}
    </div>
  );
};

export default VideoCallComponent;
