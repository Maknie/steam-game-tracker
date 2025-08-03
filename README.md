# Steam Game Tracker

A Node.js application that tracks Steam game follower dynamics and correlates them with social media mentions (Reddit). This tool demonstrates API integration, data processing, and basic analytics capabilities.

## Features

- 📊 **Steam Follower Tracking**: Monitor game follower counts over time
- 🔍 **Reddit Mention Analysis**: Track game mentions in Reddit posts
- 📈 **Data Correlation**: Compare follower growth with social media buzz
- 📋 **Multiple Output Formats**: Console table, CSV export, HTML visualization
- 🎮 **Configurable**: Easy to switch between different games

## Project Structure

```
steam-game-tracker/
├── index.js              # Main application file
├── package.json           # Dependencies and scripts
├── README.md             # This file
├── .env.example          # Environment variables template
├── test.js               # Test file with different games
└── output/               # Generated files (CSV, HTML)
```

## Installation

1. **Clone the repository**:

   ```bash
   git clone https://github.com/yourusername/steam-game-tracker.git
   cd steam-game-tracker
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Set up environment variables** (optional):
   ```bash
   cp .env.example .env
   # Edit .env with your Reddit API credentials if available
   ```

## Usage

### Basic Usage

Run with default game (Cyberpunk 2077):

```bash
npm start
```

### Configuration

To track a different game, modify the configuration in `index.js`:

```javascript
this.config = {
  steamAppId: "1091500", // Steam App ID
  gameName: "Cyberpunk 2077", // Game name for Reddit search
  // ... other config options
};
```

### Finding Steam App IDs

1. Go to the Steam store page for your game
2. Look at the URL: `https://store.steampowered.com/app/APPID/gamename/`
3. The number after `/app/` is the App ID

**Popular Game Examples**:

- Cyberpunk 2077: `1091500`
- Elden Ring: `1245620`
- The Witcher 3: `292030`
- GTA V: `271590`
- Counter-Strike 2: `730`

### Output Formats

The application generates three types of output:

1. **Console Table**: Immediate results display
2. **CSV File**: `game_tracker_[GameName]_[Date].csv`
3. **HTML Visualization**: Interactive chart with Chart.js

## API Integration Details

### Steam API

The application uses the Steam Store API:

- **Endpoint**: `https://store.steampowered.com/api/appdetails`
- **Rate Limiting**: Built-in delays and error handling
- **Data**: Game metadata and basic statistics

**Note**: Steam doesn't provide historical follower data through public APIs. In production, you would need to:

- Store daily snapshots in a database
- Use third-party services like SteamSpy
- Implement web scraping (check terms of service)

### Reddit API

Uses Reddit's public JSON endpoint:

- **Endpoint**: `https://www.reddit.com/search.json`
- **Search**: Title-based game name matching
- **Time Range**: Past month of posts
- **Rate Limiting**: Respectful delays between requests

**For Production Use**:

- Register for Reddit API credentials
- Use OAuth authentication
- Implement proper rate limiting

## Data Processing

### Data Alignment

The application handles data from different sources by:

1. Normalizing dates to YYYY-MM-DD format
2. Creating a unified dataset with all available dates
3. Filling missing values with zeros
4. Sorting chronologically

### Analytics

Basic analytics include:

- Total mentions count
- Average daily mentions
- Follower growth over period
- Data correlation visualization

## Development

### Running in Development Mode

```bash
npm run dev
```

### Testing Different Games

Use the test file to try multiple games:

```bash
node test.js
```

### Adding New Social Media Sources

To add Twitter, YouTube, or other platforms:

1. Create a new method (e.g., `getTwitterMentions()`)
2. Add API configuration
3. Update the data combination logic
4. Modify output formatting

Example structure:

```javascript
async getTwitterMentions() {
    // Implementation for Twitter API v2
    // Search for tweets mentioning the game
    // Group by date and count mentions
}
```

## Environment Variables

Create a `.env` file for API credentials:

```env
# Reddit API (optional - falls back to public endpoints)
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_client_secret

# Twitter API (if implementing)
TWITTER_BEARER_TOKEN=your_bearer_token

# Other API keys as needed
```

## Limitations & Considerations

### Current Limitations

1. **Steam Follower Data**: No historical data from Steam API
2. **Rate Limiting**: Basic implementation, may need enhancement for production
3. **Data Accuracy**: Reddit search may miss some mentions
4. **Time Range**: Limited to what APIs provide (typically 30 days)

### Production Enhancements

For a production system, consider:

1. **Database Storage**: PostgreSQL/MongoDB for historical data
2. **Caching**: Redis for API response caching
3. **Scheduling**: Cron jobs for daily data collection
4. **Error Handling**: Comprehensive logging and alerting
5. **API Management**: Proper rate limiting and quota management
6. **Authentication**: Secure API key management

## Sample Output

```
=== GAME TRACKING RESULTS ===
Game: Cyberpunk 2077 (Steam App ID: 1091500)
Data Period: 2024-01-04 to 2024-02-02

┌─────────┬──────────────┬─────────────────┬─────────────────┐
│ (index) │     Date     │ Steam Followers │ Reddit Mentions │
├─────────┼──────────────┼─────────────────┼─────────────────┤
│    0    │ '2024-01-04' │   '849,243'     │       12        │
│    1    │ '2024-01-05' │   '849,756'     │       8         │
│    2    │ '2024-01-06' │   '850,189'     │       15        │
...

=== ANALYTICS SUMMARY ===
Total Reddit Mentions: 342
Average Daily Mentions: 11.40
Follower Growth: 14,532
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Contact

For questions or support, please open an issue on GitHub.

---

**Note**: This is a demonstration project showing data integration and processing techniques. For production use, ensure compliance with all API terms of service and implement proper error handling, logging, and security measures.
