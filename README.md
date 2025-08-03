# Steam Game Tracker

A Node.js application that tracks Steam game follower dynamics and correlates them with social media mentions (Reddit). This tool demonstrates API integration, data processing, and basic analytics capabilities with organized file output structure.

## 🚀 Features

- 📊 **Steam Follower Tracking**: Monitor game follower counts over time
- 🔍 **Reddit Mention Analysis**: Track game mentions in Reddit posts
- 📈 **Data Correlation**: Compare follower growth with social media buzz
- 📋 **Multiple Output Formats**: Console table, CSV export, HTML visualization
- 🎮 **Multi-Game Support**: Track multiple games with configurable settings
- 📊 **Advanced Analytics**: Moving averages, correlation analysis, outlier detection
- ⚡ **Rate Limiting**: Intelligent API rate limiting for production use
- 🏗️ **Clean Architecture**: Follows KISS, DRY, and SOLID principles

## 📁 Project Structure

```
steam-game-tracker/
├── 📂 output/                    # Generated files organized by game
│   ├── cyberpunk-2077/
│   │   ├── data_2024-01-15.csv
│   │   ├── data_2024-01-15.json
│   │   ├── analytics_2024-01-15.json
│   │   └── dashboard.html
│   ├── elden-ring/
│   └── witcher-3/
├── 📂 scripts/
│   └── clean.js                  # Clean script for output files
├── 📄 index.js                   # Basic Steam game tracker
├── 📄 enhancedTracker.js         # Enhanced tracker with analytics
├── 📄 baseTracker.js             # Base class for trackers (DRY principle)
├── 📄 fileUtils.js               # File organization utilities
├── 📄 config.js                  # Configuration management
├── 📄 dataProcessor.js           # Data processing utilities
├── 📄 test.js                    # Test suite
├── 📄 setup.js                   # Project setup and configuration
├── 📄 package.json               # Dependencies and scripts
├── 📄 .gitignore                 # Git ignore rules
└── 📄 README.md                  # This file
```

<code_block_to_apply_changes_from>
output/
├── cyberpunk-2077/
│ ├── data_2024-01-15.csv # Raw data in CSV format
│ ├── data_2024-01-15.json # Raw data in JSON format
│ ├── analytics_2024-01-15.json # Analytics report
│ └── dashboard.html # Interactive visualization
├── elden-ring/
│ └── ... (same structure)
└── witcher-3/
└── ... (same structure)

````

### File Types Generated

1. **CSV Files**: Raw data with headers for spreadsheet analysis
2. **JSON Files**: Complete data with metadata for programmatic access
3. **Analytics Files**: Processed analytics with correlations and trends
4. **HTML Dashboards**: Interactive visualizations with Chart.js

## 🏗️ Architecture

### Key Components

#### Core Classes
- **`BaseTracker`**: Common functionality for all trackers
- **`SteamGameTracker`**: Basic Steam and Reddit tracking
- **`EnhancedSteamGameTracker`**: Advanced analytics and multi-source data

#### Utilities
- **`FileOrganizer`**: Handles file organization and cleanup
- **`DataProcessor`**: Advanced data analysis and processing
- **`Config`**: Centralized configuration management

#### Support Files
- **`test.js`**: Comprehensive test suite
- **`setup.js`**: Project initialization and configuration
- **`scripts/clean.js`**: Output directory cleanup

## 📈 Data Processing Pipeline

1. **Data Collection**: Fetch data from Steam and Reddit APIs
2. **Data Processing**: Clean, validate, and structure data
3. **Analytics**: Calculate correlations, trends, and outliers
4. **Output Generation**: Create CSV, JSON, and HTML files
5. **File Organization**: Store in game-specific folders

## 🔧 Development

### Adding New Games
1. Add game configuration to `config.js`
2. Update game list in documentation
3. Test with `npm run test:games`

### Adding New Data Sources
1. Extend `BaseTracker` class
2. Implement data collection method
3. Update data processing pipeline
4. Add to configuration

### Customizing Output
1. Modify `FileOrganizer` for different file structures
2. Update visualization templates
3. Add new export formats

## 🧪 Testing

The project includes comprehensive tests:

```bash
# Run all tests
npm test

# Test specific areas
npm run test:games          # Test game configurations
npm run test:errors         # Test error handling
npm run test:perf           # Performance tests
````

### Test Coverage

- ✅ Game configuration validation
- ✅ API integration testing
- ✅ Error handling scenarios
- ✅ Performance benchmarks
- ✅ File output validation

## 🚀 Production Deployment

### Environment Variables

```env
NODE_ENV=production
DATABASE_URL=your_database_url
REDIS_URL=your_redis_url
```

### Performance Considerations

- Enable caching with `ENABLE_CACHING=true`
- Set appropriate rate limits
- Use production-grade database
- Implement proper logging

### Security

- Store API keys securely
- Use environment variables
- Implement rate limiting
- Validate all inputs

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Add tests for new features
- Update documentation
- Use consistent code formatting

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Important Notes

**Note**: This is a demonstration project showing data integration and processing techniques. For production use, ensure compliance with all API terms of service and implement proper error handling, logging, and security measures.

### API Limitations

- Steam API has rate limits and usage restrictions
- Reddit API requires authentication for production use
- Mock data is used when APIs are unavailable

### Best Practices

- Respect API rate limits
- Implement proper error handling
- Use environment variables for sensitive data
- Add comprehensive logging
- Implement data validation

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/Maknie/steam-game-tracker/issues)
- **Documentation**: Check this README and inline code comments
- **Examples**: See `test.js` for usage examples

---

**Built with ❤️ using Node.js, following KISS, DRY, and SOLID principles**

## ️ Installation

### Prerequisites

- Node.js >= 14.0.0
- npm or yarn

### Setup

```bash
# Clone the repository
git clone https://github.com/Maknie/steam-game-tracker.git
cd steam-game-tracker

# Install dependencies
npm install

# Set up environment variables
npm run setup
```

## ⚙️ Configuration

Create a `.env` file with your API credentials:

```env
# Reddit API (Optional - will use mock data if not provided)
REDDIT_CLIENT_ID=your_reddit_client_id
REDDIT_CLIENT_SECRET=your_reddit_client_secret

# Steam API (Optional)
STEAM_API_KEY=your_steam_api_key
STEAM_RATE_LIMIT=100

# Reddit API Settings
REDDIT_RATE_LIMIT=60
MAX_REDDIT_POSTS=100

# Application Settings
NODE_ENV=development
DEFAULT_DAYS_HISTORY=30
ENABLE_CACHING=true
CACHE_TTL=3600
```

## Available Games

| Game Key     | Game Name                | Steam App ID |
| ------------ | ------------------------ | ------------ |
| `cyberpunk`  | Cyberpunk 2077           | 1091500      |
| `elden-ring` | Elden Ring               | 1245620      |
| `witcher3`   | The Witcher 3: Wild Hunt | 292030       |
| `cs2`        | Counter-Strike 2         | 730          |
| `gtav`       | Grand Theft Auto V       | 271590       |
| `dota2`      | Dota 2                   | 570          |
| `pubg`       | PUBG: BATTLEGROUNDS      | 578080       |
| `apex`       | Apex Legends             | 1172470      |
| `terraria`   | Terraria                 | 105600       |
| `stardew`    | Stardew Valley           | 413150       |

## 📜 Available Scripts

### Basic Tracking

```bash
npm start                    # Run basic tracker for Cyberpunk 2077
npm run dev                  # Run in development mode
```

### Enhanced Tracking

```bash
npm run enhanced             # Run enhanced tracker with default game
npm run cyberpunk           # Track Cyberpunk 2077 with enhanced features
npm run elden-ring          # Track Elden Ring with enhanced features
npm run witcher3            # Track The Witcher 3 with enhanced features
npm run cs2                 # Track Counter-Strike 2 with enhanced features
```

### Testing

```bash
npm test                    # Run all tests
npm run test:games          # Test game configurations
npm run test:errors         # Test error handling
npm run test:perf           # Performance tests
```

### Maintenance

```bash
npm run setup               # Initial project setup
npm run clean               # Clean generated files from output/
npm run lint                # Lint code (placeholder)
```

### Direct Node.js Execution

```bash
# Basic tracker
node index.js

# Enhanced tracker with specific game
node enhancedTracker.js cyberpunk
node enhancedTracker.js elden-ring
node enhancedTracker.js witcher3
node enhancedTracker.js cs2

# Run tests
node test.js
node test.js games
node test.js errors
node test.js perf

# Setup
node setup.js
```

## 📋 Output Structure

Generated files are organized in the following structure:
