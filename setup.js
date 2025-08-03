const fs = require("fs").promises;
const path = require("path");

class ProjectSetup {
  constructor() {
    this.requiredFiles = [
      "index.js",
      "enhancedTracker.js",
      "config.js",
      "dataProcessor.js",
      "test.js",
      "package.json",
      "README.md",
    ];

    this.optionalFiles = [
      ".env",
      ".gitignore",
      "docker-compose.yml",
      "Dockerfile",
    ];
  }

  async checkRequiredFiles() {
    console.log("🔍 Checking required files...");
    const missing = [];

    for (const file of this.requiredFiles) {
      try {
        await fs.access(file);
        console.log(`✅ ${file}`);
      } catch (error) {
        console.log(`❌ ${file} - MISSING`);
        missing.push(file);
      }
    }

    if (missing.length > 0) {
      console.log(`\n⚠️  Missing required files: ${missing.join(", ")}`);
      return false;
    }

    console.log("\n✅ All required files present");
    return true;
  }

  async createEnvFile() {
    try {
      await fs.access(".env");
      console.log("ℹ️  .env file already exists");
    } catch (error) {
      console.log("📝 Creating .env file from template...");
      try {
        const template = await fs.readFile(".env.example", "utf8");
        await fs.writeFile(".env", template);
        console.log("✅ .env file created successfully");
        console.log("ℹ️  Please edit .env file with your API credentials");
      } catch (templateError) {
        console.log("⚠️  Could not create .env file - .env.example not found");
        console.log("📝 Creating basic .env template...");

        const envTemplate = `# Steam API Configuration
STEAM_API_KEY=your_steam_api_key_here

# Reddit API Configuration (if using Reddit)
REDDIT_CLIENT_ID=your_reddit_client_id
REDDIT_CLIENT_SECRET=your_reddit_client_secret
REDDIT_USER_AGENT=steam-tracker/1.0.0

# Twitter API Configuration (if using Twitter)
TWITTER_BEARER_TOKEN=your_twitter_bearer_token

# Output Configuration
OUTPUT_FORMAT=csv
OUTPUT_DIR=./output

# Debug Configuration
DEBUG=false
LOG_LEVEL=info
`;

        await fs.writeFile(".env", envTemplate);
        console.log("✅ Basic .env template created");
        console.log("ℹ️  Please edit .env file with your API credentials");
      }
    }
  }

  async createGitignore() {
    try {
      await fs.access(".gitignore");
      console.log("ℹ️  .gitignore file already exists");
    } catch (error) {
      console.log("📝 Creating .gitignore file...");
      const gitignoreContent = `# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Generated files
*.csv
*.json
*.html
output/

# Logs
logs/
*.log

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/

# nyc test coverage
.nyc_output/

# Dependency directories
jspm_packages/

# Optional npm cache directory
.npm

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env

# IDE files
.vscode/
.idea/
*.swp
*.swo
*~

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# Temporary files
tmp/
temp/
`;
      await fs.writeFile(".gitignore", gitignoreContent);
      console.log("✅ .gitignore file created successfully");
    }
  }

  async createOutputDirectory() {
    try {
      await fs.mkdir("output", { recursive: true });
      console.log("📁 Output directory created/verified");
    } catch (error) {
      console.log("⚠️  Could not create output directory:", error.message);
    }
  }

  validateNodeVersion() {
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split(".")[0]);

    console.log(`🔧 Node.js version: ${nodeVersion}`);

    if (majorVersion < 14) {
      console.log("⚠️  Warning: Node.js 14+ is recommended");
      return false;
    }

    console.log("✅ Node.js version is compatible");
    return true;
  }

  async checkDependencies() {
    try {
      const packageJson = JSON.parse(await fs.readFile("package.json", "utf8"));
      const dependencies = Object.keys(packageJson.dependencies || {});

      console.log("📦 Checking dependencies...");
      console.log(`Required packages: ${dependencies.join(", ")}`);

      try {
        await fs.access("node_modules");
        console.log("✅ node_modules directory found");

        const requiredPackages = ["axios", "dotenv"];
        for (const pkg of requiredPackages) {
          try {
            await fs.access(path.join("node_modules", pkg));
            console.log(`✅ ${pkg} installed`);
          } catch (error) {
            console.log(`❌ ${pkg} missing`);
            return false;
          }
        }

        return true;
      } catch (error) {
        console.log("❌ node_modules not found");
        console.log("💡 Run: npm install");
        return false;
      }
    } catch (error) {
      console.log("❌ Could not read package.json");
      return false;
    }
  }

  async testBasicFunctionality() {
    console.log("🧪 Testing basic functionality...");

    try {
      const config = require("./config");
      console.log("✅ Configuration module loads correctly");

      const DataProcessor = require("./dataProcessor");
      const processor = new DataProcessor();
      console.log("✅ Data processor module loads correctly");

      const testDate = processor.normalizeDate(new Date());
      if (testDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
        console.log("✅ Date normalization works correctly");
      } else {
        console.log("❌ Date normalization failed");
        return false;
      }

      const game = config.getGame("cyberpunk");
      if (game && game.appId && game.name) {
        console.log("✅ Game configuration works correctly");
      } else {
        console.log("❌ Game configuration failed");
        return false;
      }

      return true;
    } catch (error) {
      console.log("❌ Basic functionality test failed:", error.message);
      return false;
    }
  }

  generateStatusReport(checks) {
    console.log("\n" + "=".repeat(50));
    console.log("📋 PROJECT SETUP STATUS REPORT");
    console.log("=".repeat(50));

    const status = {
      files: checks.files,
      nodeVersion: checks.nodeVersion,
      dependencies: checks.dependencies,
      functionality: checks.functionality,
      overall:
        checks.files &&
        checks.nodeVersion &&
        checks.dependencies &&
        checks.functionality,
    };

    console.log(`Files Present: ${status.files ? "✅ PASS" : "❌ FAIL"}`);
    console.log(
      `Node Version: ${status.nodeVersion ? "✅ PASS" : "⚠️  WARNING"}`
    );
    console.log(`Dependencies: ${status.dependencies ? "✅ PASS" : "❌ FAIL"}`);
    console.log(
      `Functionality: ${status.functionality ? "✅ PASS" : "❌ FAIL"}`
    );
    console.log("-".repeat(50));
    console.log(
      `Overall Status: ${status.overall ? "✅ READY" : "❌ NEEDS ATTENTION"}`
    );

    if (!status.overall) {
      console.log("\n🔧 TO FIX ISSUES:");
      if (!status.files) {
        console.log("- Ensure all required files are present");
      }
      if (!status.nodeVersion) {
        console.log("- Update Node.js to version 14 or higher");
      }
      if (!status.dependencies) {
        console.log("- Run: npm install");
      }
      if (!status.functionality) {
        console.log("- Check error messages above for specific issues");
      }
    }

    return status;
  }

  showUsageExamples() {
    console.log("\n" + "=".repeat(50));
    console.log("🚀 USAGE EXAMPLES");
    console.log("=".repeat(50));
    console.log("\n📱 Basic Usage:");
    console.log("npm start                    # Run basic tracker");
    console.log("npm run enhanced            # Run enhanced tracker");
    console.log("npm test                    # Run all tests");

    console.log("\n🎮 Track Specific Games:");
    console.log("npm run cyberpunk           # Track Cyberpunk 2077");
    console.log("npm run elden-ring          # Track Elden Ring");
    console.log("npm run witcher3            # Track The Witcher 3");
    console.log("npm run cs2                 # Track Counter-Strike 2");

    console.log("\n🧪 Testing:");
    console.log("npm run test:games          # Test multiple games");
    console.log("npm run test:errors         # Test error handling");
    console.log("npm run test:perf           # Performance test");

    console.log("\n🧹 Utilities:");
    console.log("npm run clean               # Remove generated files");
    console.log("npm run setup               # Run this setup script");

    console.log("\n📖 Documentation:");
    console.log("cat README.md               # Read full documentation");
    console.log("node enhancedTracker.js --help  # Show command options");
  }

  async createDockerFiles() {
    const dockerfileContent = `FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Create output directory
RUN mkdir -p output

# Set environment
ENV NODE_ENV=production

# Expose port (if adding web interface later)
EXPOSE 3000

# Default command
CMD ["npm", "start"]
`;

    const dockerComposeContent = `version: '3.8'

services:
  steam-tracker:
    build: .
    environment:
      - NODE_ENV=production
    volumes:
      - ./output:/app/output
      - ./.env:/app/.env:ro
    restart: unless-stopped
    
  # Optional: Add Redis for caching
  redis:
    image: redis:7-alpine
    restart: unless-stopped
    volumes:
      - redis_data:/data

  # Optional: Add PostgreSQL for data storage
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: steam_tracker
      POSTGRES_USER: tracker
      POSTGRES_PASSWORD: \${DB_PASSWORD:-changeme}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  redis_data:
  postgres_data:
`;

    try {
      await fs.writeFile("Dockerfile", dockerfileContent);
      await fs.writeFile("docker-compose.yml", dockerComposeContent);
      console.log("🐳 Docker configuration files created");
    } catch (error) {
      console.log("⚠️  Could not create Docker files:", error.message);
    }
  }

  async run() {
    console.log("🔧 Steam Game Tracker - Project Setup");
    console.log("=".repeat(50));

    try {
      const checks = {
        files: await this.checkRequiredFiles(),
        nodeVersion: this.validateNodeVersion(),
        dependencies: await this.checkDependencies(),
        functionality: false,
      };

      if (checks.files && checks.dependencies) {
        checks.functionality = await this.testBasicFunctionality();
      }

      await this.createEnvFile();
      await this.createGitignore();
      await this.createOutputDirectory();

      if (process.argv.includes("--docker")) {
        await this.createDockerFiles();
      }

      const status = this.generateStatusReport(checks);

      if (status.overall) {
        this.showUsageExamples();
      }

      console.log("\n🎉 Setup complete!");

      if (!status.overall) {
        process.exit(1);
      }
    } catch (error) {
      console.error("❌ Setup failed:", error.message);
      process.exit(1);
    }
  }
}

if (require.main === module) {
  const setup = new ProjectSetup();
  setup.run().catch(console.error);
}

module.exports = ProjectSetup;
