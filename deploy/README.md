# Vika — production deploy on cloud.ru VPS (85.208.87.252)

Sits next to Alex on the same host. Independent Postgres, separate compose stack, separate nginx server-block.

## One-time setup on the server

```bash
# As root
ssh root@85.208.87.252

# 1. Make sure docker + nginx + certbot are present (Alex already installed them; if not — see Alex deploy notes)
docker --version && nginx -v && certbot --version

# 2. Clone Vika
mkdir -p /opt/vika && cd /opt/vika
git clone https://github.com/<owner>/<repo>.git .   # or rsync from local
chown -R root:root /opt/vika

# 3. Production .env
cp .env.production.example .env
# Generate secrets:
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)" >> .env
echo "AUTH_SECRET=$(openssl rand -base64 32)" >> .env
echo "CRON_SECRET=$(openssl rand -hex 32)" >> .env
chmod 600 .env
nano .env   # double-check, fill missing fields

# 4. DNS: point consulting.renvix.net A → 85.208.87.252 in your registrar.
#    Wait until `dig +short consulting.renvix.net` returns 85.208.87.252.

# 5. Nginx server-block
cp deploy/nginx.consulting.conf /etc/nginx/sites-available/consulting.renvix.net
ln -sf ../sites-available/consulting.renvix.net /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx

# 6. TLS via certbot
certbot --nginx -d consulting.renvix.net --redirect --agree-tos --no-eff-email -m sentisie0000@gmail.com

# 7. First build + DB push + seed
cd /opt/vika
./scripts/deploy.sh

# 8. Cron jobs (subscription / bookings / email sequences)
envsubst < deploy/vika-cron > /etc/cron.d/vika-cron
chmod 644 /etc/cron.d/vika-cron
service cron reload

# 9. ЮKassa webhook URL
#    In ЮKassa dashboard → Notifications → set:
#       https://consulting.renvix.net/api/yookassa/webhook
#    Activate events: payment.succeeded, payment.canceled, refund.succeeded
```

## Subsequent deploys
```bash
ssh root@85.208.87.252
cd /opt/vika
./scripts/deploy.sh
```

## Inspect / debug
```bash
docker compose -f docker-compose.prod.yml logs -f app
docker compose -f docker-compose.prod.yml logs -f postgres
docker compose -f docker-compose.prod.yml ps

# Direct DB shell
docker compose -f docker-compose.prod.yml exec postgres psql -U vika -d vika

# Manual cron trigger
curl -H "Authorization: Bearer $(grep ^CRON_SECRET /opt/vika/.env | cut -d= -f2)" \
    https://consulting.renvix.net/api/cron/subscription-charge

# Restore DB from backup
docker compose -f docker-compose.prod.yml exec postgres pg_restore -U vika -d vika -c /backups/vika-YYYYMMDD.dump
```

## Rollback
```bash
cd /opt/vika
git log --oneline -10           # find the previous commit
git reset --hard <sha>
docker compose -f docker-compose.prod.yml up -d --build
```

## Secrets layout
- `.env` is the **only** secret file on the host (chmod 600). Never committed to git.
- ЮKassa keys are sandbox-test for now (shared with Alex). Switch to live keys when going prod and update webhook URL in ЮKassa dashboard.
- Resend API key works in test mode — verifies sending domain via DKIM/SPF/DMARC at https://resend.com/domains. Until verified, mail is sent from `onboarding@resend.dev` and goes only to the account-owner address (sentisie0000@gmail.com).
