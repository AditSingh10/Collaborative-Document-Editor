import React, { useEffect, useRef, useState, useCallback } from 'react';
import { WebSocketClient } from '../websocket/client';
import { Operation, applyOperation, transform } from '../ot/operations';
import { useAuth } from '../context/AuthContext';

interface EditorProps {
  documentId: string;
  initialContent: string;
  wsClient: WebSocketClient;
}

export const Editor: React.FC<EditorProps> = ({ documentId, initialContent, wsClient }) => {
  const [content, setContent] = useState(initialContent);
  const [version, setVersion] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingOpsRef = useRef<Operation[]>([]);
  const lastSelectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });
  const { user } = useAuth();
  const userId = user?.id || '';

  useEffect(() => {
    wsClient.joinDocument(documentId);

    wsClient.onDocumentState((state) => {
      setContent(state.content);
      setVersion(state.version);
    });

    wsClient.onOperation((operation) => {
      if (operation.userId === userId) return;

      let transformedOp = operation;
      for (const pendingOp of pendingOpsRef.current) {
        transformedOp = transform(transformedOp, pendingOp);
      }

      const newContent = applyOperation(content, transformedOp);
      setContent(newContent);
      setVersion(operation.version);

      pendingOpsRef.current = pendingOpsRef.current.map(op => transform(op, operation));
    });

    return () => {
      wsClient.off('document-state');
      wsClient.off('operation');
    };
  }, [documentId, wsClient, userId]);

  const sendOperation = useCallback((op: Operation) => {
    pendingOpsRef.current.push(op);
    wsClient.sendOperation(op);
    
    setTimeout(() => {
      pendingOpsRef.current = pendingOpsRef.current.filter(pending => pending !== op);
    }, 1000);
  }, [wsClient]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const oldValue = content;
    const selectionStart = e.target.selectionStart;
    const selectionEnd = e.target.selectionEnd;

    if (newValue === oldValue) return;

    let start = 0;
    while (start < oldValue.length && start < newValue.length && oldValue[start] === newValue[start]) {
      start++;
    }

    let oldEnd = oldValue.length;
    let newEnd = newValue.length;
    while (oldEnd > start && newEnd > start && oldValue[oldEnd - 1] === newValue[newEnd - 1]) {
      oldEnd--;
      newEnd--;
    }

    if (newEnd > start) {
      const inserted = newValue.slice(start, newEnd);
      const operation: Operation = {
        type: 'insert',
        position: start,
        content: inserted,
        version,
        userId,
        timestamp: Date.now()
      };
      setContent(newValue);
      sendOperation(operation);
    } else if (oldEnd > start) {
      const deleted = oldValue.slice(start, oldEnd);
      const operation: Operation = {
        type: 'delete',
        position: start,
        content: deleted,
        version,
        userId,
        timestamp: Date.now()
      };
      setContent(newValue);
      sendOperation(operation);
    }

    lastSelectionRef.current = { start: selectionStart, end: selectionEnd };
  };

  return (
    <textarea
      ref={textareaRef}
      value={content}
      onChange={handleChange}
      onSelect={(e) => {
        const target = e.target as HTMLTextAreaElement;
        lastSelectionRef.current = {
          start: target.selectionStart,
          end: target.selectionEnd
        };
      }}
      style={{
        width: '100%',
        height: '100%',
        border: 'none',
        outline: 'none',
        padding: '20px',
        fontSize: '16px',
        fontFamily: 'inherit',
        resize: 'none'
      }}
    />
  );
};
