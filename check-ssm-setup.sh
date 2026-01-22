#!/bin/bash

# Script to check SSM setup for RDS connection
# Usage: ./check-ssm-setup.sh [bastion-instance-name]

set -e

REGION="me-central-1"
BASTION_INSTANCE_NAME=${1:-"botbat-staging-bastion"}

echo "🔍 Checking SSM setup for bastion: $BASTION_INSTANCE_NAME"
echo ""

# Get bastion instance ID
echo "1️⃣ Finding bastion instance..."
BASTION_INSTANCE_ID=$(aws ec2 describe-instances \
    --region "$REGION" \
    --filters "Name=tag:Name,Values=$BASTION_INSTANCE_NAME" "Name=instance-state-name,Values=running" \
    --query "Reservations[0].Instances[0].InstanceId" \
    --output text 2>/dev/null || echo "None")

if [ -z "$BASTION_INSTANCE_ID" ] || [ "$BASTION_INSTANCE_ID" == "None" ]; then
    echo "❌ Error: Could not find running bastion instance: $BASTION_INSTANCE_NAME"
    exit 1
fi

echo "✅ Instance ID: $BASTION_INSTANCE_ID"
echo ""

# Check IAM role
echo "2️⃣ Checking IAM role on instance..."
IAM_ROLE=$(aws ec2 describe-instances \
    --instance-ids "$BASTION_INSTANCE_ID" \
    --region "$REGION" \
    --query "Reservations[0].Instances[0].IamInstanceProfile.Arn" \
    --output text 2>/dev/null || echo "None")

if [ -z "$IAM_ROLE" ] || [ "$IAM_ROLE" == "None" ]; then
    echo "❌ No IAM role attached to instance"
    echo ""
    echo "   Fix: Attach an IAM role with SSM permissions:"
    echo "   aws ec2 associate-iam-instance-profile \\"
    echo "       --instance-id $BASTION_INSTANCE_ID \\"
    echo "       --iam-instance-profile Name=your-ssm-profile \\"
    echo "       --region $REGION"
    echo ""
    echo "   The role needs the managed policy: AmazonSSMManagedInstanceCore"
else
    echo "✅ IAM role attached: $IAM_ROLE"
fi
echo ""

# Check SSM agent status
echo "3️⃣ Checking SSM Agent status..."
SSM_INFO=$(aws ssm describe-instance-information \
    --region "$REGION" \
    --filters "Key=InstanceIds,Values=$BASTION_INSTANCE_ID" \
    --query "InstanceInformationList[0]" \
    --output json 2>/dev/null || echo "{}")

if [ "$SSM_INFO" == "{}" ] || [ -z "$SSM_INFO" ]; then
    echo "❌ SSM Agent not registered or not available"
    echo ""
    echo "   Possible issues:"
    echo "   1. SSM Agent is not installed on the instance"
    echo "   2. SSM Agent is not running"
    echo "   3. Instance doesn't have IAM role with SSM permissions"
    echo "   4. Instance can't reach SSM endpoints (network issue)"
    echo ""
    echo "   To check on the instance:"
    echo "   sudo systemctl status amazon-ssm-agent"
else
    PING_STATUS=$(echo "$SSM_INFO" | jq -r '.PingStatus // "Unknown"')
    LAST_PING=$(echo "$SSM_INFO" | jq -r '.LastPingDateTime // "Unknown"')
    
    if [ "$PING_STATUS" == "Online" ]; then
        echo "✅ SSM Agent is Online"
        echo "   Last ping: $LAST_PING"
    else
        echo "⚠️  SSM Agent status: $PING_STATUS"
        echo "   Last ping: $LAST_PING"
        echo ""
        if [ "$PING_STATUS" == "Unknown" ] || [ "$PING_STATUS" == "null" ]; then
            echo "   Instance may not be registered with SSM yet"
        fi
    fi
fi
echo ""

# Check user permissions (for non-root users)
echo "4️⃣ Checking your AWS user permissions..."
CURRENT_USER=$(aws sts get-caller-identity --query "Arn" --output text 2>/dev/null || echo "Unknown")

if echo "$CURRENT_USER" | grep -q "root"; then
    echo "✅ You're using the root account - full permissions available"
else
    echo "ℹ️  Current user: $CURRENT_USER"
    echo ""
    echo "   Testing SSM StartSession permission..."
    if aws ssm describe-instance-information \
        --region "$REGION" \
        --max-results 1 \
        --query "InstanceInformationList[0].InstanceId" \
        --output text > /dev/null 2>&1; then
        echo "✅ Can query SSM instances"
        echo ""
        echo "   To test StartSession, try:"
        echo "   ./connect-db-ssm.sh"
    else
        echo "⚠️  May not have SSM permissions"
        echo "   Ensure your IAM user/role has:"
        echo "   - ssm:StartSession"
        echo "   - ssm:DescribeInstanceInformation"
    fi
fi
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📋 Summary"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [ "$SSM_INFO" != "{}" ] && echo "$SSM_INFO" | jq -e '.PingStatus == "Online"' > /dev/null 2>&1; then
    if [ "$IAM_ROLE" != "None" ]; then
        echo "✅ Setup looks good! You should be able to connect."
        echo ""
        echo "   Try running:"
        echo "   ./connect-db-ssm.sh"
    else
        echo "⚠️  SSM Agent is online, but no IAM role detected"
        echo "   The instance may still work if it has permissions via other means"
    fi
else
    echo "❌ Setup incomplete. Please fix the issues above."
fi

