#!/bin/bash

# Script to fix SSH key permissions
# Usage: ./fix-ssh-permissions.sh [key-path]

set -e

KEY_PATH=${1:-~/.ssh/khairy-kp.pem}

echo "🔧 Fixing SSH key permissions for: $KEY_PATH"
echo ""

# Check if key exists
if [ ! -f "$KEY_PATH" ]; then
    echo "❌ Error: SSH key not found at: $KEY_PATH"
    exit 1
fi

# Get absolute path
KEY_PATH=$(readlink -f "$KEY_PATH" 2>/dev/null || echo "$KEY_PATH")
SSH_DIR=$(dirname "$KEY_PATH")

echo "📁 SSH directory: $SSH_DIR"
echo "🔑 Key file: $KEY_PATH"
echo ""

# Fix .ssh directory permissions (700 = drwx------)
if [ -d "$SSH_DIR" ]; then
    echo "🔧 Fixing .ssh directory permissions..."
    chmod 700 "$SSH_DIR"
    echo "✅ Directory permissions set to 700 (drwx------)"
else
    echo "⚠️  Warning: SSH directory does not exist, creating it..."
    mkdir -p "$SSH_DIR"
    chmod 700 "$SSH_DIR"
    echo "✅ SSH directory created with permissions 700"
fi

# Fix key file permissions (600 = -rw-------)
echo "🔧 Fixing SSH key file permissions..."
chmod 600 "$KEY_PATH"
echo "✅ Key file permissions set to 600 (-rw-------)"

# Verify permissions
echo ""
echo "📊 Current permissions:"
ls -ld "$SSH_DIR"
ls -l "$KEY_PATH"

# Validate key file
echo ""
echo "🔍 Validating SSH key file..."
if ssh-keygen -y -f "$KEY_PATH" > /dev/null 2>&1; then
    echo "✅ SSH key file is valid"
    
    # Show public key fingerprint
    echo ""
    echo "🔐 Public key fingerprint:"
    ssh-keygen -lf "$KEY_PATH"
else
    echo "❌ Error: SSH key file appears to be invalid or corrupted"
    echo "   Please verify the key file is complete and not corrupted"
    exit 1
fi

echo ""
echo "✅ All permissions fixed successfully!"
echo ""
echo "💡 You can now test the connection with:"
echo "   ssh -i $KEY_PATH ec2-user@<bastion-ip>"
echo ""
echo "⚠️  If you still get 'Permission denied', the key may not match the EC2 instance."
echo "   Check that:"
echo "   1. The key pair name matches what's configured on the EC2 instance"
echo "   2. You're using the correct username (ec2-user, ubuntu, admin, etc.)"
echo "   3. The EC2 instance has the correct key pair associated"

