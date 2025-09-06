
// src/services/socket.ts
import { Server, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { SocketService } from '../types';
import { maybe } from '../utils/functional';

// Socket service factory using closure
export const createSocketService = (): SocketService & { initialize: (httpServer: HttpServer) => void } => {
  let io: Server | null = null;

  const initialize = (httpServer: HttpServer): void => {
    io = new Server(httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    const handleConnection = (socket: Socket) => {
      console.log(`Client connected: ${socket.id}`);

      const joinRoom = (room: string) => {
        socket.join(room);
        console.log(`Client ${socket.id} joined room: ${room}`);
      };

      const leaveRoom = (room: string) => {
        socket.leave(room);
        console.log(`Client ${socket.id} left room: ${room}`);
      };

      const handleMessage = (data: any) => {
        console.log('Message received:', data);
        io?.emit('message:broadcast', {
          from: socket.id,
          message: data.message,
          timestamp: new Date()
        });
      };

      const handleDisconnect = () => {
        console.log(`Client disconnected: ${socket.id}`);
      };

      // Register event handlers
      socket.on('join:room', joinRoom);
      socket.on('leave:room', leaveRoom);
      socket.on('message', handleMessage);
      socket.on('disconnect', handleDisconnect);
    };

    io.on('connection', handleConnection);
    console.log('✅ Socket.IO initialized');
  };

  const emit = (event: string, data: any): void => {
    maybe((ioInstance: Server) => ioInstance.emit(event, data))(io);
  };

  const emitToRoom = (room: string, event: string, data: any): void => {
    maybe((ioInstance: Server) => ioInstance.to(room).emit(event, data))(io);
  };

  const getConnectedClients = (): number => {
    return io?.engine?.clientsCount || 0;
  };

  return {
    initialize,
    emit,
    emitToRoom,
    getConnectedClients
  };
};