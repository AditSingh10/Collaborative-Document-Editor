import client from './client';

export interface Document {
  id: string;
  title: string;
  owner_id: string;
  content: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export const getDocuments = async (): Promise<Document[]> => {
  const response = await client.get('/documents');
  return response.data;
};

export const getDocument = async (id: string): Promise<Document> => {
  const response = await client.get(`/documents/${id}`);
  return response.data;
};

export const createDocument = async (title: string): Promise<Document> => {
  const response = await client.post('/documents', { title });
  return response.data;
};

export const deleteDocument = async (id: string): Promise<void> => {
  await client.delete(`/documents/${id}`);
};
