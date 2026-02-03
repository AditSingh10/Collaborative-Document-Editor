# Architecture Overview

## System Components

### Frontend
- React + TypeScript SPA
- WebSocket client for real-time updates
- Local state management for immediate UI updates
- Operational Transform client for conflict resolution

### Backend
- Express.js REST API for document CRUD and auth
- WebSocket server (Socket.io) for real-time collaboration
- PostgreSQL for document persistence and metadata
- Redis Pub/Sub for cross-instance message broadcasting
- Operational Transform server for edit conflict resolution

### Infrastructure
- Docker containers for all services
- Kubernetes deployment on AWS EKS
- RDS PostgreSQL for database
- ElastiCache Redis for pub/sub
- S3 for document snapshots/backups

## Data Flow

1. User types → Frontend applies change locally immediately
2. Frontend sends operation to WebSocket server
3. Server applies OT transformation
4. Server persists to PostgreSQL
5. Server publishes to Redis channel
6. Other server instances receive via Redis and broadcast to connected clients
7. Clients apply transformed operations to local state

## Operational Transform

Simple character-level OT:
- Each operation: `{type: 'insert'|'delete', position: number, content: string, version: number}`
- Server maintains document version counter
- Operations transformed against concurrent edits before application
