import { Socket } from 'socket.io';
import { DocumentModel } from '../models/Document';
import { Operation, transform, applyOperation } from '../ot/operations';
import redisClient from '../config/redis';
import pool from '../config/database';

interface SocketData {
  userId: string;
  documentId: string;
}

const activeConnections = new Map<string, Set<string>>();

export async function handleConnection(socket: Socket, userId: string) {
  socket.on('join-document', async (documentId: string) => {
    try {
      const hasAccess = await DocumentModel.hasAccess(documentId, userId);
      if (!hasAccess) {
        socket.emit('error', { message: 'Access denied' });
        return;
      }

      socket.data = { userId, documentId } as SocketData;
      socket.join(documentId);

      if (!activeConnections.has(documentId)) {
        activeConnections.set(documentId, new Set());
      }
      activeConnections.get(documentId)!.add(socket.id);

      const document = await DocumentModel.findById(documentId);
      if (document) {
        socket.emit('document-state', {
          content: document.content,
          version: document.version
        });
      }

      const subscriber = redisClient.duplicate();
      await subscriber.connect();
      await subscriber.subscribe(`doc:${documentId}`, (message) => {
        if (socket.connected) {
          socket.emit('operation', JSON.parse(message));
        }
      });

      socket.on('disconnect', async () => {
        activeConnections.get(documentId)?.delete(socket.id);
        await subscriber.unsubscribe(`doc:${documentId}`);
        await subscriber.quit();
      });
    } catch (error) {
      console.error('Join document error:', error);
      socket.emit('error', { message: 'Failed to join document' });
    }
  });

  socket.on('operation', async (operation: Operation) => {
    try {
      const { documentId } = socket.data as SocketData;
      if (!documentId) return;

      const document = await DocumentModel.findById(documentId);
      if (!document) return;

      const currentVersion = document.version;
      if (operation.version < currentVersion) {
        const result = await pool.query(
          'SELECT operation_data FROM document_operations WHERE document_id = $1 AND version > $2 ORDER BY version',
          [documentId, operation.version]
        );

        let transformedOp = operation;
        for (const row of result.rows) {
          const concurrentOp = JSON.parse(row.operation_data);
          transformedOp = transform(transformedOp, concurrentOp);
        }

        operation = transformedOp;
      }

      const newContent = applyOperation(document.content, operation);
      const newVersion = await DocumentModel.incrementVersion(documentId);
      await DocumentModel.updateContent(documentId, newContent, newVersion);

      const finalOp = { ...operation, version: newVersion };
      
      await pool.query(
        'INSERT INTO document_operations (document_id, version, operation_data) VALUES ($1, $2, $3)',
        [documentId, newVersion, JSON.stringify(finalOp)]
      );

      if (redisClient.isOpen) {
        await redisClient.publish(`doc:${documentId}`, JSON.stringify(finalOp));
      }
    } catch (error) {
      console.error('Operation error:', error);
      socket.emit('error', { message: 'Failed to apply operation' });
    }
  });
}
