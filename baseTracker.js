const FileOrganizer = require("./fileUtils");

class BaseTracker {
  constructor(config) {
    this.config = config;
    this.fileOrganizer = new FileOrganizer();
    this.data = {};
  }

  async writeFile(gameName, fileName, content) {
    return await this.fileOrganizer.writeOrganizedFile(
      gameName,
      fileName,
      content
    );
  }

  generateCSV(data, headers) {
    const csvRows = data.map((row) =>
      headers.map((header) => row[header]).join(",")
    );
    return [headers.join(","), ...csvRows].join("\n");
  }

  generateMockData(baseValue, days = 30, variation = 0.1) {
    const data = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const randomVariation = (Math.random() - 0.5) * 2 * variation;
      const value = Math.max(0, baseValue * (1 + randomVariation));

      data.push({
        date: date.toISOString().split("T")[0],
        value: Math.floor(value),
      });
    }

    return data;
  }
}

module.exports = BaseTracker;
