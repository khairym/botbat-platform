# RDS Database Connection Scripts

Scripts to connect to RDS database through a bastion host.

## Quick Start

### Option 1: Using SSM Session Manager (Recommended) ✨

**No SSH keys required!**

```bash
./connect-db-ssm.sh
```

**Requirements:**
- SSM Agent installed on bastion instance
- IAM role with SSM permissions attached to instance
- Your AWS user has `ssm:StartSession` permission (root users have this by default)

See [SSM_SETUP_GUIDE.md](./SSM_SETUP_GUIDE.md) for detailed setup instructions.

### Option 2: Using SSH

**Requires SSH key file**

```bash
./connect-db.sh
```

**Or specify custom key:**
```bash
./connect-db.sh ~/.ssh/khairy-kp.pem
```

See [SSH_KEY_GUIDE.md](./SSH_KEY_GUIDE.md) for getting SSH keys.

## Available Scripts

| Script | Purpose | Method |
|--------|---------|--------|
| `connect-db-ssm.sh` | Connect via SSM Session Manager | SSM Port Forwarding |
| `connect-db.sh` | Connect via SSH tunnel | SSH Port Forwarding |
| `get-ssh-key.sh` | Help retrieve SSH keys | Helper script |
| `fix-ssh-permissions.sh` | Fix SSH key permissions | Helper script |

## What Each Script Does

1. **Fetches RDS endpoint** from AWS
2. **Generates RDS auth token** (cached in `.rds-auth-token`)
3. **Finds bastion host** (by name tag)
4. **Establishes port forwarding** (SSH or SSM)
5. **Provides connection details** for your database client

## Connection Details

After running the script, connect to:
- **Host:** `localhost`
- **Port:** `5433` (default, configurable)
- **Username:** `postgres`
- **Password:** Use the generated RDS auth token

## Configuration

Edit the scripts to change:
- `REGION` - AWS region (default: `me-central-1`)
- `DB_INSTANCE_ID` - RDS instance identifier
- `DB_USERNAME` - Database username
- `BASTION_INSTANCE_NAME` - Bastion instance name tag
- `LOCAL_PORT` - Local port for forwarding (default: `5433`)

## Troubleshooting

### SSM Connection Issues
- See [SSM_SETUP_GUIDE.md](./SSM_SETUP_GUIDE.md) - Troubleshooting section

### SSH Connection Issues
- See [SSH_KEY_GUIDE.md](./SSH_KEY_GUIDE.md) - Troubleshooting section
- Run `./fix-ssh-permissions.sh` to fix permissions

### Common Issues

**"Permission denied" (SSH)**
- Check SSH key permissions: `chmod 600 ~/.ssh/key.pem`
- Verify key matches EC2 instance key pair
- Try different usernames (ec2-user, ubuntu, admin)

**"SSM Agent not available"**
- Verify SSM Agent is installed and running
- Check IAM role is attached to instance
- Verify network connectivity to SSM endpoints

**"Could not retrieve RDS endpoint"**
- Check AWS credentials are configured
- Verify DB instance identifier is correct
- Check region matches your RDS instance

## Security Notes

- RDS auth tokens expire after ~15 minutes
- Token file (`.rds-auth-token`) is gitignored
- SSM sessions are logged in CloudTrail
- SSH keys should have 600 permissions
- `.ssh` directory should have 700 permissions

## Examples

### Connect with SSM (default port)
```bash
./connect-db-ssm.sh
```

### Connect with SSM (custom port)
```bash
./connect-db-ssm.sh 5434
```

### Connect with SSH (default key)
```bash
./connect-db.sh
```

### Connect with SSH (custom key and port)
```bash
./connect-db.sh ~/.ssh/my-key.pem 5434
```

## Related Documentation

- [SSM_SETUP_GUIDE.md](./SSM_SETUP_GUIDE.md) - Complete SSM setup guide
- [SSH_KEY_GUIDE.md](./SSH_KEY_GUIDE.md) - How to get and manage SSH keys

