const SteamGameTracker = require("./index.js");

async function testDifferentGames() {
  const games = [
    {
      steamAppId: "1245620",
      gameName: "Elden Ring",
      description: "Popular souls-like RPG",
    },
    {
      steamAppId: "292030",
      gameName: "The Witcher 3",
      description: "Classic RPG",
    },
    {
      steamAppId: "730",
      gameName: "Counter-Strike 2",
      description: "Popular FPS game",
    },
    {
      steamAppId: "1091500",
      gameName: "Cyberpunk 2077",
      description: "Futuristic RPG",
    },
  ];

  console.log("=== TESTING MULTIPLE GAMES ===\n");

  for (const game of games) {
    console.log(`\n🎮 Testing: ${game.gameName} (${game.description})`);
    console.log(`Steam App ID: ${game.steamAppId}`);
    console.log("─".repeat(50));

    try {
      const tracker = new SteamGameTracker();

      tracker.config.steamAppId = game.steamAppId;
      tracker.config.gameName = game.gameName;

      await tracker.getSteamFollowerData();
      await tracker.getRedditMentions();

      const combinedData = tracker.combineData();

      const totalMentions = combinedData.reduce(
        (sum, row) => sum + row.redditMentions,
        0
      );
      const avgMentions = totalMentions / combinedData.length;
      const followerGrowth =
        combinedData[combinedData.length - 1]?.steamFollowers -
        combinedData[0]?.steamFollowers;

      console.log(`✅ Success!`);
      console.log(`   Data points: ${combinedData.length} days`);
      console.log(`   Total Reddit mentions: ${totalMentions}`);
      console.log(`   Average daily mentions: ${avgMentions.toFixed(1)}`);
      console.log(
        `   Simulated follower growth: ${followerGrowth?.toLocaleString()}`
      );

      const fileName = await tracker.saveToCSV(combinedData);
      console.log(`   Saved to: ${fileName}`);
    } catch (error) {
      console.log(`❌ Error testing ${game.gameName}: ${error.message}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  console.log("\n=== TESTING COMPLETED ===");
  console.log("Check the generated CSV files for detailed data.");
}

async function testErrorHandling() {
  console.log("\n=== TESTING ERROR HANDLING ===");

  const tracker = new SteamGameTracker();
  tracker.config.steamAppId = "999999999"; // Invalid App ID
  tracker.config.gameName = "NonExistent Game";

  try {
    await tracker.run();
    console.log("✅ Error handling test passed - app continued with mock data");
  } catch (error) {
    console.log("❌ Unexpected error:", error.message);
  }
}

async function performanceTest() {
  console.log("\n=== PERFORMANCE TEST ===");

  const startTime = Date.now();
  const tracker = new SteamGameTracker();

  await tracker.run();

  const endTime = Date.now();
  const duration = (endTime - startTime) / 1000;

  console.log(`⏱️  Execution time: ${duration.toFixed(2)} seconds`);

  if (duration < 10) {
    console.log("✅ Performance: Excellent (< 10s)");
  } else if (duration < 30) {
    console.log("✅ Performance: Good (< 30s)");
  } else {
    console.log("⚠️  Performance: Could be improved (> 30s)");
  }
}

async function runAllTests() {
  console.log("🧪 Starting comprehensive tests...\n");

  try {
    await testDifferentGames();

    await testErrorHandling();

    await performanceTest();

    console.log("\n🎉 All tests completed!");
    console.log("\nGenerated files:");
    console.log("- Multiple CSV files with game data");
    console.log("- HTML visualization files");
    console.log("\nTo run individual tests:");
    console.log("- node test.js games     # Test different games");
    console.log("- node test.js errors    # Test error handling");
    console.log("- node test.js perf      # Performance test");
  } catch (error) {
    console.error("❌ Test suite failed:", error.message);
  }
}

const testType = process.argv[2];

switch (testType) {
  case "games":
    testDifferentGames();
    break;
  case "errors":
    testErrorHandling();
    break;
  case "perf":
    performanceTest();
    break;
  default:
    runAllTests();
}
