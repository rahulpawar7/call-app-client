import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FiSend, FiX } from 'react-icons/fi';
import Icon from '../../utils/Icon';
import socket from '../../constants/socket';
import './Chat.scss';

interface Message {
  sender: string;
  msg: string;
  time: string;
}

interface ChatProps {
  display: boolean;
  roomId: string | undefined;
  currentUser: string;
  onNewMessage?: () => void;
  onClose?: (e: React.MouseEvent) => void;
}

const Chat: React.FC<ChatProps> = ({ display, roomId, currentUser, onNewMessage, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getTime = () => {
    const d = new Date();
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const handleReceiveMessage = ({ msg, sender }: { msg: string; sender: string }) => {
      const newMsg: Message = { sender, msg, time: getTime() };
      setMessages((prev) => [...prev, newMsg]);
      if (onNewMessage) onNewMessage();
    };

    socket.on('FE-receive-message', handleReceiveMessage);

    return () => {
      socket.off('FE-receive-message', handleReceiveMessage);
    };
  }, [onNewMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(() => {
    const msg = inputValue.trim();
    if (!msg) return;
    socket.emit('BE-send-message', { roomId, msg, sender: currentUser });
    setInputValue('');
  }, [inputValue, roomId, currentUser]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') sendMessage();
  };

  return (
    <div className={`chat-panel ${display ? 'chat-panel--open' : ''}`}>
      <div className="chat-header">
        <span>In-call messages</span>
        {onClose && (
          <button className="chat-close-btn" onClick={onClose} title="Close chat">
            <Icon icon={FiX} size={18} />
          </button>
        )}
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>No messages yet</p>
            <span>Messages are visible to everyone in the call</span>
          </div>
        )}
        {messages.map(({ sender, msg, time }, idx) => {
          const isMe = sender === currentUser;
          return (
            <div key={idx} className={`chat-message ${isMe ? 'chat-message--me' : ''}`}>
              {!isMe && <div className="msg-sender">{sender}</div>}
              <div className="msg-bubble">
                <span className="msg-text">{msg}</span>
                <span className="msg-time">{time}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-bar">
        <input
          type="text"
          placeholder="Send a message to everyone"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
        />
        <button
          className={`send-btn ${inputValue.trim() ? 'send-btn--active' : ''}`}
          onClick={sendMessage}
          disabled={!inputValue.trim()}
          title="Send message"
        >
          <Icon icon={FiSend} size={16} />
        </button>
      </div>
    </div>
  );
};

export default Chat;
