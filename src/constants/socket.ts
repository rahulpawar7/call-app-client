import io from 'socket.io-client';
// const sockets = io('http://localhost:3000', { autoConnect: true, forceNew: true });
// const sockets = io('http://localhost:3001');
const sockets = io('https://meeting-app-t4th.onrender.com', { autoConnect: true, forceNew: true });

// const sockets = io('/');
export default sockets;
