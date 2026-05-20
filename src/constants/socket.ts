import io from 'socket.io-client';

// Auto-detect: use localhost in development, remote server in production
const isDev = process.env.NODE_ENV !== 'production';

const SERVER_URL = isDev
  ? window.location.origin
  : 'https://meeting-app-t4th.onrender.com';

const socket = io(SERVER_URL, { autoConnect: true, forceNew: true });

export default socket;
