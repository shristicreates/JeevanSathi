# SoulMate — Premium Matrimonial Platform

## Phase 1: Database Schema, Core Backend & Security Foundation

### Local Development Setup

1. **Start PostgreSQL** (via Docker):
   ```bash
   docker compose up -d
   ```

2. **Configure & Run Backend**:
   ```bash
   cd server
   cp .env.example .env
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run prisma:seed
   npm run dev
   ```

3. **Run Tests & Typecheck**:
   ```bash
   cd server
   npm run typecheck
   npm test
   ```
