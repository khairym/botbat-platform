#!/bin/bash

# Script to connect to RDS database via SSM Session Manager port forwarding through bastion host
# Usage: ./connect-db-ssm.sh [local-port] [bastion-instance-name]
# 
# Requirements:
# - Bastion EC2 instance must have SSM Agent installed and running
# - Instance must have an IAM role with SSM permissions attached
# - Your AWS credentials must have ssm:StartSession permission (root users have this by default)

set -e  # Exit on error

# Configuration
REGION="me-central-1"
DB_INSTANCE_ID="botbat-staging-db-instance-1"
DB_USERNAME="postgres"
LOCAL_PORT=${1:-5433}  # Default to 5433 to avoid conflict with local Postgres
BASTION_INSTANCE_NAME=${2:-"botbat-staging-bastion"}

echo "🔍 Fetching RDS database information..."
DB_HOST=$(aws rds describe-db-instances \
    --db-instance-identifier "$DB_INSTANCE_ID" \
    --region "$REGION" \
    --query "DBInstances[0].[Endpoint.Address]" \
    --output text)

DB_PORT=$(aws rds describe-db-instances \
    --db-instance-identifier "$DB_INSTANCE_ID" \
    --region "$REGION" \
    --query "DBInstances[0].[Endpoint.Port]" \
    --output text)

if [ -z "$DB_HOST" ] || [ "$DB_HOST" == "None" ]; then
    echo "❌ Error: Could not retrieve RDS endpoint. Please check your AWS credentials and DB instance identifier."
    exit 1
fi

echo "✅ Database endpoint: $DB_HOST:$DB_PORT"

echo ""
TOKEN_FILE=".rds-auth-token"

# Check if token file exists
if [ -f "$TOKEN_FILE" ]; then
    echo "📄 Found existing token file: $TOKEN_FILE"
    DB_TOKEN=$(cat "$TOKEN_FILE")
    if [ -z "$DB_TOKEN" ]; then
        echo "⚠️  Token file is empty, generating new token..."
        rm -f "$TOKEN_FILE"
        DB_TOKEN=$(aws rds generate-db-auth-token \
            --hostname "$DB_HOST" \
            --port "$DB_PORT" \
            --region "$REGION" \
            --username "$DB_USERNAME" \
            --output text)
        echo "$DB_TOKEN" > "$TOKEN_FILE"
        chmod 600 "$TOKEN_FILE"
        echo "✅ Auth token generated and saved to $TOKEN_FILE"
    else
        echo "✅ Using existing token from $TOKEN_FILE"
    fi
else
    echo "🔑 Generating new RDS auth token..."
    DB_TOKEN=$(aws rds generate-db-auth-token \
        --hostname "$DB_HOST" \
        --port "$DB_PORT" \
        --region "$REGION" \
        --username "$DB_USERNAME" \
        --output text)
    
    if [ -z "$DB_TOKEN" ]; then
        echo "❌ Error: Could not generate DB auth token."
        exit 1
    fi
    
    echo "$DB_TOKEN" > "$TOKEN_FILE"
    chmod 600 "$TOKEN_FILE"
    echo "✅ Auth token generated and saved to $TOKEN_FILE"
fi

echo "   Token (first 50 chars): ${DB_TOKEN:0:50}..."
echo ""

# Get bastion host instance ID
echo "🔍 Finding bastion host instance..."
BASTION_INSTANCE_ID=$(aws ec2 describe-instances \
    --region "$REGION" \
    --filters "Name=tag:Name,Values=$BASTION_INSTANCE_NAME" "Name=instance-state-name,Values=running" \
    --query "Reservations[0].Instances[0].InstanceId" \
    --output text)

if [ -z "$BASTION_INSTANCE_ID" ] || [ "$BASTION_INSTANCE_ID" == "None" ]; then
    echo "❌ Error: Could not find running bastion host with name '$BASTION_INSTANCE_NAME'"
    echo "   Please check:"
    echo "   1. The instance name tag is correct"
    echo "   2. The instance is running"
    echo "   3. You have permissions to describe EC2 instances"
    exit 1
fi

echo "✅ Bastion instance ID: $BASTION_INSTANCE_ID"

# Check if SSM agent is available on the instance
echo "🔍 Checking SSM agent status..."
SSM_STATUS=$(aws ssm describe-instance-information \
    --region "$REGION" \
    --filters "Key=InstanceIds,Values=$BASTION_INSTANCE_ID" \
    --query "InstanceInformationList[0].PingStatus" \
    --output text 2>/dev/null || echo "None")

if [ -z "$SSM_STATUS" ] || [ "$SSM_STATUS" == "None" ]; then
    echo "❌ Error: SSM Agent is not available on the instance or instance is not registered with SSM"
    echo ""
    echo "   Please ensure:"
    echo "   1. SSM Agent is installed and running on the instance"
    echo "   2. The instance has an IAM role with SSM permissions attached"
    echo "   3. The instance has outbound internet access to reach SSM endpoints"
    echo ""
    echo "   Required IAM policy for the instance role:"
    echo "   - AmazonSSMManagedInstanceCore (managed policy)"
    exit 1
fi

if [ "$SSM_STATUS" != "Online" ]; then
    echo "⚠️  Warning: SSM Agent status is '$SSM_STATUS' (expected 'Online')"
    echo "   Attempting to continue anyway..."
else
    echo "✅ SSM Agent is Online"
fi

echo ""
echo "🚀 Establishing SSM Session Manager port forwarding..."
echo "   Local port: $LOCAL_PORT"
echo "   Remote endpoint: $DB_HOST:$DB_PORT"
echo "   Bastion instance: $BASTION_INSTANCE_ID"
echo ""
echo "💡 You can now connect to the database using:"
echo "   Host: localhost"
echo "   Port: $LOCAL_PORT"
echo "   Username: $DB_USERNAME"
echo "   Password: $DB_TOKEN"
echo ""
echo "⚠️  Press Ctrl+C to close the session when done."
echo ""

# Establish SSM port forwarding session
# This uses the AWS-StartPortForwardingSessionToRemoteHost document
aws ssm start-session \
    --target "$BASTION_INSTANCE_ID" \
    --region "$REGION" \
    --document-name "AWS-StartPortForwardingSessionToRemoteHost" \
    --parameters "{\"host\":[\"$DB_HOST\"],\"portNumber\":[\"$DB_PORT\"],\"localPortNumber\":[\"$LOCAL_PORT\"]}"

