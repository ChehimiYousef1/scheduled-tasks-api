#!/bin/bash

# ═══════════════════════════════════════════════════════════════════
#  Scheduled Tasks Management API — Setup & Launch Script
#  Author: Youssef El Chehimi
# ═══════════════════════════════════════════════════════════════════

set -e

BLUE='\033[1;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

banner() {
  echo ""
  echo -e "${BLUE}╔═══════════════════════════════════════════════════════╗${NC}"
  echo -e "${BLUE}║     Scheduled Tasks Management API — Setup Tool       ║${NC}"
  echo -e "${BLUE}╚═══════════════════════════════════════════════════════╝${NC}"
  echo ""
}

step() {
  echo -e "${CYAN}▶  $1${NC}"
}

success() {
  echo -e "${GREEN}✔  $1${NC}"
}

warn() {
  echo -e "${YELLOW}⚠  $1${NC}"
}

error_exit() {
  echo -e "${RED}✘  ERROR: $1${NC}"
  exit 1
}

# ───────────────────────────────────────────────────────────────────
# 1. BANNER
# ───────────────────────────────────────────────────────────────────
banner

# ───────────────────────────────────────────────────────────────────
# 2. CHECK NODE.JS
# ───────────────────────────────────────────────────────────────────
step "Checking Node.js..."
if command -v node &>/dev/null; then
  NODE_VERSION=$(node -v)
  success "Node.js found: $NODE_VERSION"
else
  warn "Node.js not found. Installing via nvm..."
  if ! command -v curl &>/dev/null; then
    error_exit "curl is required to install nvm. Please install curl first."
  fi
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
  export NVM_DIR="$HOME/.nvm"
  [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
  nvm install --lts
  nvm use --lts
  success "Node.js installed: $(node -v)"
fi

# ───────────────────────────────────────────────────────────────────
# 3. CHECK NPM
# ───────────────────────────────────────────────────────────────────
step "Checking npm..."
if command -v npm &>/dev/null; then
  NPM_VERSION=$(npm -v)
  success "npm found: v$NPM_VERSION"
else
  error_exit "npm not found. Please reinstall Node.js from https://nodejs.org"
fi

# ───────────────────────────────────────────────────────────────────
# 4. CHECK .env FILE
# ───────────────────────────────────────────────────────────────────
step "Checking environment configuration..."
if [ -f ".env" ]; then
  success ".env file found"
else
  warn ".env file not found — creating from template..."
  cat > .env << 'EOF'
PORT=3000
MONGO_URI=mongodb://chehimi030_db_user:Test1234%40@ac-exhplgc-shard-00-00.tbdcjtf.mongodb.net:27017,ac-exhplgc-shard-00-01.tbdcjtf.mongodb.net:27017,ac-exhplgc-shard-00-02.tbdcjtf.mongodb.net:27017/myVirtualDatabase?ssl=true&authSource=admin&retryWrites=true&w=majority
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=syntecxhubbackenddevelopement@gmail.com
EMAIL_PASS=irnxhbyrrourvhgp
NODE_ENV=development
EOF
  echo ""
  echo -e "${YELLOW}  ┌──────────────────────────────────────────────────────┐${NC}"
  echo -e "${YELLOW}  │  .env created. Please fill in your values before     │${NC}"
  echo -e "${YELLOW}  │  running the app:                                     │${NC}"
  echo -e "${YELLOW}  │    MONGO_URI, EMAIL_HOST, EMAIL_USER, EMAIL_PASS      │${NC}"
  echo -e "${YELLOW}  └──────────────────────────────────────────────────────┘${NC}"
  echo ""
  read -p "  Press ENTER after editing .env to continue, or Ctrl+C to exit..."
fi

# ───────────────────────────────────────────────────────────────────
# 5. INSTALL DEPENDENCIES
# ───────────────────────────────────────────────────────────────────
step "Checking node_modules..."
if [ -d "node_modules" ] && [ -f "node_modules/.package-lock.json" ]; then
  success "node_modules already installed — skipping npm install"
else
  step "Installing dependencies (npm install)..."
  npm install || error_exit "npm install failed"
  success "Dependencies installed"
fi

# ───────────────────────────────────────────────────────────────────
# 6. SEED DATABASE
# ───────────────────────────────────────────────────────────────────
step "Seeding the database..."
if node src/migration/run_migration.js; then
  success "Database seeded"
else
  warn "Seed script failed or jobs already exist — continuing anyway"
fi

# ───────────────────────────────────────────────────────────────────
# 7. LAUNCH
# ───────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  Everything is ready. Starting the server...          ${NC}"
echo -e "${GREEN}  API:      http://localhost:3000/api/jobs              ${NC}"
echo -e "${GREEN}  Swagger:  http://localhost:3000/api-docs              ${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
echo ""

npm run dev