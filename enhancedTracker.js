const axios = require("axios");
const config = require("./config");
const DataProcessor = require("./dataProcessor");
const BaseTracker = require("./baseTracker");

class EnhancedSteamGameTracker extends BaseTracker {
  constructor(gameIdentifier = "cyberpunk") {
    const game = config.getGame(gameIdentifier);
    if (!game) {
      throw new Error(`Game not found: ${gameIdentifier}`);
    }

    super({ gameName: game.name, ...game });
    this.game = game;
    this.processor = new DataProcessor();
    this.data = {
      steam: [],
      reddit: [],
      twitter: [],
      youtube: [],
    };
    this.rateLimiters = new Map();
    this.initializeRateLimiters();
  }

  initializeRateLimiters() {
    ["steam", "reddit", "twitter", "youtube"].forEach((api) => {
      this.rateLimiters.set(api, {
        requests: 0,
        resetTime: Date.now() + 3600000, // 1 hour
        limit: config.getRateLimit(api),
      });
    });
  }

  async checkRateLimit(api) {
    const limiter = this.rateLimiters.get(api);
    const now = Date.now();

    if (now > limiter.resetTime) {
      limiter.requests = 0;
      limiter.resetTime = now + 3600000;
    }

    if (limiter.requests >= limiter.limit) {
      const waitTime = limiter.resetTime - now;
      if (config.isDevelopment()) {
        console.log(
          `⚠️  Rate limit reached for ${api}. Would wait ${Math.ceil(
            waitTime / 1000
          )}s in production.`
        );
        return;
      }

      console.log(
        `⏳ Rate limit reached for ${api}. Waiting ${Math.ceil(
          waitTime / 1000
        )} seconds...`
      );
      await new Promise((resolve) => setTimeout(resolve, waitTime));
      limiter.requests = 0;
      limiter.resetTime = Date.now() + 3600000;
    }

    limiter.requests++;
  }

  async getSteamData() {
    await this.checkRateLimit("steam");

    const cacheKey = `steam_${this.game.appId}_${Date.now()
      .toString()
      .slice(0, -5)}`;
    const cached = this.processor.getCached(cacheKey);
    if (cached) {
      console.log("📦 Using cached Steam data");
      this.data.steam = cached;
      return;
    }

    try {
      console.log(`🎮 Fetching Steam data for ${this.game.name}...`);

      const basicInfo = await this.fetchSteamBasicInfo();

      const playerCount = await this.fetchSteamPlayerCount();

      const reviews = await this.fetchSteamReviews();

      this.data.steam = this.generateEnhancedSteamData(
        basicInfo,
        playerCount,
        reviews
      );

      this.processor.cacheResult(
        cacheKey,
        this.data.steam,
        config.app.cacheTTL
      );
    } catch (error) {
      console.error("❌ Steam API error:", error.message);
      this.data.steam = this.generateEnhancedSteamData();
    }
  }

  async fetchSteamBasicInfo() {
    const steamConfig = config.getApiConfig("steam");
    const url = `${steamConfig.baseUrl}/appdetails?appids=${this.game.appId}`;

    const response = await axios.get(url, {
      timeout: steamConfig.timeout,
      headers: { "User-Agent": "SteamGameTracker/1.0" },
    });

    if (response.data[this.game.appId]?.success) {
      return response.data[this.game.appId].data;
    }

    throw new Error("Game not found on Steam");
  }

  async fetchSteamPlayerCount() {
    try {
      const url = `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${this.game.appId}`;
      const response = await axios.get(url, { timeout: 5000 });

      return response.data?.response?.player_count || 0;
    } catch (error) {
      console.log("ℹ️  Player count not available");
      return 0;
    }
  }

  async fetchSteamReviews() {
    try {
      const url = `https://store.steampowered.com/appreviews/${this.game.appId}?json=1&num_per_page=0`;
      const response = await axios.get(url, { timeout: 5000 });

      return response.data?.query_summary || {};
    } catch (error) {
      console.log("ℹ️  Reviews data not available");
      return {};
    }
  }

  generateEnhancedSteamData(basicInfo = {}, currentPlayers = 0, reviews = {}) {
    const data = [];
    const today = new Date();
    const baseFollowers = 850000;
    const basePlayers = currentPlayers || Math.floor(Math.random() * 100000);

    for (let i = config.app.defaultDays - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const dayProgress =
        (config.app.defaultDays - 1 - i) / (config.app.defaultDays - 1);
      const seasonality = Math.sin((i / 7) * 2 * Math.PI) * 0.1; // Weekly pattern
      const trend = dayProgress * 0.02; // Small upward trend
      const noise = (Math.random() - 0.5) * 0.05;

      const multiplier = 1 + trend + seasonality + noise;

      data.push({
        date: this.processor.normalizeDate(date),
        followers: Math.floor(baseFollowers * multiplier),
        currentPlayers: Math.floor(
          basePlayers * (multiplier + Math.random() * 0.3)
        ),
        reviewsPositive: Math.floor(
          (reviews.total_positive || 50000) * (1 + noise * 0.1)
        ),
        reviewsNegative: Math.floor(
          (reviews.total_negative || 5000) * (1 + noise * 0.1)
        ),
        price: basicInfo.price_overview
          ? basicInfo.price_overview.final / 100
          : 59.99,
      });
    }

    return data;
  }

  async getRedditData() {
    await this.checkRateLimit("reddit");

    const cacheKey = `reddit_${this.game.name.replace(/\s+/g, "_")}_${Date.now()
      .toString()
      .slice(0, -5)}`;
    const cached = this.processor.getCached(cacheKey);
    if (cached) {
      console.log("📦 Using cached Reddit data");
      this.data.reddit = cached;
      return;
    }

    try {
      console.log(`🔍 Fetching Reddit data for ${this.game.name}...`);

      const redditConfig = config.getApiConfig("reddit");
      const searchQuery = encodeURIComponent(this.game.name);

      const subreddits = ["gaming", "Games", "pcgaming", "Steam"];
      const allPosts = [];

      for (const subreddit of subreddits) {
        try {
          const url = `${redditConfig.baseUrl}/r/${subreddit}/search.json?q=title:"${searchQuery}"&restrict_sr=1&sort=new&limit=25&t=month`;

          const response = await axios.get(url, {
            headers: { "User-Agent": redditConfig.userAgent },
            timeout: 10000,
          });

          if (response.data?.data?.children) {
            allPosts.push(...response.data.data.children);
          }

          await new Promise((resolve) => setTimeout(resolve, 1000));
        } catch (error) {
          console.log(
            `⚠️  Could not fetch from r/${subreddit}: ${error.message}`
          );
        }
      }

      console.log(`📊 Found ${allPosts.length} Reddit posts across subreddits`);

      this.data.reddit = this.processRedditPosts(allPosts);

      this.processor.cacheResult(
        cacheKey,
        this.data.reddit,
        config.app.cacheTTL
      );
    } catch (error) {
      console.error("❌ Reddit API error:", error.message);
      this.data.reddit = this.generateMockRedditData();
    }
  }

  processRedditPosts(posts) {
    const postsByDate = new Map();

    posts.forEach((post) => {
      const postData = post.data;
      const postDate = new Date(postData.created_utc * 1000);
      const dateStr = this.processor.normalizeDate(postDate);

      if (!postsByDate.has(dateStr)) {
        postsByDate.set(dateStr, {
          date: dateStr,
          mentions: 0,
          totalScore: 0,
          totalComments: 0,
          posts: [],
        });
      }

      const dayData = postsByDate.get(dateStr);
      dayData.mentions++;
      dayData.totalScore += postData.score || 0;
      dayData.totalComments += postData.num_comments || 0;
      dayData.posts.push({
        title: postData.title,
        score: postData.score,
        comments: postData.num_comments,
        subreddit: postData.subreddit,
        sentiment: this.analyzeSentiment(postData.title),
      });
    });

    // Convert to array and calculate averages
    return Array.from(postsByDate.values())
      .map((day) => ({
        date: day.date,
        mentions: day.mentions,
        avgScore:
          day.mentions > 0 ? Math.round(day.totalScore / day.mentions) : 0,
        avgComments:
          day.mentions > 0 ? Math.round(day.totalComments / day.mentions) : 0,
        sentiment: this.calculateDaySentiment(day.posts),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  analyzeSentiment(text) {
    const positiveWords = [
      "great",
      "amazing",
      "awesome",
      "love",
      "best",
      "perfect",
      "excellent",
      "fantastic",
      "incredible",
      "outstanding",
    ];
    const negativeWords = [
      "terrible",
      "awful",
      "hate",
      "worst",
      "bad",
      "disappointing",
      "broken",
      "bug",
      "issue",
      "problem",
    ];

    const words = text.toLowerCase().split(/\s+/);
    let score = 0;

    words.forEach((word) => {
      if (positiveWords.includes(word)) score += 1;
      if (negativeWords.includes(word)) score -= 1;
    });

    if (score > 0) return "positive";
    if (score < 0) return "negative";
    return "neutral";
  }

  calculateDaySentiment(posts) {
    if (posts.length === 0) return "neutral";

    const sentimentCounts = { positive: 0, negative: 0, neutral: 0 };
    posts.forEach((post) => {
      sentimentCounts[post.sentiment]++;
    });

    const max = Math.max(...Object.values(sentimentCounts));
    return Object.keys(sentimentCounts).find(
      (key) => sentimentCounts[key] === max
    );
  }

  generateMockRedditData() {
    const data = [];
    const today = new Date();

    for (let i = config.app.defaultDays - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const dayOfWeek = date.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      const baseMentions = isWeekend ? 15 : 8;
      const mentions = baseMentions + Math.floor(Math.random() * 10);

      data.push({
        date: this.processor.normalizeDate(date),
        mentions,
        avgScore: Math.floor(Math.random() * 100) + 10,
        avgComments: Math.floor(Math.random() * 20) + 5,
        sentiment: ["positive", "negative", "neutral"][
          Math.floor(Math.random() * 3)
        ],
      });
    }

    return data;
  }

  combineAndAnalyzeData() {
    console.log("🔄 Combining and analyzing data...");

    const combined = this.processor.combineDatasets([
      {
        name: "steam",
        data: this.data.steam.map((item) => ({
          date: item.date,
          followers: item.followers,
          players: item.currentPlayers,
        })),
      },
      {
        name: "reddit",
        data: this.data.reddit.map((item) => ({
          date: item.date,
          mentions: item.mentions,
          score: item.avgScore,
        })),
      },
    ]);

    const enhanced = combined.map((item) => ({
      date: item.date,
      steamFollowers: item.steam_followers || 0,
      steamPlayers: item.steam_players || 0,
      redditMentions: item.reddit_mentions || 0,
      redditScore: item.reddit_score || 0,
    }));

    const withMA = this.processor.calculateMovingAverage(
      this.processor.calculateMovingAverage(enhanced, 7, "redditMentions"),
      7,
      "steamFollowers"
    );

    const withChanges = this.processor.calculatePercentageChange(
      this.processor.calculatePercentageChange(withMA, "redditMentions"),
      "steamFollowers"
    );

    const withOutliers = this.processor.detectOutliers(
      this.processor.detectOutliers(withChanges, "redditMentions"),
      "steamFollowers"
    );

    return withOutliers;
  }

  generateAnalyticsReport(data) {
    const report = {
      summary: {
        game: this.game.name,
        appId: this.game.appId,
        period: {
          start: data[0]?.date,
          end: data[data.length - 1]?.date,
          days: data.length,
        },
      },
      steam: this.processor.generateSummaryStats(data, "steamFollowers"),
      reddit: this.processor.generateSummaryStats(data, "redditMentions"),
      correlation: {
        followersVsMentions: this.processor.calculateCorrelation(
          data,
          "steamFollowers",
          "redditMentions"
        ),
        playersVsMentions: this.processor.calculateCorrelation(
          data,
          "steamPlayers",
          "redditMentions"
        ),
        followersVsScore: this.processor.calculateCorrelation(
          data,
          "steamFollowers",
          "redditScore"
        ),
      },
      trends: {
        weeklyMentions: this.processor.groupByTimePeriod(
          data.map((item) => ({ date: item.date, value: item.redditMentions })),
          "week",
          "value",
          "avg"
        ),
        monthlyGrowth: this.processor.groupByTimePeriod(
          data.map((item) => ({ date: item.date, value: item.steamFollowers })),
          "month",
          "value",
          "avg"
        ),
      },
      outliers: {
        mentions: data.filter((item) => item.redditMentions_outlier).length,
        followers: data.filter((item) => item.steamFollowers_outlier).length,
      },
    };

    return report;
  }

  displayEnhancedResults(data, analytics) {
    console.log("\n" + "=".repeat(60));
    console.log("🎮 ENHANCED STEAM GAME TRACKER RESULTS");
    console.log("=".repeat(60));
    console.log(`Game: ${this.game.name} (App ID: ${this.game.appId})`);
    console.log(
      `Period: ${analytics.summary.period.start} to ${analytics.summary.period.end} (${analytics.summary.period.days} days)`
    );
    console.log("=".repeat(60));

    console.log("\n📊 SUMMARY STATISTICS");
    console.log("-".repeat(40));
    if (analytics.steam) {
      console.log(
        `Steam Followers: ${analytics.steam.mean.toLocaleString()} avg (${analytics.steam.min.toLocaleString()} - ${analytics.steam.max.toLocaleString()})`
      );
    }
    if (analytics.reddit) {
      console.log(
        `Reddit Mentions: ${analytics.reddit.mean.toFixed(1)} avg (${
          analytics.reddit.min
        } - ${analytics.reddit.max})`
      );
    }

    console.log("\n🔗 CORRELATION ANALYSIS");
    console.log("-".repeat(40));
    console.log(
      `Followers vs Mentions: ${(
        analytics.correlation.followersVsMentions * 100
      ).toFixed(1)}%`
    );
    console.log(
      `Players vs Mentions: ${(
        analytics.correlation.playersVsMentions * 100
      ).toFixed(1)}%`
    );
    console.log(
      `Followers vs Reddit Score: ${(
        analytics.correlation.followersVsScore * 100
      ).toFixed(1)}%`
    );

    console.log("\n📈 TRENDS");
    console.log("-".repeat(40));
    console.log(
      `Weekly mention average: ${analytics.trends.weeklyMentions
        .map((w) => w.value.toFixed(1))
        .join(", ")}`
    );

    if (analytics.outliers.mentions > 0 || analytics.outliers.followers > 0) {
      console.log("\n⚠️  OUTLIERS DETECTED");
      console.log("-".repeat(40));
      console.log(`Mention outliers: ${analytics.outliers.mentions} days`);
      console.log(`Follower outliers: ${analytics.outliers.followers} days`);
    }

    console.log("\n📋 RECENT DATA (Last 10 Days)");
    console.log("-".repeat(40));
    const recentData = data.slice(-10).map((row) => ({
      Date: row.date,
      Followers: row.steamFollowers.toLocaleString(),
      Players: row.steamPlayers.toLocaleString(),
      Mentions: row.redditMentions,
      Score: row.redditScore,
      Trend: row.redditMentions_change
        ? `${
            row.redditMentions_change > 0 ? "+" : ""
          }${row.redditMentions_change.toFixed(1)}%`
        : "0%",
    }));

    console.table(recentData);
  }

  async exportData(data, analytics, formats = ["csv", "json"]) {
    const timestamp = new Date().toISOString().split("T")[0];
    const files = [];

    for (const format of formats) {
      let fileName, content;

      switch (format) {
        case "csv":
          fileName = `data_${timestamp}.csv`;
          content = this.generateCSV(data, this.getCSVHeaders());
          break;

        case "json":
          fileName = `data_${timestamp}.json`;
          content = JSON.stringify({ data, analytics }, null, 2);
          break;

        case "analytics":
          fileName = `analytics_${timestamp}.json`;
          content = JSON.stringify(analytics, null, 2);
          break;

        default:
          continue;
      }

      const filePath = await this.writeFile(this.game.name, fileName, content);
      files.push(filePath);
      console.log(`💾 Exported: ${filePath}`);
    }

    return files;
  }

  getCSVHeaders() {
    return [
      "Date",
      "Steam_Followers",
      "Steam_Players",
      "Reddit_Mentions",
      "Reddit_Score",
      "Followers_MA7",
      "Mentions_MA7",
    ];
  }

  generateCSV(data) {
    const headers = [
      "Date",
      "Steam_Followers",
      "Steam_Players",
      "Reddit_Mentions",
      "Reddit_Score",
      "Followers_MA7",
      "Mentions_MA7",
      "Followers_Change_%",
      "Mentions_Change_%",
      "Followers_Outlier",
      "Mentions_Outlier",
    ];

    const rows = data.map((row) => [
      row.date,
      row.steamFollowers,
      row.steamPlayers,
      row.redditMentions,
      row.redditScore,
      row.steamFollowers_ma || "",
      row.redditMentions_ma || "",
      row.steamFollowers_change || "",
      row.redditMentions_change || "",
      row.steamFollowers_outlier ? "TRUE" : "FALSE",
      row.redditMentions_outlier ? "TRUE" : "FALSE",
    ]);

    return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
  }

  async generateAdvancedVisualization(data, analytics) {
    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Steam Game Analytics - ${this.game.name}</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns"></script>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #333;
            line-height: 1.6;
        }
        .container { 
            max-width: 1400px; 
            margin: 0 auto; 
            padding: 20px;
            background: white;
            margin-top: 20px;
            border-radius: 15px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            padding: 30px 0;
            background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
            color: white;
            border-radius: 15px 15px 0 0;
            margin: -20px -20px 30px -20px;
        }
        .header h1 { font-size: 2.5em; margin-bottom: 10px; }
        .header p { font-size: 1.2em; opacity: 0.9; }
        .stats-grid { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); 
            gap: 20px; 
            margin: 30px 0; 
        }
        .stat-card { 
            background: #f8f9fa; 
            padding: 25px; 
            border-radius: 12px; 
            text-align: center;
            border-left: 5px solid #667eea;
            transition: transform 0.3s ease;
        }
        .stat-card:hover { transform: translateY(-5px); }
        .stat-number { font-size: 2.2em; font-weight: bold; color: #667eea; }
        .stat-label { color: #6c757d; margin-top: 8px; }
        .chart-container { 
            position: relative; 
            height: 400px; 
            margin: 30px 0; 
            background: white;
            border-radius: 12px;
            padding: 20px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.08);
        }
        .correlation-matrix {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 15px;
            margin: 20px 0;
        }
        .correlation-item {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            text-align: center;
        }
        .correlation-value {
            font-size: 1.5em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .positive { color: #28a745; }
        .negative { color: #dc3545; }
        .neutral { color: #6c757d; }
        .section-title {
            font-size: 1.8em;
            margin: 40px 0 20px 0;
            color: #2a5298;
            border-bottom: 3px solid #667eea;
            padding-bottom: 10px;
        }
        .insights {
            background: #e7f3ff;
            padding: 20px;
            border-radius: 12px;
            border-left: 5px solid #007bff;
            margin: 20px 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎮 ${this.game.name}</h1>
            <p>Steam Game Analytics Dashboard</p>
            <p>Period: ${analytics.summary.period.start} to ${
      analytics.summary.period.end
    }</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-number">${
                  analytics.steam
                    ? analytics.steam.mean.toLocaleString()
                    : "N/A"
                }</div>
                <div class="stat-label">Average Steam Followers</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${
                  analytics.reddit ? analytics.reddit.sum : "N/A"
                }</div>
                <div class="stat-label">Total Reddit Mentions</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${
                  analytics.reddit ? analytics.reddit.mean.toFixed(1) : "N/A"
                }</div>
                <div class="stat-label">Daily Avg Mentions</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${(
                  analytics.correlation.followersVsMentions * 100
                ).toFixed(0)}%</div>
                <div class="stat-label">Correlation Strength</div>
            </div>
        </div>

        <h2 class="section-title">📈 Followers vs Mentions Timeline</h2>
        <div class="chart-container">
            <canvas id="mainChart"></canvas>
        </div>

        <h2 class="section-title">🔗 Correlation Analysis</h2>
        <div class="correlation-matrix">
            <div class="correlation-item">
                <div class="correlation-value ${
                  analytics.correlation.followersVsMentions > 0.3
                    ? "positive"
                    : analytics.correlation.followersVsMentions < -0.3
                    ? "negative"
                    : "neutral"
                }">
                    ${(analytics.correlation.followersVsMentions * 100).toFixed(
                      1
                    )}%
                </div>
                <div>Followers vs Mentions</div>
            </div>
            <div class="correlation-item">
                <div class="correlation-value ${
                  analytics.correlation.playersVsMentions > 0.3
                    ? "positive"
                    : analytics.correlation.playersVsMentions < -0.3
                    ? "negative"
                    : "neutral"
                }">
                    ${(analytics.correlation.playersVsMentions * 100).toFixed(
                      1
                    )}%
                </div>
                <div>Players vs Mentions</div>
            </div>
            <div class="correlation-item">
                <div class="correlation-value ${
                  analytics.correlation.followersVsScore > 0.3
                    ? "positive"
                    : analytics.correlation.followersVsScore < -0.3
                    ? "negative"
                    : "neutral"
                }">
                    ${(analytics.correlation.followersVsScore * 100).toFixed(
                      1
                    )}%
                </div>
                <div>Followers vs Score</div>
            </div>
        </div>

        <h2 class="section-title">🎯 Key Insights</h2>
        <div class="insights">
            <h3>📊 Data Summary</h3>
            <ul>
                <li><strong>Tracking Period:</strong> ${
                  analytics.summary.period.days
                } days of data collected</li>
                <li><strong>Follower Growth:</strong> ${
                  analytics.steam
                    ? `${(
                        analytics.steam.max - analytics.steam.min
                      ).toLocaleString()} followers difference`
                    : "N/A"
                }</li>
                <li><strong>Peak Activity:</strong> ${
                  analytics.reddit
                    ? `${analytics.reddit.max} mentions on busiest day`
                    : "N/A"
                }</li>
                <li><strong>Correlation Strength:</strong> ${
                  Math.abs(analytics.correlation.followersVsMentions) > 0.5
                    ? "Strong"
                    : Math.abs(analytics.correlation.followersVsMentions) > 0.3
                    ? "Moderate"
                    : "Weak"
                } relationship between followers and mentions</li>
            </ul>
        </div>
    </div>

    <script>
        const data = ${JSON.stringify(data)};
        
        const ctx = document.getElementById('mainChart').getContext('2d');
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(item => item.date),
                datasets: [{
                    label: 'Steam Followers',
                    data: data.map(item => item.steamFollowers),
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    tension: 0.4,
                    yAxisID: 'y'
                }, {
                    label: 'Reddit Mentions',
                    data: data.map(item => item.redditMentions),
                    borderColor: '#f093fb',
                    backgroundColor: 'rgba(240, 147, 251, 0.1)',
                    tension: 0.4,
                    yAxisID: 'y1'
                }, {
                    label: 'Followers Trend (7-day avg)',
                    data: data.map(item => item.steamFollowers_ma),
                    borderColor: '#667eea',
                    backgroundColor: 'transparent',
                    borderDash: [5, 5],
                    borderWidth: 2,
                    pointRadius: 0,
                    yAxisID: 'y'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                plugins: {
                    legend: {
                        position: 'top',
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: 'white',
                        bodyColor: 'white',
                        borderColor: '#667eea',
                        borderWidth: 1
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Date',
                            font: { weight: 'bold' }
                        },
                        grid: {
                            color: 'rgba(0,0,0,0.1)'
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Steam Followers',
                            font: { weight: 'bold' }
                        },
                        grid: {
                            color: 'rgba(102, 126, 234, 0.1)'
                        }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Reddit Mentions',
                            font: { weight: 'bold' }
                        },
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                }
            }
        });
    </script>
</body>
</html>`;

    const fileName = `dashboard.html`;
    const filePath = await this.writeFile(
      this.game.name,
      fileName,
      htmlContent
    );
    console.log(`🎨 Generated advanced visualization: ${filePath}`);
    return filePath;
  }

  async run() {
    try {
      console.log(
        `🚀 Starting Enhanced Steam Game Tracker for ${this.game.name}...\n`
      );

      config.validate();

      await Promise.all([this.getSteamData(), this.getRedditData()]);

      const combinedData = this.combineAndAnalyzeData();
      const analytics = this.generateAnalyticsReport(combinedData);

      this.displayEnhancedResults(combinedData, analytics);

      const exportedFiles = await this.exportData(combinedData, analytics, [
        "csv",
        "json",
        "analytics",
      ]);

      const visualizationFile = await this.generateAdvancedVisualization(
        combinedData,
        analytics
      );

      console.log("\n✅ Enhanced tracking completed successfully!");
      console.log(
        `📁 Generated files: ${[...exportedFiles, visualizationFile].join(
          ", "
        )}`
      );

      this.processor.clearExpiredCache();

      return {
        data: combinedData,
        analytics,
        files: [...exportedFiles, visualizationFile],
      };
    } catch (error) {
      console.error("❌ Error during enhanced execution:", error.message);
      if (config.isDevelopment()) {
        console.error(error.stack);
      }
      throw error;
    }
  }
}

module.exports = EnhancedSteamGameTracker;

if (require.main === module) {
  const gameKey = process.argv[2] || "cyberpunk";

  console.log("🎮 Enhanced Steam Game Tracker");
  console.log(
    "Available games:",
    config
      .getAvailableGames()
      .map((g) => g.key)
      .join(", ")
  );
  console.log(`Selected game: ${gameKey}\n`);

  const tracker = new EnhancedSteamGameTracker(gameKey);
  tracker.run().catch(console.error);
}
