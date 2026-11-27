# CI/CD + RDS (tables and seed)

GitHub Actions **cannot connect directly** to a **private** RDS instance.  
This project uses a **`dbMigrate` Lambda** in the **same VPC** as RDS. CI/CD **invokes** that function after deploy.

## Pipelines

| Workflow | When | What |
|----------|------|------|
| **Deploy API to AWS Lambda** (`deploy.yml`) | Push to `main` | Deploy API (+ optional DB on manual run) |
| **RDS — create tables and seed** (`database.yml`) | Manual only | `migrate` / `seed` / `setup` |

## One-time AWS setup

1. **RDS** MySQL + database `hotel_management`
2. **VPC**: Lambda `api` + `dbMigrate` use same **subnets** and **security group**
3. **RDS security group**: inbound **3306** from Lambda security group
4. Uncomment **`vpc`** in `serverless.yml` and set subnet + SG IDs (or env vars)
5. **Deploy once** so `dbMigrate` exists:

   ```bash
   git push origin main
   ```

## GitHub secrets

Existing: `AWS_*`, `DB_*`

| Secret | Purpose |
|--------|---------|
| `DB_MIGRATION_SECRET` | Long random string; required to invoke `dbMigrate` |

## Run tables + seed from GitHub (recommended)

1. **Actions** → **RDS — create tables and seed**
2. **Run workflow**
3. **action:** `setup` (tables + seed)

First deploy must already be done (workflow needs the Lambda).

## Run DB setup with deploy

1. **Actions** → **Deploy API to AWS Lambda** → **Run workflow**
2. Enable **db_setup**
3. Deploy runs, then invokes `dbMigrate` with `setup`

Normal pushes to `main` **do not** re-seed (avoids overwriting data every commit).

## What `dbMigrate` runs

| action | SQL |
|--------|-----|
| `migrate` | `sql/tables-only.sql` |
| `seed` | `sql/seed.sql` |
| `setup` | both |

## Verify

After workflow succeeds, call:

```bash
curl https://YOUR-API.execute-api.REGION.amazonaws.com/health
```

Or **GET** `/api/guests` — should return seeded guests.

## Local fallback (no CI)

```powershell
npm run db:setup:rds
```

Use when RDS is temporarily **public** and your IP is allowed on 3306.