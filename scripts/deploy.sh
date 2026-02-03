#!/bin/bash

set -e

echo "Deploying to Kubernetes..."

kubectl apply -f infrastructure/k8s/namespace.yaml
kubectl apply -f infrastructure/k8s/configmap.yaml
kubectl apply -f infrastructure/k8s/backend-deployment.yaml
kubectl apply -f infrastructure/k8s/frontend-deployment.yaml
kubectl apply -f infrastructure/k8s/ingress.yaml

echo "Waiting for deployments to be ready..."
kubectl wait --for=condition=available --timeout=300s deployment/backend -n doc-editor
kubectl wait --for=condition=available --timeout=300s deployment/frontend -n doc-editor

echo "Deployment complete!"
