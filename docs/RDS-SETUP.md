# Amazon RDS setup (hotel API)

Use this when MySQL runs on **Amazon RDS** and Lambda connects from **GitHub Actions deploy**.

---

## Architecture

```mermaid
flowchart TB
  subgraph internet [Internet]
    GH[GitHub Actions]
    PC[Your PC - db init]
  end
  subgraph aws [AWS VPC]
    L[Lambda]
    RDS[(RDS MySQL)]
  end
  GH --> L
  L --> RDS
  PC -.->|public access or bastion| RDS
```

---

## Step 1 — Create RDS MySQL

1. **AWS Console** → **RDS** → **Create database**
2. **Engine:** MySQL 8.0 (or 8.4)
3. **Templates:** Free tier (dev) or Production
4. **DB instance identifier:** e.g. `hotel-mysql`
5. **Master username / password:** save these → `DB_USER`, `DB_PASSWORD`
6. **Instance class:** `db.t3.micro` (dev)
7. **Storage:** default gp3 is fine
8. **Connectivity**
   - **VPC:** default (note the VPC for Lambda later)
   - **Public access:** **Yes** *(only for easy first-time table setup from your PC; switch to No in production if you use private RDS + VPC Lambda)*
   - **VPC security group:** create new → e.g. `rds-hotel-sg`
9. **Initial database name:** `hotel_management` → matches `DB_NAME`
10. Create database

After creation, copy **Endpoint**, e.g.  
`hotel-mysql.xxxxxxxxx.ap-south-1.rds.amazonaws.com` → **`DB_HOST`**

---

## Step 2 — Security group (required)

Open **EC2 → Security Groups** → select RDS group **`rds-hotel-sg`**

| Type | Port | Source | Purpose |
|------|------|--------|---------|
| MySQL/Aurora | 3306 | **Your home IP**/32 | Run `npm run db:init:rds` from PC |
| MySQL/Aurora | 3306 | **Lambda security group** | API after VPC attach |

To find your IP: search “what is my ip” and use `x.x.x.x/32`.

---

## Step 3 — Create tables + seed data (from your PC)

```powershell
cd D:\lamdahotelmangment
copy .env.example .env
```

Edit `.env`:

```env
DB_HOST=hotel-mysql.xxxxx.ap-south-1.rds.amazonaws.com
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=your_rds_master_password
DB_NAME=hotel_management
DB_SSL=true
```

Run **tables + sample data** in one go:

```powershell
npm run db:setup:rds
npm run db:verify
```

Or step by step:

```powershell
npm run db:init:rds    # CREATE TABLE guests, rooms, bookings
npm run db:seed        # 3 guests, 4 rooms, 1 booking
npm run db:verify
```

Expected: `guests`, `rooms`, `bookings` with row counts > 0 after seed.

**Alternative:** MySQL Workbench → connect to RDS → open `sql/tables-only.sql` → execute (database `hotel_management` selected).

**Deploy does not run this.** You only do it once per environment.

---

## Step 4 — Lambda must reach RDS

RDS is usually **private**. Lambda in the public AWS network **cannot** connect unless RDS has public access and allows 0.0.0.0 (not recommended).

**Recommended:** attach Lambda to the **same VPC** as RDS.

### 4a. Create Lambda security group

**EC2 → Security Groups → Create**

- Name: `lambda-hotel-sg`
- VPC: same as RDS
- **Outbound:** all traffic (default)

### 4b. Allow Lambda → RDS

On **`rds-hotel-sg`**, inbound rule:

- MySQL 3306, source = **`lambda-hotel-sg`** (security group ID)

### 4c. Subnets

Lambda needs **private subnets** (with NAT for outbound internet) or **public** subnets for simple tests.

Note **2+ subnet IDs** in the same VPC as RDS.

### 4d. Enable VPC in `serverless.yml`

Uncomment and set (replace with your IDs):

```yaml
  vpc:
    securityGroupIds:
      - sg-0123456789abcdef0   # lambda-hotel-sg
    subnetIds:
      - subnet-aaa
      - subnet-bbb
```

Or pass at deploy time (GitHub Secrets):

- `LAMBDA_SECURITY_GROUP_ID`
- `LAMBDA_SUBNET_ID_1`
- `LAMBDA_SUBNET_ID_2`

*(Update `serverless.yml` to reference `${env:LAMBDA_...}` when you add those secrets.)*

Redeploy: `git push origin main` or manual workflow.

---

## Step 5 — GitHub Actions secrets

**Repo → Settings → Secrets → Actions**

| Secret | Value |
|--------|--------|
| `DB_HOST` | RDS endpoint |
| `DB_PORT` | `3306` |
| `DB_USER` | master user |
| `DB_PASSWORD` | master password |
| `DB_NAME` | `hotel_management` |
| `AWS_*` | deploy credentials |

Same values as `.env`.

---

## Step 6 — Test

```bash
curl https://YOUR-API.execute-api.REGION.amazonaws.com/health
```

Success:

```json
{"success":true,"status":"healthy","database":"connected"}
```

Failure `database: disconnected` → check security groups, VPC on Lambda, wrong `DB_*`, or tables missing.

---

## Checklist

- [ ] RDS instance **Available**
- [ ] Database `hotel_management` exists
- [ ] Tables created (`npm run db:init:rds`)
- [ ] SG allows Lambda → RDS on 3306
- [ ] Lambda in VPC (if RDS is private)
- [ ] GitHub secrets match RDS

---

## RDS public access only for setup?

1. Public **Yes** + your IP on 3306 → run `db:init:rds`
2. Then set public **No**, use VPC Lambda only  
   *(or keep public off and use Workbench via VPN/bastion)*