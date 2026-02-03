#!/bin/bash

set -e

AWS_REGION=${AWS_REGION:-us-east-1}
ECR_REGISTRY=${ECR_REGISTRY:-YOUR_ACCOUNT_ID.dkr.ecr.${AWS_REGION}.amazonaws.com}

echo "Building and pushing Docker images..."

echo "Building backend..."
cd backend
docker build -t ${ECR_REGISTRY}/backend:latest .
docker push ${ECR_REGISTRY}/backend:latest
cd ..

echo "Building frontend..."
cd frontend
docker build -t ${ECR_REGISTRY}/frontend:latest .
docker push ${ECR_REGISTRY}/frontend:latest
cd ..

echo "Updating Kubernetes manifests..."
sed -i.bak "s|YOUR_ECR_REGISTRY|${ECR_REGISTRY}|g" infrastructure/k8s/*.yaml

echo "Done!"
