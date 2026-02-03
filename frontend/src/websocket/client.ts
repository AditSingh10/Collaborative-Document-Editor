import { io, Socket } from 'socket.io-client';
import { Operation } from '../ot/operations';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:4000';

export class WebSocketClient {
  private socket: Socket | null = null;
  private documentId: string | null = null;

  connect(token: string): void {
    this.socket = io(WS_URL, {
      auth: { token },
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.documentId = null;
    }
  }

  joinDocument(documentId: string): void {
    if (!this.socket) return;
    this.documentId = documentId;
    this.socket.emit('join-document', documentId);
  }

  onDocumentState(callback: (state: { content: string; version: number }) => void): void {
    if (!this.socket) return;
    this.socket.on('document-state', callback);
  }

  onOperation(callback: (operation: Operation) => void): void {
    if (!this.socket) return;
    this.socket.on('operation', callback);
  }

  sendOperation(operation: Operation): void {
    if (!this.socket || !this.documentId) return;
    this.socket.emit('operation', operation);
  }

  onError(callback: (error: { message: string }) => void): void {
    if (!this.socket) return;
    this.socket.on('error', callback);
  }

  off(event: string): void {
    if (!this.socket) return;
    this.socket.off(event);
  }
}
