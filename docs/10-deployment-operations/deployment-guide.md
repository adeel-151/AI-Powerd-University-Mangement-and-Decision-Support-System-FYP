# Production Deployment Guide

This document describes how to deploy **UniSmart AI** to a production Linux server using Docker Compose and Nginx reverse proxy.

---

## 1. Production Architecture (Docker Compose)

In production, all four containers run inside an isolated Docker network:
- `unismart-frontend`: Nginx serving optimized static assets.
- `unismart-backend`: Node.js multi-threaded Express server.
- `unismart-ai`: Python Uvicorn + FastAPI microservice.
- `unismart-postgres`: PostgreSQL 15 database container with persistent data volume.

---

## 2. Docker Compose Deployment Steps

### Step 1: Clone and Set Production Environment
```bash
git clone https://github.com/your-username/unismart-ai.git /var/www/unismart-ai
cd /var/www/unismart-ai

# Create production .env files with strong, randomly generated secrets:
# Generate secret with: openssl rand -hex 32
```

### Step 2: Build & Start Containers
```bash
docker compose up -d --build
```

### Step 3: Verify Container Health
```bash
docker compose ps
# Verify all four containers are Healthy / Up
```

---

## 3. Host Nginx Configuration (`/etc/nginx/sites-available/unismart`)

```nginx
server {
    listen 80;
    server_name unismart.edu;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name unismart.edu;

    ssl_certificate /etc/letsencrypt/live/unismart.edu/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/unismart.edu/privkey.pem;

    # Static Frontend
    location / {
        proxy_pass http://127.0.0.1:5173;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # REST API Gateway
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    # Real-Time WebSockets
    location /ws {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```
