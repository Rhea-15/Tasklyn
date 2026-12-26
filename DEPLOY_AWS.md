# Deploying Tasklyn on the AWS Free Plan (Demo Setup)

This guide deploys **Caddy (HTTPS) + Nginx (Frontend) + Express/Prisma (Backend) + PostgreSQL** on a single AWS EC2 instance using [docker-compose.aws.yml](file:///f:/Tasklyn/docker-compose.aws.yml) and prebuilt images from **GitHub Container Registry (GHCR)**.

> [!IMPORTANT]
> **AWS Free Plan Notice:** New AWS accounts use the **AWS Free account plan** (up to 6 months or until credits are exhausted). Your EC2 instance requires a public IPv4 address (`$0.005/hr` standard price); the Free account plan protects you from usage charges while active, provided you stay within its restrictions and **do not upgrade to Paid**. For permanent `$0` hosting beyond 6 months, use **Vercel + Render + Neon**.

---

## 1. Build & Push Images to GHCR (Local Machine)
Because a `t3.micro` has only **1 GB RAM**, build the images locally and push them to **GitHub Container Registry (GHCR)** (free for public images). **Never bake `.env` files or secrets into Docker images** — all secrets are injected at runtime via `.env` on EC2.

```powershell
# Authenticate to GHCR with a GitHub Personal Access Token (write:packages scope)
echo "<YOUR_GITHUB_PAT>" | docker login ghcr.io -u <YOUR_GITHUB_USERNAME> --password-stdin

# Build & push API, Migrator, and Web images
docker build --target runner -t ghcr.io/<YOUR_GITHUB_USERNAME>/tasklyn-api:latest ./backend
docker build --target migrator -t ghcr.io/<YOUR_GITHUB_USERNAME>/tasklyn-migrator:latest ./backend
docker build -t ghcr.io/<YOUR_GITHUB_USERNAME>/tasklyn-web:latest -f Dockerfile.frontend --build-arg VITE_API_URL=/api .
docker push ghcr.io/<YOUR_GITHUB_USERNAME>/tasklyn-api:latest
docker push ghcr.io/<YOUR_GITHUB_USERNAME>/tasklyn-migrator:latest
docker push ghcr.io/<YOUR_GITHUB_USERNAME>/tasklyn-web:latest
```
*(In GitHub → Packages, ensure `tasklyn-api`, `tasklyn-migrator`, and `tasklyn-web` are set to **Public** so EC2 can pull them without storing credentials.)*

---

## 2. Launch an AWS EC2 Instance
1. Sign in to the **AWS Console** → **EC2** → **Launch instance**.
2. **Name:** `tasklyn-demo`
3. **AMI:** **Ubuntu Server 24.04 LTS** — verify it is marked **Free tier eligible**.
4. **Instance type:** **`t3.micro`** (do **not** use `t2.micro`) — select it only when the launch screen explicitly confirms **Free tier eligible** under your Free plan.
5. **Key pair:** Create or select a `.pem` key pair for SSH.
6. **Network settings (Security Group):** Allow only:
   - **SSH (22)** from *My IP*
   - **HTTP (80)** from *Anywhere (`0.0.0.0/0`)*
   - **HTTPS (443)** from *Anywhere (`0.0.0.0/0`)*
   - **Never** expose PostgreSQL port `5432` publicly.
7. **Storage:** `20 GB gp3` (verify eligible usage allowance on the launch screen).
8. Launch the instance and note its **Public IPv4 address**.

---

## 3. Point a Free DuckDNS Domain (For Automatic Caddy HTTPS)
1. Go to **https://www.duckdns.org**, sign in, and create a subdomain (e.g. `tasklyn-demo.duckdns.org`) pointing to `<YOUR_EC2_PUBLIC_IP>`.

---

## 4. SSH into EC2 & Install Docker
```bash
ssh -i /path/to/your-key.pem ubuntu@<YOUR_EC2_PUBLIC_IP>
```

Install Docker and Docker Compose:
```bash
sudo apt-get update
sudo apt-get install -y docker.io docker-compose-v2 git
sudo usermod -aG docker ubuntu
newgrp docker
```

*(Optional fallback)* Add a 2 GB swap file as a buffer against transient memory spikes:
```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

---

## 5. Clone, Configure & Start
```bash
git clone <YOUR_GITHUB_REPO_URL> tasklyn
cd tasklyn
```

Create `.env` on EC2 (for initial HTTP IP smoke-testing, use `DOMAIN=:80` and `COOKIE_SECURE=false`; for HTTPS with DuckDNS, use `DOMAIN=your-name.duckdns.org` and `COOKIE_SECURE=true`). Using `openssl rand -hex` for `POSTGRES_PASSWORD` avoids special characters (`@`, `#`, `/`) that would otherwise need URL-encoding in `DATABASE_URL`:

```bash
POSTGRES_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
cat <<EOF > .env
GHCR_USER=<YOUR_GITHUB_USERNAME>
DOMAIN=tasklyn-demo.duckdns.org
FRONTEND_URL=https://tasklyn-demo.duckdns.org
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
JWT_SECRET=${JWT_SECRET}
COOKIE_SECURE=true
COOKIE_SAMESITE=lax
EOF
```

Pull the prebuilt images and start the stack (Caddy automatically provisions and renews the Let's Encrypt TLS certificate):
```bash
docker compose -f docker-compose.aws.yml pull
docker compose -f docker-compose.aws.yml up -d
```

Seed the demo accounts (`owner@tasklyn.demo` / `member@tasklyn.demo`) using the one-shot `migrate` image (which includes `tsx`):
```bash
docker compose -f docker-compose.aws.yml run --rm migrate npx tsx prisma/seed.ts
```

Open **`https://tasklyn-demo.duckdns.org`** in your browser!

---

## 6. Backups Outside AWS
PostgreSQL data is stored in the `tasklyn_pgdata` Docker volume. Back it up regularly outside AWS before your Free plan expires:

```bash
docker compose -f docker-compose.aws.yml exec -T postgres pg_dump -U postgres tasklyn > tasklyn-backup.sql
```
