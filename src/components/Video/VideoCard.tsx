import React, { useEffect, useRef } from "react";

const VideoCard = (props: { peer: any; number: any }) => {
  const ref: React.MutableRefObject<any> = useRef();
  const peer = props.peer;

  useEffect(() => {
    peer.on("stream", (stream: any) => {
      ref.current.srcObject = stream;
    });
    peer.on("track", (track: any, stream: any) => {});
  }, [peer]);

  return <video playsInline autoPlay ref={ref} />;
};

export default VideoCard;
