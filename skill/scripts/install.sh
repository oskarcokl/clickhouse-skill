#!/bin/bash

# Install script for clickhouse-skill binary
# Downloads the latest release from GitHub Releases

set -e

REPO="oskar/clickhouse-skill"
BINARY_NAME="clickhouse-skill"

# Detect OS and architecture
OS=$(uname -s | tr '[:upper:]' '[:lower:]')
ARCH=$(uname -m)

# Map architecture
case "$ARCH" in
  x86_64)
    ARCH="amd64"
    ;;
  arm64|aarch64)
    ARCH="arm64"
    ;;
  *)
    echo "Error: Unsupported architecture: $ARCH"
    exit 1
    ;;
esac

# Map OS
case "$OS" in
  linux)
    OS_NAME="linux"
    ;;
  darwin)
    OS_NAME="darwin"
    ;;
  *)
    echo "Error: Unsupported OS: $OS"
    exit 1
    ;;
esac

# Construct artifact name
ARTIFACT_NAME="${BINARY_NAME}-${OS_NAME}-${ARCH}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
TARGET_PATH="${SKILL_DIR}/${BINARY_NAME}"

# Get latest release tag
echo "Fetching latest release..."
LATEST_TAG=$(curl -s "https://api.github.com/repos/${REPO}/releases/latest" | grep '"tag_name":' | sed -E 's/.*"([^"]+)".*/\1/')

if [ -z "$LATEST_TAG" ]; then
  echo "Error: Could not fetch latest release tag"
  exit 1
fi

echo "Latest release: $LATEST_TAG"

# Construct download URL
DOWNLOAD_URL="https://github.com/${REPO}/releases/download/${LATEST_TAG}/${ARTIFACT_NAME}"

echo "Downloading ${ARTIFACT_NAME}..."
curl -L -o "$TARGET_PATH" "$DOWNLOAD_URL"

if [ $? -ne 0 ]; then
  echo "Error: Download failed"
  exit 1
fi

# Make executable
chmod +x "$TARGET_PATH"

echo "✓ Installed ${BINARY_NAME} to ${TARGET_PATH}"
echo "  Run './${BINARY_NAME} auth' to set up credentials"
