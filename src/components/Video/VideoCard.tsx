import React, { useEffect, useRef, useState } from 'react';

interface VideoCardProps {
  peer: any;
  number: number;
}

const VideoCard: React.FC<VideoCardProps> = ({ peer }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasStream, setHasStream] = useState(false);

  useEffect(() => {
    if (!peer) return;

    const handleStream = (stream: MediaStream) => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setHasStream(true);
        videoRef.current.play().catch((err) => {
          console.warn('Autoplay prevented on VideoCard:', err);
          // Try to play again when user clicks or touches anywhere on screen
          const playOnGesture = () => {
            if (videoRef.current) {
              videoRef.current.play().catch(() => {});
            }
            document.removeEventListener('click', playOnGesture);
            document.removeEventListener('touchstart', playOnGesture);
          };
          document.addEventListener('click', playOnGesture);
          document.addEventListener('touchstart', playOnGesture);
        });
      }
    };

    const handleTrack = (track: MediaStreamTrack, stream: MediaStream) => {
      if (videoRef.current) {
        if (videoRef.current.srcObject !== stream) {
          videoRef.current.srcObject = stream;
          setHasStream(true);
          videoRef.current.play().catch(() => {});
        }
      }
    };

    peer.on('stream', handleStream);
    peer.on('track', handleTrack);

    if (peer.streams && peer.streams[0]) {
      handleStream(peer.streams[0]);
    }

    return () => {
      peer.off?.('stream', handleStream);
      peer.off?.('track', handleTrack);
    };
  }, [peer]);

  return (
    <video
      ref={videoRef}
      playsInline
      autoPlay
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        display: 'block',
        opacity: hasStream ? 1 : 0,
        transition: 'opacity 0.4s ease',
      }}
    />
  );
};

export default VideoCard;
