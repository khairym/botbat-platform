# SSM Session Manager Setup Guide

This guide explains how to connect to your RDS database through a bastion host using AWS Systems Manager (SSM) Session Manager instead of SSH.

## Why Use SSM Session Manager?

✅ **More Secure**: No SSH keys to manage  
✅ **No Open Ports**: No need for SSH port (22) to be open  
✅ **Audit Trail**: All sessions are logged in CloudTrail  
✅ **IAM-Based**: Uses IAM roles and policies for access control  
✅ **Centralized**: Managed by AWS, no key distribution needed

## Prerequisites

### 1. SSM Agent on Bastion Instance

The bastion EC2 instance must have SSM Agent installed and running.

**Check if SSM Agent is installed:**
```bash
# On the instance
sudo systemctl status amazon-ssm-agent

# From AWS CLI
aws ssm describe-instance-information \
    --region me-central-1 \
    --filters "Key=InstanceIds,Values=i-xxxxxxxxx" \
    --query "InstanceInformationList[0].PingStatus" \
    --output text
```

**Install SSM Agent (if needed):**
- **Amazon Linux 2 / RHEL / CentOS:**
  ```bash
  sudo yum install -y amazon-ssm-agent
  sudo systemctl enable amazon-ssm-agent
  sudo systemctl start amazon-ssm-agent
  ```

- **Ubuntu / Debian:**
  ```bash
  sudo snap install amazon-ssm-agent --classic
  sudo snap start amazon-ssm-agent
  ```

### 2. IAM Role for EC2 Instance

The bastion instance **must** have an IAM role attached with SSM permissions.

**Required IAM Policy:**
Attach the managed policy: `AmazonSSMManagedInstanceCore`

**Or create a custom policy:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ssmmessages:CreateControlChannel",
        "ssmmessages:CreateDataChannel",
        "ssmmessages:OpenControlChannel",
        "ssmmessages:OpenDataChannel"
      ],
      "Resource": "*"
    }
  ]
}
```

**Attach role to instance:**
```bash
aws ec2 associate-iam-instance-profile \
    --instance-id i-xxxxxxxxx \
    --iam-instance-profile Name=ssm-instance-profile \
    --region me-central-1
```

### 3. IAM Permissions for Your User/Role

> **Note:** If you're using the root AWS account, you already have full permissions and can skip this step. However, the EC2 instance still needs the IAM role mentioned in step 2.

Your AWS user/role needs permissions to start SSM sessions:

**Required IAM Policy:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ssm:StartSession"
      ],
      "Resource": [
        "arn:aws:ec2:me-central-1:*:instance/*",
        "arn:aws:ssm:me-central-1:*:document/AWS-StartPortForwardingSessionToRemoteHost"
      ],
      "Condition": {
        "StringEquals": {
          "ssm:resourceTag/Environment": "staging"
        }
      }
    },
    {
      "Effect": "Allow",
      "Action": [
        "ssm:TerminateSession",
        "ssm:DescribeSessions",
        "ssm:GetConnectionStatus"
      ],
      "Resource": "*"
    }
  ]
}
```

**Or use the managed policy (if you have admin access):**
- `AmazonSSMFullAccess` (too broad, not recommended)
- Create custom policy with only needed permissions (recommended)

### 4. Network Connectivity

The bastion instance needs outbound internet access to reach SSM endpoints:

- **Port 443 (HTTPS)** to:
  - `ssm.me-central-1.amazonaws.com`
  - `ssmmessages.me-central-1.amazonaws.com`
  - `ec2messages.me-central-1.amazonaws.com`

If using VPC endpoints:
- `com.amazonaws.me-central-1.ssm`
- `com.amazonaws.me-central-1.ssmmessages`
- `com.amazonaws.me-central-1.ec2messages`

## Usage

### Quick Start

```bash
# Use the SSM-based script
./connect-db-ssm.sh

# With custom local port
./connect-db-ssm.sh 5433

# With custom bastion instance name
./connect-db-ssm.sh 5433 "my-bastion-instance"
```

### Manual SSM Port Forwarding

If you want to do it manually:

```bash
# Get instance ID
INSTANCE_ID=$(aws ec2 describe-instances \
    --region me-central-1 \
    --filters "Name=tag:Name,Values=botbat-staging-bastion" "Name=instance-state-name,Values=running" \
    --query "Reservations[0].Instances[0].InstanceId" \
    --output text)

# Start port forwarding session
aws ssm start-session \
    --target $INSTANCE_ID \
    --region me-central-1 \
    --document-name "AWS-StartPortForwardingSessionToRemoteHost" \
    --parameters '{"host":["your-rds-endpoint.region.rds.amazonaws.com"],"portNumber":["5432"],"localPortNumber":["5433"]}'
```

## Troubleshooting

### "SSM Agent is not available"

**Check 1: SSM Agent Status**
```bash
aws ssm describe-instance-information \
    --region me-central-1 \
    --filters "Key=InstanceIds,Values=i-xxxxxxxxx"
```

If no results:
- SSM Agent is not installed
- SSM Agent is not running
- Instance doesn't have IAM role with SSM permissions

**Check 2: IAM Role**
```bash
aws ec2 describe-instances \
    --instance-ids i-xxxxxxxxx \
    --region me-central-1 \
    --query "Reservations[0].Instances[0].IamInstanceProfile"
```

**Check 3: SSM Agent Logs (on the instance)**
```bash
sudo tail -f /var/log/amazon/ssm/amazon-ssm-agent.log
```

### "AccessDeniedException" when starting session

Your IAM user/role doesn't have `ssm:StartSession` permission.

**Solutions:**
1. Add the IAM policy shown in prerequisites
2. Check if there are resource-based conditions (tags, etc.)
3. Verify the instance ID is correct

### Port forwarding fails

**Check 1: RDS Endpoint Reachable**
From the bastion instance, verify you can reach RDS:
```bash
# This should work when connected via SSM
telnet your-rds-endpoint.region.rds.amazonaws.com 5432
```

**Check 2: Security Groups**
Ensure the bastion instance's security group allows outbound to RDS security group on port 5432.

**Check 3: Local Port Already in Use**
```bash
# Check if port is already in use
lsof -i :5433
# Or
netstat -an | grep 5433
```

## Comparison: SSH vs SSM

| Feature | SSH | SSM Session Manager |
|---------|-----|---------------------|
| Keys Required | ✅ Yes (SSH keys) | ❌ No |
| Port Open | ✅ Port 22 | ❌ No ports |
| Audit Trail | ⚠️ Limited | ✅ CloudTrail logs |
| Access Control | Keys + Security Groups | IAM policies |
| Setup Complexity | Medium | Low (once configured) |
| Network Requirements | Inbound port 22 | Outbound HTTPS only |
| Cost | Free | Free |

## Migration from SSH to SSM

1. **Install and configure SSM Agent** on bastion instance
2. **Attach IAM role** with SSM permissions to instance
3. **Add IAM permissions** for users to start sessions
4. **Test connection** using `connect-db-ssm.sh`
5. **Remove SSH access** from security groups (optional, for security)

## Additional Resources

- [AWS SSM Session Manager Documentation](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html)
- [SSM Agent Installation Guide](https://docs.aws.amazon.com/systems-manager/latest/userguide/ssm-agent.html)
- [Port Forwarding with Session Manager](https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-working-with-sessions-start.html#sessions-start-port-forwarding)

