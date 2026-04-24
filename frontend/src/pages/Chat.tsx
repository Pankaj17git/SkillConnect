// frontend/src/pages/Chat.tsx
import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import axiosInstance from '../api/axiosInstance';
import { Send, Paperclip } from 'lucide-react';

interface Message {
  _id: string;
  senderId: string | { _id: string; name: string };
  receiverId: string | { _id: string; name: string };
  message: string;
  createdAt: string;
}

const Chat = () => {
  const { jobId } = useParams();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [receiver, setReceiver] = useState<{ id: string; name: string } | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isSentByMe = (message: Message) => {
    const senderId = typeof message.senderId === 'string' 
      ? message.senderId 
      : message.senderId?._id;
    return senderId === user?.id;
  };

  useEffect(() => {
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    if (user) {
      newSocket.emit('join-user', user.id);
    }

    if (jobId) {
      newSocket.emit('join-job-room', jobId);
    }

    return () => {
      newSocket.close();
    };
  }, [user, jobId]);

  useEffect(() => {
    if (socket) {
      const handleIncomingMessage = (data: Message) => {
        setMessages((prev) => {
          if (prev.find(m => m._id === data._id)) return prev;
          return [...prev, data];
        });
      };

      socket.on('receive-message', handleIncomingMessage);
      socket.on('job-message', handleIncomingMessage);
    }

    return () => {
      socket?.off('receive-message');
      socket?.off('job-message');
    };
  }, [socket]);

  useEffect(() => {
    const fetchChatData = async () => {
      if (jobId) {
        try {
          // Fetch messages
          const msgResponse = await axiosInstance.get(`/chats/job/${jobId}`);
          if (msgResponse.data.success) {
            setMessages(msgResponse.data.messages);
          }

          // Fetch participants to find receiver
          const partResponse = await axiosInstance.get(`/chats/job/${jobId}/participants`);
          if (partResponse.data.success) {
            const otherParticipant = partResponse.data.participants.find(
              (p: any) => p._id !== user?.id
            );
            if (otherParticipant) {
              setReceiver({
                id: otherParticipant._id,
                name: otherParticipant.name
              });
            }
          }
        } catch (error) {
          console.error('Error fetching chat data:', error);
        }
      }
    };
    fetchChatData();
  }, [jobId, user?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !jobId || !receiver) return;

    const messageData = {
      jobId,
      message: newMessage,
      receiverId: receiver.id
    };

    try {
      const response = await axiosInstance.post('/chats/send', messageData);
      if (response.data.success) {
        const sentMessage = response.data.data;
        setMessages((prev) => {
          if (prev.find(m => m._id === sentMessage._id)) return prev;
          return [...prev, sentMessage];
        });
        setNewMessage('');
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('Failed to send message. Please try again.');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg overflow-hidden flex flex-col h-[80vh]">
        <div className="bg-primary text-white p-4 flex justify-between items-center shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-lg">
              {receiver?.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-semibold">Chat - Job #{jobId?.substring(0, 8)}</h2>
              {receiver && <p className="text-sm opacity-90">Chatting with {receiver.name}</p>}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 mt-10">No messages yet. Say hello!</div>
          ) : (
            messages.map((message) => {
              const mine = isSentByMe(message);
              return (
                <div
                  key={message._id}
                  className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] p-3 rounded-2xl shadow-sm relative ${
                      mine
                        ? 'bg-primary text-white rounded-br-none'
                        : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{message.message}</p>
                    <p className={`text-[10px] mt-1 opacity-60 text-right ${mine ? 'text-white/80' : 'text-gray-400'}`}>
                      {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="border-t p-4 bg-white">
          <div className="flex gap-2">
            <button className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-400">
              <Paperclip className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
              placeholder={receiver ? `Message ${receiver.name}...` : "Type your message..."}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary h-10"
              disabled={!receiver}
            />
            <button
              onClick={sendMessage}
              disabled={!newMessage.trim() || !receiver}
              className="bg-primary text-white p-2 rounded-lg hover:bg-secondary transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;