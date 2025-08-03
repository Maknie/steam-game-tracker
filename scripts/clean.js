const fs = require("fs").promises;
const path = require("path");

/**
 * Clean script to remove all generated files and folders
 */
async function cleanOutput() {
  const outputDir = "output";

  try {
    // Check if output directory exists
    try {
      await fs.access(outputDir);
    } catch {
      console.log("✅ Output directory doesn't exist - nothing to clean");
      return;
    }

    // Remove the entire output directory recursively
    await fs.rm(outputDir, { recursive: true, force: true });
    console.log("✅ Successfully cleaned output directory");
  } catch (error) {
    console.error("❌ Error cleaning output directory:", error.message);
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  cleanOutput().catch(console.error);
}

module.exports = cleanOutput;
