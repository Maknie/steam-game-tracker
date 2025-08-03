require("dotenv").config();

class Config {
  constructor() {
    this.games = {
      cyberpunk: { appId: "1091500", name: "Cyberpunk 2077" },
      "elden-ring": { appId: "1245620", name: "Elden Ring" },
      witcher3: { appId: "292030", name: "The Witcher 3" },
      cs2: { appId: "730", name: "Counter-Strike 2" },
      gtav: { appId: "271590", name: "Grand Theft Auto V" },
      dota2: { appId: "570", name: "Dota 2" },
      pubg: { appId: "578080", name: "PUBG: BATTLEGROUNDS" },
      apex: { appId: "1172470", name: "Apex Legends" },
      terraria: { appId: "105600", name: "Terraria" },
      stardew: { appId: "413150", name: "Stardew Valley" },
    };

    this.apis = {
      steam: {
        baseUrl: "https://store.steampowered.com/api",
        apiKey: process.env.STEAM_API_KEY,
        rateLimit: parseInt(process.env.STEAM_RATE_LIMIT) || 100,
        timeout: 10000,
      },
      reddit: {
        baseUrl: "https://www.reddit.com",
        clientId: process.env.REDDIT_CLIENT_ID,
        clientSecret: process.env.REDDIT_CLIENT_SECRET,
        userAgent: "SteamGameTracker/1.0",
        rateLimit: parseInt(process.env.REDDIT_RATE_LIMIT) || 60,
        maxPosts: parseInt(process.env.MAX_REDDIT_POSTS) || 100,
      },
      twitter: {
        baseUrl: "https://api.twitter.com/2",
        bearerToken: process.env.TWITTER_BEARER_TOKEN,
        apiKey: process.env.TWITTER_API_KEY,
        apiSecret: process.env.TWITTER_API_SECRET,
        rateLimit: parseInt(process.env.TWITTER_RATE_LIMIT) || 180,
      },
      youtube: {
        baseUrl: "https://www.googleapis.com/youtube/v3",
        apiKey: process.env.YOUTUBE_API_KEY,
        rateLimit: 10000, // per day
      },
    };

    this.app = {
      environment: process.env.NODE_ENV || "development",
      port: parseInt(process.env.PORT) || 3000,
      logLevel: process.env.LOG_LEVEL || "info",
      defaultDays: parseInt(process.env.DEFAULT_DAYS_HISTORY) || 30,
      enableCaching: process.env.ENABLE_CACHING === "true",
      cacheTTL: parseInt(process.env.CACHE_TTL) || 3600,
    };

    this.database = {
      url: process.env.DATABASE_URL,
      redis: process.env.REDIS_URL,
    };

    this.notifications = {
      slack: process.env.SLACK_WEBHOOK_URL,
      email: process.env.EMAIL_SERVICE_API_KEY,
    };
  }

  getGame(identifier) {
    if (this.games[identifier]) {
      return this.games[identifier];
    }

    const gameByAppId = Object.values(this.games).find(
      (game) => game.appId === identifier
    );
    if (gameByAppId) {
      return gameByAppId;
    }

    return null;
  }

  getAvailableGames() {
    return Object.entries(this.games).map(([key, game]) => ({
      key,
      appId: game.appId,
      name: game.name,
    }));
  }

  validate() {
    const errors = [];

    if (this.app.environment === "production") {
      if (!this.database.url) {
        errors.push("DATABASE_URL is required in production");
      }
    }

    if (this.apis.reddit.clientId && !this.apis.reddit.clientSecret) {
      errors.push(
        "REDDIT_CLIENT_SECRET is required when REDDIT_CLIENT_ID is provided"
      );
    }

    if (this.apis.twitter.apiKey && !this.apis.twitter.apiSecret) {
      errors.push(
        "TWITTER_API_SECRET is required when TWITTER_API_KEY is provided"
      );
    }

    if (this.app.defaultDays < 1 || this.app.defaultDays > 365) {
      errors.push("DEFAULT_DAYS_HISTORY must be between 1 and 365");
    }

    if (errors.length > 0) {
      throw new Error(`Configuration validation failed:\n${errors.join("\n")}`);
    }

    return true;
  }

  getApiConfig(apiName) {
    return this.apis[apiName] || null;
  }

  isDevelopment() {
    return this.app.environment === "development";
  }

  isProduction() {
    return this.app.environment === "production";
  }

  getRateLimit(apiName) {
    const apiConfig = this.getApiConfig(apiName);
    return apiConfig ? apiConfig.rateLimit : 60; // default
  }

  toObject() {
    return {
      games: this.games,
      apis: this.apis,
      app: this.app,
      database: this.database,
      notifications: this.notifications,
    };
  }
}

module.exports = new Config();
