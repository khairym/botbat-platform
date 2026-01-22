#!/bin/bash

# Script to help retrieve SSH keys for AWS EC2 bastion host
# Usage: ./get-ssh-key.sh

set -e

REGION="me-central-1"
BASTION_INSTANCE_NAME="botbat-staging-bastion"
KEY_NAME_PATTERN="botbat-staging"
SSH_KEY_DIR="$HOME/.ssh"
TARGET_KEY="$SSH_KEY_DIR/botbat-staging.pem"

echo "🔍 Searching for SSH keys..."
echo ""

# Check if key already exists locally
if [ -f "$TARGET_KEY" ]; then
    echo "✅ Found existing SSH key at: $TARGET_KEY"
    ls -lh "$TARGET_KEY"
    echo ""
    read -p "Use this key? (y/n) " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "✅ Using existing key: $TARGET_KEY"
        exit 0
    fi
fi

echo "📋 Available options to get SSH keys:"
echo ""
echo "1. List EC2 Key Pairs in AWS (to see what keys exist)"
echo "2. Check AWS Systems Manager Parameter Store"
echo "3. Check AWS Secrets Manager"
echo "4. Download from S3 bucket (if stored there)"
echo "5. Get from team member / password manager"
echo "6. Create new key pair (for new instances only)"
echo ""

read -p "Select option (1-6): " option

case $option in
    1)
        echo ""
        echo "🔑 Listing EC2 Key Pairs in region $REGION..."
        aws ec2 describe-key-pairs --region "$REGION" --query "KeyPairs[*].[KeyName, KeyPairId, KeyFingerprint]" --output table
        
        echo ""
        read -p "Enter key pair name to download (or press Enter to skip): " key_name
        if [ -n "$key_name" ]; then
            echo "⚠️  Note: AWS EC2 does not allow downloading existing private keys for security reasons."
            echo "   If you created the key pair, the private key was only available at creation time."
            echo "   You'll need to:"
            echo "   - Get it from where it was originally saved"
            echo "   - Or create a new key pair and update the EC2 instance"
        fi
        ;;
    
    2)
        echo ""
        echo "🔍 Checking AWS Systems Manager Parameter Store..."
        echo "Searching for parameters matching: /botbat/ssh-key, /botbat/staging/ssh-key, /ssh-keys/*"
        echo ""
        
        # Try common parameter store paths
        PARAMS=(
            "/botbat/ssh-key"
            "/botbat/staging/ssh-key"
            "/botbat/$BASTION_INSTANCE_NAME/ssh-key"
            "/ssh-keys/botbat-staging"
        )
        
        for param in "${PARAMS[@]}"; do
            if aws ssm get-parameter --name "$param" --region "$REGION" --with-decryption --query "Parameter.Value" --output text 2>/dev/null > "$TARGET_KEY.tmp"; then
                echo "✅ Found key in Parameter Store: $param"
                mkdir -p "$SSH_KEY_DIR"
                chmod 700 "$SSH_KEY_DIR" 2>/dev/null || true
                mv "$TARGET_KEY.tmp" "$TARGET_KEY"
                chmod 600 "$TARGET_KEY"
                # Validate key
                if ssh-keygen -y -f "$TARGET_KEY" > /dev/null 2>&1; then
                    echo "✅ Key saved and validated: $TARGET_KEY"
                else
                    echo "⚠️  Key saved but validation failed: $TARGET_KEY"
                fi
                exit 0
            fi
        done
        
        echo "❌ Key not found in Parameter Store."
        echo "   Try listing all parameters:"
        echo "   aws ssm describe-parameters --region $REGION --query 'Parameters[*].Name' --output table"
        ;;
    
    3)
        echo ""
        echo "🔍 Checking AWS Secrets Manager..."
        echo "Searching for secrets matching: botbat-staging-ssh-key, botbat-ssh-key"
        echo ""
        
        # Try common secret names
        SECRETS=(
            "botbat-staging-ssh-key"
            "botbat-ssh-key"
            "botbat/$BASTION_INSTANCE_NAME/ssh-key"
        )
        
        for secret in "${SECRETS[@]}"; do
            if aws secretsmanager get-secret-value --secret-id "$secret" --region "$REGION" --query "SecretString" --output text 2>/dev/null > "$TARGET_KEY.tmp"; then
                echo "✅ Found key in Secrets Manager: $secret"
                mkdir -p "$SSH_KEY_DIR"
                chmod 700 "$SSH_KEY_DIR" 2>/dev/null || true
                mv "$TARGET_KEY.tmp" "$TARGET_KEY"
                chmod 600 "$TARGET_KEY"
                # Validate key
                if ssh-keygen -y -f "$TARGET_KEY" > /dev/null 2>&1; then
                    echo "✅ Key saved and validated: $TARGET_KEY"
                else
                    echo "⚠️  Key saved but validation failed: $TARGET_KEY"
                fi
                exit 0
            fi
        done
        
        echo "❌ Key not found in Secrets Manager."
        echo "   Try listing all secrets:"
        echo "   aws secretsmanager list-secrets --region $REGION --query 'SecretList[*].Name' --output table"
        ;;
    
    4)
        echo ""
        echo "🔍 Checking S3 buckets for SSH keys..."
        echo "Please enter the S3 bucket name and path:"
        read -p "S3 bucket name: " s3_bucket
        read -p "S3 key path (e.g., ssh-keys/botbat-staging.pem): " s3_key
        
        if aws s3 cp "s3://$s3_bucket/$s3_key" "$TARGET_KEY" --region "$REGION" 2>/dev/null; then
            # Ensure .ssh directory has correct permissions
            mkdir -p "$SSH_KEY_DIR"
            chmod 700 "$SSH_KEY_DIR" 2>/dev/null || true
            chmod 600 "$TARGET_KEY"
            echo "✅ Key downloaded to: $TARGET_KEY"
        else
            echo "❌ Failed to download from S3. Check bucket name, path, and permissions."
        fi
        ;;
    
    5)
        echo ""
        echo "📝 To get the SSH key from a team member:"
        echo "   1. Ask them to securely share the .pem file"
        echo "   2. Save it to: $TARGET_KEY"
        echo "   3. Set permissions: chmod 600 $TARGET_KEY"
        echo ""
        read -p "Press Enter after you've saved the key to continue..."
        if [ -f "$TARGET_KEY" ]; then
            # Ensure .ssh directory has correct permissions
            mkdir -p "$SSH_KEY_DIR"
            chmod 700 "$SSH_KEY_DIR" 2>/dev/null || true
            chmod 600 "$TARGET_KEY"
            # Validate key
            if ssh-keygen -y -f "$TARGET_KEY" > /dev/null 2>&1; then
                echo "✅ Key file found, validated, and permissions set!"
            else
                echo "⚠️  Key file found but validation failed. Permissions set to 600."
            fi
        else
            echo "❌ Key file not found at: $TARGET_KEY"
        fi
        ;;
    
    6)
        echo ""
        echo "⚠️  Creating a NEW key pair will generate a new key."
        echo "   If the EC2 instance already uses an existing key, you'll need to update it."
        echo ""
        read -p "Create new key pair '$KEY_NAME_PATTERN'? (y/n) " -n 1 -r
        echo ""
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo "🔑 Creating new key pair..."
            mkdir -p "$SSH_KEY_DIR"
            chmod 700 "$SSH_KEY_DIR" 2>/dev/null || true
            aws ec2 create-key-pair \
                --key-name "$KEY_NAME_PATTERN" \
                --region "$REGION" \
                --query "KeyMaterial" \
                --output text > "$TARGET_KEY"
            
            chmod 600 "$TARGET_KEY"
            # Validate the created key
            if ssh-keygen -y -f "$TARGET_KEY" > /dev/null 2>&1; then
                echo "✅ New key pair created, validated, and saved to: $TARGET_KEY"
            else
                echo "✅ New key pair created and saved to: $TARGET_KEY (validation skipped)"
            fi
            echo "⚠️  IMPORTANT: Save this key in a secure location (password manager, etc.)"
            echo "   You won't be able to download it again from AWS!"
        fi
        ;;
    
    *)
        echo "❌ Invalid option"
        exit 1
        ;;
esac

echo ""
echo "📝 Summary:"
echo "   Target location: $TARGET_KEY"
echo "   Required permissions: chmod 600 $TARGET_KEY"
echo ""
echo "💡 Once you have the key, you can use it with:"
echo "   ./connect-db.sh $TARGET_KEY"

