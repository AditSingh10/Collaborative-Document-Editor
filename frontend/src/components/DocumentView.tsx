import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getDocument, Document } from '../api/documents';
import { Editor } from './Editor';
import { WebSocketClient } from '../websocket/client';
import { useAuth } from '../context/AuthContext';

export const DocumentView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [wsClient] = useState(() => {
    const client = new WebSocketClient();
    const token = localStorage.getItem('token');
    if (token) {
      client.connect(token);
    }
    return client;
  });
  const { user } = useAuth();

  useEffect(() => {
    if (!id) return;

    const loadDocument = async () => {
      try {
        const doc = await getDocument(id);
        setDocument(doc);
      } catch (error: any) {
        if (error.response?.status === 403 || error.response?.status === 404) {
          navigate('/documents');
        }
        console.error('Failed to load document:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDocument();

    return () => {
      wsClient.disconnect();
    };
  }, [id, navigate, wsClient]);

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>;
  }

  if (!document) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Document not found</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <div style={{ padding: '20px', borderBottom: '1px solid #ddd', backgroundColor: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <button
            onClick={() => navigate('/documents')}
            style={{ marginRight: '20px', padding: '8px 16px', backgroundColor: '#6c757d', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            ← Back
          </button>
          <h1 style={{ display: 'inline', marginLeft: '20px' }}>{document.title}</h1>
        </div>
        <div>
          <span style={{ color: '#666' }}>{user?.name}</span>
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Editor
          documentId={document.id}
          initialContent={document.content}
          wsClient={wsClient}
        />
      </div>
    </div>
  );
};
