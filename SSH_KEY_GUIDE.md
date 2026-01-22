# SSH Key Retrieval Guide

This guide explains how to retrieve SSH keys for connecting to the AWS EC2 bastion host.

## Quick Start

Run the helper script:
```bash
./get-ssh-key.sh
```

## Methods to Get SSH Keys

### 1. List EC2 Key Pairs (Check What Exists)

AWS EC2 stores key pair names, but **not the private keys**. Once a key pair is created, the private key is only available at creation time.

```bash
# List all key pairs in the region
aws ec2 describe-key-pairs --region me-central-1 --query "KeyPairs[*].[KeyName, KeyPairId]" --output table
```

**Note:** If you see a key pair name like `botbat-staging`, you still need the `.pem` file that was saved when the key was created.

### 2. AWS Systems Manager Parameter Store

If your team stored the SSH key in Parameter Store:

```bash
# Try common paths
aws ssm get-parameter --name "/botbat/ssh-key" --region me-central-1 --with-decryption --query "Parameter.Value" --output text > ~/.ssh/khairy-kp.pem

# List all parameters to find the right one
aws ssm describe-parameters --region me-central-1 --query "Parameters[*].Name" --output table
```

### 3. AWS Secrets Manager

If stored in Secrets Manager:

```bash
# Try common secret names
aws secretsmanager get-secret-value --secret-id "botbat-staging-ssh-key" --region me-central-1 --query "SecretString" --output text > ~/.ssh/khairy-kp.pem

# List all secrets
aws secretsmanager list-secrets --region me-central-1 --query "SecretList[*].Name" --output table
```

### 4. S3 Bucket

If stored in an S3 bucket:

```bash
aws s3 cp s3://your-bucket-name/ssh-keys/khairy-kp.pem ~/.ssh/khairy-kp.pem
chmod 600 ~/.ssh/khairy-kp.pem
```

### 5. Get from Team Member

Ask a team member who has access to:
- Password manager (1Password, LastPass, etc.)
- Secure file sharing service
- Company wiki/documentation

Once received, save it:
```bash
# Save to the expected location
cp /path/to/received-key.pem ~/.ssh/khairy-kp.pem
chmod 600 ~/.ssh/khairy-kp.pem
```

### 6. Create New Key Pair (Only if Instance Supports It)

**⚠️ Warning:** Only do this if:
- The EC2 instance doesn't have a key pair assigned yet, OR
- You plan to update the instance with the new key pair

```bash
# Create new key pair
aws ec2 create-key-pair \
    --key-name botbat-staging \
    --region me-central-1 \
    --query "KeyMaterial" \
    --output text > ~/.ssh/khairy-kp.pem

# Set correct permissions
chmod 600 ~/.ssh/khairy-kp.pem
```

**⚠️ IMPORTANT:** Save this key securely! AWS doesn't store the private key, so if you lose it, you'll need to create a new key pair.

### 7. Check Common Locations

Sometimes keys are stored in common locations:

```bash
# Check common locations
ls -la ~/.ssh/*.pem
ls -la ~/Downloads/*.pem
ls -la ~/Desktop/*.pem
find ~ -name "*.pem" -type f 2>/dev/null | head -20
```

## Setting Correct Permissions

After obtaining the key, always set correct permissions:

```bash
chmod 600 ~/.ssh/khairy-kp.pem
```

SSH requires strict permissions (owner read/write only) for security.

## Verify the Key Works

Test the key with your bastion host:

```bash
# Get bastion IP first
BASTION_IP=$(aws ec2 describe-instances \
    --region me-central-1 \
    --filters "Name=tag:Name,Values=botbat-staging-bastion" "Name=instance-state-name,Values=running" \
    --query "Reservations[0].Instances[0].PublicIpAddress" \
    --output text)

# Test SSH connection
ssh -i ~/.ssh/khairy-kp.pem ec2-user@$BASTION_IP
```

## Using the Key with connect-db.sh

Once you have the key:

```bash
# Use default location
./connect-db.sh

# Or specify custom path
./connect-db.sh ~/.ssh/khairy-kp.pem
```

## Troubleshooting

### "Permission denied (publickey)"
- Check file permissions: `chmod 600 ~/.ssh/khairy-kp.pem`
- Verify you're using the correct username (usually `ec2-user` or `ubuntu`)
- Ensure the key pair matches what's configured on the EC2 instance

### "Key file not found"
- Check the file path is correct
- Verify the file exists: `ls -la ~/.ssh/khairy-kp.pem`

### "Could not resolve hostname"
- Verify the bastion host is running
- Check your network connection
- Verify the bastion IP address is correct

