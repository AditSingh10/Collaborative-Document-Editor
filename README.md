# Collaborative Document Editor

Production-grade collaborative document editor with real-time editing capabilities.

## Local Development

### Prerequisites
- Node.js 18+
- Docker and Docker Compose
- PostgreSQL 14+
- Redis 7+

### Setup

1. Start infrastructure:
```bash
docker-compose up -d postgres redis
```

2. Backend setup:
```bash
cd backend
npm install
npm run migrate
npm run dev
```

3. Frontend setup:
```bash
cd frontend
npm install
npm run dev
```

Access the app at `http://localhost:3000`

## Deployment

### AWS EKS Deployment

1. Build and push Docker images:
```bash
./scripts/build-and-push.sh
```

2. Deploy to Kubernetes:
```bash
kubectl apply -f infrastructure/k8s/
```

3. Configure secrets:
```bash
kubectl create secret generic app-secrets --from-env-file=.env.production
```

### Environment Variables

Backend:
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - JWT signing secret
- `PORT` - Server port (default: 4000)
- `AWS_S3_BUCKET` - S3 bucket for snapshots

Frontend:
- `VITE_API_URL` - Backend API URL
- `VITE_WS_URL` - WebSocket server URL
