#!/bin/bash

echo "🎓 MyPathWiz - Project Setup"
echo "=============================="
echo ""

# Check Node.js
echo "📦 Checking Node.js..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo "✅ Node.js $NODE_VERSION found"
else
    echo "❌ Node.js not found. Please install Node.js 18+ from nodejs.org"
    exit 1
fi

# Check npm
echo "📦 Checking npm..."
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo "✅ npm $NPM_VERSION found"
else
    echo "❌ npm not found"
    exit 1
fi

# Install dependencies
echo ""
echo "📥 Installing dependencies..."
npm install

# Check if .env exists
if [ ! -f .env ]; then
    echo ""
    echo "⚙️  Setting up environment variables..."
    cp .env.example .env
    echo "✅ Created .env file - Please edit it with your actual keys"
fi

# Initialize git if not already
if [ ! -d .git ]; then
    echo ""
    echo "🔧 Initializing git repository..."
    git init
    git add .
    git commit -m "Initial commit - Modern React setup for PathWise"
    echo "✅ Git repository initialized"
fi

echo ""
echo "=============================="
echo "✅ Setup Complete!"
echo ""
echo "Next steps:"
echo "1. Edit .env with your actual API keys"
echo "2. Run 'npm run dev' to start development server"
echo "3. Run 'claude' to start using Claude Code for migration"
echo ""
echo "📖 See README.md for detailed instructions"
