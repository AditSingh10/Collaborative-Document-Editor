import pool from '../config/database';

export interface Document {
  id: string;
  title: string;
  owner_id: string;
  content: string;
  version: number;
  created_at: Date;
  updated_at: Date;
}

export interface DocumentCollaborator {
  document_id: string;
  user_id: string;
  role: 'owner' | 'editor' | 'viewer';
}

export class DocumentModel {
  static async create(ownerId: string, title: string): Promise<Document> {
    const result = await pool.query(
      'INSERT INTO documents (owner_id, title) VALUES ($1, $2) RETURNING *',
      [ownerId, title]
    );
    return result.rows[0];
  }

  static async findById(id: string): Promise<Document | null> {
    const result = await pool.query(
      'SELECT * FROM documents WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async findByOwner(ownerId: string): Promise<Document[]> {
    const result = await pool.query(
      'SELECT * FROM documents WHERE owner_id = $1 ORDER BY updated_at DESC',
      [ownerId]
    );
    return result.rows;
  }

  static async updateContent(id: string, content: string, version: number): Promise<Document> {
    const result = await pool.query(
      'UPDATE documents SET content = $1, version = $2, updated_at = NOW() WHERE id = $3 RETURNING *',
      [content, version, id]
    );
    return result.rows[0];
  }

  static async incrementVersion(id: string): Promise<number> {
    const result = await pool.query(
      'UPDATE documents SET version = version + 1, updated_at = NOW() WHERE id = $1 RETURNING version',
      [id]
    );
    return result.rows[0].version;
  }

  static async addCollaborator(documentId: string, userId: string, role: string): Promise<void> {
    await pool.query(
      'INSERT INTO document_collaborators (document_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT (document_id, user_id) DO UPDATE SET role = $3',
      [documentId, userId, role]
    );
  }

  static async getCollaborators(documentId: string): Promise<DocumentCollaborator[]> {
    const result = await pool.query(
      'SELECT * FROM document_collaborators WHERE document_id = $1',
      [documentId]
    );
    return result.rows;
  }

  static async hasAccess(documentId: string, userId: string): Promise<boolean> {
    const doc = await this.findById(documentId);
    if (!doc) return false;
    if (doc.owner_id === userId) return true;
    
    const result = await pool.query(
      'SELECT 1 FROM document_collaborators WHERE document_id = $1 AND user_id = $2',
      [documentId, userId]
    );
    return result.rows.length > 0;
  }

  static async delete(id: string, userId: string): Promise<boolean> {
    const doc = await this.findById(id);
    if (!doc || doc.owner_id !== userId) return false;
    
    await pool.query('DELETE FROM documents WHERE id = $1', [id]);
    return true;
  }
}
