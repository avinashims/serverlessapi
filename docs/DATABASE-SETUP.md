# Database setup (tables not created by Lambda deploy)

**Git push / `serverless deploy` does NOT create MySQL tables.**  
You must create the schema **once** on your MySQL server (local or RDS).

---

## 1. Create `.env`

```powershell
copy .env.example .env
```

Edit `.env`:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=hotel_management
```

For **RDS**, set `DB_HOST` to the RDS endpoint (e.g. `mydb.xxx.ap-south-1.rds.amazonaws.com`).

---

## 2. Local MySQL (Windows)

- Install **MySQL**, **XAMPP**, or run Docker:  
  `docker run -d -p 3306:3306 -e MYSQL_ROOT_PASSWORD=secret mysql:8`
- Start the MySQL service.

Then:

```powershell
npm run db:init
npm run db:verify
```

You should see tables: `guests`, `rooms`, `bookings`.

---

## 3. Amazon RDS

1. In AWS Console → RDS → create **MySQL** instance.
2. Create database `hotel_management` (or use default and set `DB_NAME` in `.env`).
3. Security group: allow **3306** from your PC IP (for init) and from **Lambda** (after deploy).
4. If Lambda is in a VPC, RDS must be in the same VPC.

From your PC (with `.env` pointing at RDS):

```powershell
npm run db:init:rds
npm run db:verify
```

**Alternative:** open `sql/tables-only.sql` in **MySQL Workbench** → connect to RDS → run script (select your database first).

---

## 4. GitHub Actions / Lambda

Set the same `DB_*` values in **GitHub Secrets** so the API can connect after deploy.  
Secrets do **not** run migrations—you still run `db:init` once against RDS.

---

## 5. Common errors

| Error | Fix |
|-------|-----|
| `ECONNREFUSED 127.0.0.1:3306` | MySQL not running or wrong `DB_HOST` |
| `ER_ACCESS_DENIED_ERROR` | Wrong user/password |
| `/health` → database disconnected | Tables missing, wrong secrets, or RDS security group blocks Lambda |
| No `.env` | Copy from `.env.example` |

---

## 6. Manual SQL (any client)

Full script (creates DB + tables): `sql/schema.sql`  
RDS (DB already exists): `sql/tables-only.sql`