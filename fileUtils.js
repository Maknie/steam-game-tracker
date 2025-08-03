const fs = require("fs").promises;
const path = require("path");

class FileOrganizer {
  constructor(outputDir = "output") {
    this.outputDir = outputDir;
  }

  /**
   * Get the organized file path for a game
   * @param {string} gameName - The name of the game
   * @param {string} fileName - The file name
   * @returns {string} The full path including output/game-name/file
   */
  getOrganizedPath(gameName, fileName) {
    const sanitizedGameName = this.sanitizeGameName(gameName);
    const gameDir = path.join(this.outputDir, sanitizedGameName);
    return path.join(gameDir, fileName);
  }

  /**
   * Sanitize game name for folder naming
   * @param {string} gameName - The game name
   * @returns {string} Sanitized folder name
   */
  sanitizeGameName(gameName) {
    return gameName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  }

  /**
   * Ensure the output directory structure exists
   * @param {string} gameName - The game name
   * @returns {Promise<string>} The game directory path
   */
  async ensureOutputDir(gameName) {
    const sanitizedGameName = this.sanitizeGameName(gameName);
    const gameDir = path.join(this.outputDir, sanitizedGameName);

    try {
      await fs.mkdir(gameDir, { recursive: true });
      return gameDir;
    } catch (error) {
      console.error(`Error creating directory ${gameDir}:`, error.message);
      throw error;
    }
  }

  /**
   * Write file to organized location
   * @param {string} gameName - The game name
   * @param {string} fileName - The file name
   * @param {string} content - The file content
   * @returns {Promise<string>} The full file path
   */
  async writeOrganizedFile(gameName, fileName, content) {
    const filePath = this.getOrganizedPath(gameName, fileName);
    await this.ensureOutputDir(gameName);
    await fs.writeFile(filePath, content);
    return filePath;
  }

  /**
   * Get all generated files for cleanup
   * @returns {Promise<string[]>} Array of file paths
   */
  async getAllGeneratedFiles() {
    try {
      const files = [];
      if (await this.directoryExists(this.outputDir)) {
        const gameDirs = await fs.readdir(this.outputDir);
        for (const gameDir of gameDirs) {
          const gamePath = path.join(this.outputDir, gameDir);
          const gameFiles = await fs.readdir(gamePath);
          files.push(...gameFiles.map((file) => path.join(gamePath, file)));
        }
      }
      return files;
    } catch (error) {
      console.error("Error getting generated files:", error.message);
      return [];
    }
  }

  /**
   * Check if directory exists
   * @param {string} dirPath - Directory path
   * @returns {Promise<boolean>} True if directory exists
   */
  async directoryExists(dirPath) {
    try {
      await fs.access(dirPath);
      return true;
    } catch {
      return false;
    }
  }

  async getFileStats(gameName) {
    const gameDir = path.join(this.outputDir, this.sanitizeGameName(gameName));
    try {
      const files = await fs.readdir(gameDir);
      return {
        gameName,
        fileCount: files.length,
        files: files.map((file) => ({
          name: file,
          path: path.join(gameDir, file),
          size: fs.statSync(path.join(gameDir, file)).size,
        })),
      };
    } catch {
      return { gameName, fileCount: 0, files: [] };
    }
  }

  async getAllGames() {
    try {
      const gameDirs = await fs.readdir(this.outputDir);
      return gameDirs.map((dir) => this.sanitizeGameName(dir));
    } catch {
      return [];
    }
  }
}

module.exports = FileOrganizer;
