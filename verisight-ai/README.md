# VeriSight AI – Production Deployment Guide

VeriSight AI is an AI SaaS platform with:

- **Frontend**: Next.js (App Router) + TypeScript + Tailwind + ShadCN + Clerk
- **Public API**: FastAPI (Python) + Postgres + Redis + Stripe
- **AI Service**: FastAPI + PyTorch model service

This guide explains how to run VeriSight AI in **development** with Docker Compose and how to deploy it to **production on AWS** (EC2 + Nginx + SSL), including environment configuration and a suggested CI/CD pipeline.

---

## 1. Repository Structure

```text
verisight-ai/
  apps/
    web/          # Next.js frontend (SaaS dashboard, admin, API docs)
    api/          # FastAPI public API (API keys, /api/scan)
    ai-service/   # FastAPI model service (PyTorch)
  packages/
    ui/           # Shared UI components
    config/       # Shared config
  docker/
    web.Dockerfile
    api.Dockerfile
    ai-service.Dockerfile
  config/
    nginx/
      verisight.conf   # Example Nginx reverse proxy config
  docker-compose.yml    # Local/dev orchestration
  .env.example          # Shared environment variables
```

---

## 2. Environment Configuration

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Key sections in `.env`:

- **Database**
  - `POSTGRES_*`, `DATABASE_URL` – primary Postgres connection.
- **Redis**
  - `REDIS_URL` – used for queues, caching, and rate limiting.
- **AWS S3**
  - `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `S3_BUCKET_NAME`.
- **Stripe**
  - `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`.
- **Clerk (Auth)**
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`.
- **Web app**
  - `NEXT_PUBLIC_API_BASE_URL` – URL where `apps/api` is exposed (e.g. `https://api.yourdomain.com` or `http://localhost:8000`).
  - `NEXT_PUBLIC_AI_BASE_URL` – URL for `apps/ai-service` (internal or public).
- **Public API**
  - `ADMIN_API_SECRET` – **strong secret used to manage API keys** (`X-Admin-Secret` header).
  - `ENV` – `development` or `production`.

In production:

- Use **managed Postgres (RDS)** and **managed Redis (ElastiCache)** where possible.
- Make sure `ADMIN_API_SECRET` is a long random value.
- Set `ENV=production` for services that read it.

---

## 3. Dockerfiles

All services have dedicated Dockerfiles in `docker/`.

### 3.1 Web (Next.js) – `docker/web.Dockerfile`

- Builds the Next.js app in a `node:20-alpine` builder stage.
- Runs `npm run start` in a minimal runtime image as a non-root user.

### 3.2 Public API (FastAPI) – `docker/api.Dockerfile`

- `python:3.11-slim` base with `build-essential` + `libpq-dev` for Postgres.
- Installs `apps/api/requirements.txt`.
- Runs `uvicorn main:app --host 0.0.0.0 --port 8000`.

### 3.3 AI Service – `docker/ai-service.Dockerfile`

- `python:3.11-slim` base.
- Installs `apps/ai-service/requirements.txt`.
- Runs `uvicorn main:app --host 0.0.0.0 --port 8001`.

> **GPU note:** For GPU inference on EC2, use an NVIDIA base image (e.g. `nvidia/cuda:12.1.0-runtime-ubuntu22.04`) and configure the [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html). See EC2 GPU setup below.

---

## 4. Local Development with Docker Compose

`docker-compose.yml` spins up:

- `db` – Postgres 16
- `redis` – Redis 7
- `api` – FastAPI public API
- `ai-service` – AI model service
- `web` – Next.js frontend

### 4.1 Start the stack

```bash
docker-compose up --build
```

Services:

- Web: `http://localhost:3000`
- API: `http://localhost:8000`
- AI service: `http://localhost:8001`
- Postgres: `localhost:5432`
- Redis: `localhost:6379`

---

## 5. Production Deployment on AWS (Single EC2)

This is a pragmatic deployment using a single EC2 instance + Nginx reverse proxy. For higher scale, migrate to ECS/Kubernetes later.

### 5.1 Provision AWS resources

1. **RDS Postgres** (production DB)
2. **ElastiCache Redis** (caching & rate limiting)
3. **S3 bucket** for video storage
4. **EC2 instance**:
   - For CPU-only: `t3.medium` or larger, Ubuntu 22.04.
   - For GPU: `g4dn.xlarge` or similar (see GPU section).
5. Allocate an **Elastic IP** and associate with the EC2 instance.

### 5.2 Install Docker & Docker Compose on EC2

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-plugin
sudo usermod -aG docker ubuntu
```

Logout/login to apply group change.

### 5.3 Clone repo & configure environment

```bash
git clone https://github.com/your-org/verisight-ai.git
cd verisight-ai
cp .env.example .env
```

Update `.env` with **production** values:

- RDS/Postgres URL for `DATABASE_URL`.
- ElastiCache URL for `REDIS_URL`.
- S3/Stripe/Clerk keys.
- Public URLs for `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_AI_BASE_URL`.
- Strong `ADMIN_API_SECRET`.

### 5.4 Build and run services

```bash
docker-compose up --build -d
```

This launches `web`, `api`, and `ai-service` behind Docker’s internal network. Next, place Nginx in front.

---

## 6. Nginx Reverse Proxy + SSL (app.example.com)

On the same EC2 instance, install Nginx and Certbot:

```bash
sudo apt update
sudo apt install -y nginx
sudo apt install -y certbot python3-certbot-nginx
```

Copy the sample config:

```bash
sudo mkdir -p /etc/nginx/sites-available /etc/nginx/sites-enabled
sudo cp config/nginx/verisight.conf /etc/nginx/sites-available/verisight.conf
sudo ln -s /etc/nginx/sites-available/verisight.conf /etc/nginx/sites-enabled/verisight.conf
```

Edit `/etc/nginx/sites-available/verisight.conf`:

- Replace `app.example.com` with your domain.
- Adjust upstream names if you change service names in `docker-compose.yml`.

### 6.1 Obtain SSL certificate (Let’s Encrypt)

Point your domain’s DNS `A` record to the EC2 Elastic IP, then:

```bash
sudo certbot --nginx -d app.example.com
```

Certbot will:

- Request a certificate.
- Update Nginx config with `ssl_certificate` lines.
- Set up automatic renewal (`/etc/cron.d/certbot`).

### 6.2 Reload Nginx

```bash
sudo nginx -t
sudo systemctl reload nginx
```

Your app should now be available at `https://app.example.com`.

---

## 7. EC2 GPU Setup (for AI Service)

If you need GPU acceleration for the AI service:

1. Launch a **GPU instance** (e.g. `g4dn.xlarge`) with Ubuntu 22.04.
2. Install NVIDIA drivers & CUDA:

   ```bash
   sudo ubuntu-drivers autoinstall
   sudo reboot
   ```

3. Install **NVIDIA Container Toolkit**:

   ```bash
   distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
   curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
   curl -s -L https://nvidia.github.io/libnvidia-container/$distribution/libnvidia-container.list | \
     sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
     sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list

   sudo apt update
   sudo apt install -y nvidia-container-toolkit
   sudo nvidia-ctk runtime configure --runtime=docker
   sudo systemctl restart docker
   ```

4. Update `docker/ai-service.Dockerfile` base image to an NVIDIA CUDA image (example):

   ```dockerfile
   FROM nvidia/cuda:12.1.0-runtime-ubuntu22.04
   ```

5. Run the AI service with GPU:

   ```bash
   docker run --gpus all verisight-ai-service:latest
   ```

   Or in `docker-compose.yml`, add:

   ```yaml
   deploy:
     resources:
       reservations:
         devices:
           - capabilities: ["gpu"]
   ```

---

## 8. CI/CD Suggestion (GitHub Actions + ECR/ECS or EC2)

A simple CI/CD strategy:

1. **Build & push images** to Amazon ECR on each push to `main`.
2. **Deploy step**:
   - For ECS: update ECS service with new task definition (rolling deployment).
   - For EC2: SSH into instance and run `docker-compose pull && docker-compose up -d`.

Example (simplified) GitHub Actions workflow (not committed by default):

```yaml
name: Deploy VeriSight AI

on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to Amazon ECR
        uses: aws-actions/amazon-ecr-login@v2

      - name: Build and push images
        run: |
          docker build -f docker/api.Dockerfile -t $ECR_API_REPO:$GITHUB_SHA .
          docker build -f docker/ai-service.Dockerfile -t $ECR_AI_REPO:$GITHUB_SHA .
          docker build -f docker/web.Dockerfile -t $ECR_WEB_REPO:$GITHUB_SHA .
          docker push $ECR_API_REPO:$GITHUB_SHA
          docker push $ECR_AI_REPO:$GITHUB_SHA
          docker push $ECR_WEB_REPO:$GITHUB_SHA

      # Add ECS service update or SSH deploy here
```

You can adapt this to:

- Use **ECS Fargate** for `api` and `web`, and a GPU EC2/ECS node for `ai-service`.
- Or keep a single **EC2 host** running `docker-compose` and trigger remote deploys via SSH.

---

## 9. Summary

- **Local dev**: `docker-compose up --build` with `.env` based on `.env.example`.
- **Production**:
  - Use managed Postgres + Redis.
  - Run containers on EC2 (or ECS) built from the `docker/*` Dockerfiles.
  - Put **Nginx + Let’s Encrypt** in front for HTTPS and routing.
  - Secure with **API keys**, **rate limiting**, **Clerk** for user auth, and hardened headers.

This gives you a clean path from local development to a secure, production-ready deployment on AWS. 
