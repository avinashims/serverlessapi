# Deploy to AWS from Git (GitHub Actions)

Every **push to `main`** on GitHub runs `.github/workflows/deploy.yml` and deploys this API to **AWS Lambda** + **HTTP API** using the Serverless Framework.

Repository: `https://github.com/avinashims/serverlessapi`

## Flow

```mermaid
flowchart LR
  A[git push main] --> B[GitHub Actions]
  B --> C[npm ci]
  C --> D[serverless deploy]
  D --> E[Lambda + API Gateway URL]
```

You can also run deploy manually: **GitHub → Actions → Deploy API to AWS Lambda → Run workflow**.

---

## 1. AWS account setup

### A. IAM user for GitHub (access keys)

Create an IAM user (e.g. `github-serverless-deploy`) with **programmatic access** and attach a policy like below.

Minimum permissions for Serverless (adjust region/account as needed):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "cloudformation:*",
        "s3:*",
        "lambda:*",
        "apigateway:*",
        "logs:*",
        "iam:GetRole",
        "iam:CreateRole",
        "iam:DeleteRole",
        "iam:PutRolePolicy",
        "iam:DeleteRolePolicy",
        "iam:AttachRolePolicy",
        "iam:DetachRolePolicy",
        "iam:PassRole",
        "events:*",
        "ec2:DescribeSecurityGroups",
        "ec2:DescribeSubnets",
        "ec2:DescribeVpcs"
      ],
      "Resource": "*"
    }
  ]
}
```

For production, narrow this policy to specific resources after the first deploy.

Save:

- **Access key ID**
- **Secret access key**

### B. MySQL (RDS recommended)

1. Create **Amazon RDS for MySQL** (or use an existing MySQL host reachable from Lambda).
2. Run `sql/schema.sql` on the database (from a bastion, local client, or one-time script).
3. If RDS is **private** (no public access):
   - Put Lambda in the **same VPC** (uncomment `vpc` in `serverless.yml`).
   - Security group: Lambda → allow outbound; RDS → allow **3306** from Lambda SG.

---

## 2. GitHub repository secrets

In GitHub: **serverlessapi → Settings → Secrets and variables → Actions → New repository secret**

| Secret | Example | Required |
|--------|---------|----------|
| `AWS_ACCESS_KEY_ID` | AKIA... | Yes |
| `AWS_SECRET_ACCESS_KEY` | (secret) | Yes |
| `AWS_REGION` | `ap-south-1` or `us-east-1` | Yes |
| `DB_HOST` | RDS endpoint | Yes |
| `DB_PORT` | `3306` | Optional (default 3306) |
| `DB_USER` | `admin` | Yes |
| `DB_PASSWORD` | (secret) | Yes |
| `DB_NAME` | `hotel_management` | Yes |

If VPC is enabled in `serverless.yml`, add deploy-time env vars for subnets/SGs (or hardcode in `serverless.yml` for that stage).

---

## 3. Push code to trigger deploy

```powershell
cd D:\lamdahotelmangment
git add .
git commit -m "Trigger AWS deploy"
git push origin main
```

Watch progress: **GitHub → Actions** → latest **Deploy API to AWS Lambda** run.

On success, open the job **Summary** tab for the **HTTP API** URL, or run locally:

```bash
npx serverless info --stage prod --region YOUR_REGION
```

Test:

```bash
curl https://YOUR-API-ID.execute-api.REGION.amazonaws.com/health
```

---

## 4. Troubleshooting

| Problem | What to check |
|---------|----------------|
| Workflow does not start | Branch must be `main`; workflow file must exist on `main` |
| `Credentials could not be loaded` | `AWS_*` secrets missing or wrong |
| `Access Denied` on deploy | IAM policy too narrow |
| `/health` returns DB disconnected | `DB_*` secrets, RDS security groups, VPC on Lambda |
| Deploy works but API 502 | CloudWatch Logs for the Lambda function name `hotel-management-api-prod-api` |

---

## 5. Optional: deploy only when you want

To stop auto-deploy on every push, edit `.github/workflows/deploy.yml` and remove the `push:` trigger, keeping only `workflow_dispatch`.