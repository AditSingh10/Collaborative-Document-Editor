# Deployment Guide

## Prerequisites

- AWS CLI configured with appropriate credentials
- kubectl configured to access your EKS cluster
- Docker installed locally
- ECR repository created for images

## AWS Resources Setup

### 1. RDS PostgreSQL

```bash
aws rds create-db-instance \
  --db-instance-identifier doc-editor-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username postgres \
  --master-user-password YOUR_PASSWORD \
  --allocated-storage 20 \
  --vpc-security-group-ids sg-xxxxx \
  --db-subnet-group-name default
```

### 2. ElastiCache Redis

```bash
aws elasticache create-cache-cluster \
  --cache-cluster-id doc-editor-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1 \
  --vpc-security-group-ids sg-xxxxx \
  --subnet-group-name default
```

### 3. S3 Bucket for Snapshots

```bash
aws s3 mb s3://doc-editor-snapshots
```

### 4. ECR Repositories

```bash
aws ecr create-repository --repository-name backend
aws ecr create-repository --repository-name frontend
```

## Build and Push Images

1. Authenticate with ECR:
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com
```

2. Build and push:
```bash
./scripts/build-and-push.sh
```

## Configure Secrets

Create Kubernetes secrets:

```bash
kubectl create secret generic app-secrets \
  --from-literal=database-url="postgresql://user:pass@rds-endpoint:5432/doceditor" \
  --from-literal=redis-url="redis://elasticache-endpoint:6379" \
  --from-literal=jwt-secret="your-secret-key" \
  -n doc-editor
```

## Deploy

```bash
./scripts/deploy.sh
```

## Verify Deployment

```bash
kubectl get pods -n doc-editor
kubectl get services -n doc-editor
kubectl get ingress -n doc-editor
```

## Database Migration

Run migrations on one of the backend pods:

```bash
kubectl exec -it deployment/backend -n doc-editor -- npm run migrate
```

## Monitoring

- Check logs: `kubectl logs -f deployment/backend -n doc-editor`
- Scale backend: `kubectl scale deployment backend --replicas=5 -n doc-editor`
