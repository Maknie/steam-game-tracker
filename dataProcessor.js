class DataProcessor {
  constructor() {
    this.cache = new Map();
  }

  normalizeDate(date) {
    if (typeof date === "string") {
      return new Date(date).toISOString().split("T")[0];
    }
    if (date instanceof Date) {
      return date.toISOString().split("T")[0];
    }
    if (typeof date === "number") {
      return new Date(date * 1000).toISOString().split("T")[0];
    }
    throw new Error(`Invalid date format: ${date}`);
  }

  generateDateRange(startDate, endDate) {
    const dates = [];
    const current = new Date(startDate);
    const end = new Date(endDate);

    while (current <= end) {
      dates.push(this.normalizeDate(current));
      current.setDate(current.getDate() + 1);
    }

    return dates;
  }

  fillMissingDates(data, startDate, endDate, defaultValue = 0) {
    const dateRange = this.generateDateRange(startDate, endDate);
    const dataMap = new Map(data.map((item) => [item.date, item]));

    return dateRange.map((date) => {
      if (dataMap.has(date)) {
        return dataMap.get(date);
      } else {
        return { date, value: defaultValue };
      }
    });
  }

  combineDatasets(datasets, fillMissing = true) {
    const allDates = new Set();
    const dataMaps = [];

    datasets.forEach((dataset, index) => {
      const map = new Map();
      dataset.data.forEach((item) => {
        const date = this.normalizeDate(item.date);
        allDates.add(date);
        map.set(date, item);
      });
      dataMaps.push({
        name: dataset.name,
        map,
        defaultValue: dataset.defaultValue || 0,
      });
    });

    const sortedDates = Array.from(allDates).sort();

    return sortedDates.map((date) => {
      const combined = { date };

      dataMaps.forEach(({ name, map, defaultValue }) => {
        if (map.has(date)) {
          const item = map.get(date);
          Object.keys(item).forEach((key) => {
            if (key !== "date") {
              combined[`${name}_${key}`] = item[key];
            }
          });
        } else if (fillMissing) {
          combined[`${name}_value`] = defaultValue;
        }
      });

      return combined;
    });
  }

  calculateMovingAverage(data, windowSize = 7, valueKey = "value") {
    if (data.length < windowSize) {
      return data.map((item) => ({
        ...item,
        [`${valueKey}_ma`]: item[valueKey],
      }));
    }

    return data.map((item, index) => {
      const start = Math.max(0, index - windowSize + 1);
      const window = data.slice(start, index + 1);
      const average =
        window.reduce((sum, d) => sum + (d[valueKey] || 0), 0) / window.length;

      return {
        ...item,
        [`${valueKey}_ma`]: Math.round(average * 100) / 100,
      };
    });
  }

  calculatePercentageChange(data, valueKey = "value", periods = 1) {
    return data.map((item, index) => {
      if (index < periods) {
        return { ...item, [`${valueKey}_change`]: 0 };
      }

      const currentValue = item[valueKey] || 0;
      const previousValue = data[index - periods][valueKey] || 0;

      const change =
        previousValue === 0
          ? 0
          : ((currentValue - previousValue) / previousValue) * 100;

      return {
        ...item,
        [`${valueKey}_change`]: Math.round(change * 100) / 100,
      };
    });
  }

  detectOutliers(data, valueKey = "value") {
    const values = data
      .map((item) => item[valueKey] || 0)
      .sort((a, b) => a - b);
    const q1Index = Math.floor(values.length * 0.25);
    const q3Index = Math.floor(values.length * 0.75);

    const q1 = values[q1Index];
    const q3 = values[q3Index];
    const iqr = q3 - q1;

    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;

    return data.map((item) => {
      const value = item[valueKey] || 0;
      const isOutlier = value < lowerBound || value > upperBound;

      return {
        ...item,
        [`${valueKey}_outlier`]: isOutlier,
      };
    });
  }

  calculateCorrelation(data, xKey, yKey) {
    const validData = data.filter(
      (item) => item[xKey] !== undefined && item[yKey] !== undefined
    );

    if (validData.length < 2) {
      return 0;
    }

    const n = validData.length;
    const xValues = validData.map((item) => item[xKey]);
    const yValues = validData.map((item) => item[yKey]);

    const xMean = xValues.reduce((sum, val) => sum + val, 0) / n;
    const yMean = yValues.reduce((sum, val) => sum + val, 0) / n;

    let numerator = 0;
    let xDenominator = 0;
    let yDenominator = 0;

    for (let i = 0; i < n; i++) {
      const xDiff = xValues[i] - xMean;
      const yDiff = yValues[i] - yMean;

      numerator += xDiff * yDiff;
      xDenominator += xDiff * xDiff;
      yDenominator += yDiff * yDiff;
    }

    const denominator = Math.sqrt(xDenominator * yDenominator);

    return denominator === 0 ? 0 : numerator / denominator;
  }

  generateSummaryStats(data, valueKey = "value") {
    const values = data.map((item) => item[valueKey] || 0);

    if (values.length === 0) {
      return null;
    }

    const sortedValues = [...values].sort((a, b) => a - b);
    const sum = values.reduce((acc, val) => acc + val, 0);
    const mean = sum / values.length;

    const variance =
      values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) /
      values.length;
    const stdDev = Math.sqrt(variance);

    const median = this.getPercentile(sortedValues, 50);
    const q1 = this.getPercentile(sortedValues, 25);
    const q3 = this.getPercentile(sortedValues, 75);

    return {
      count: values.length,
      sum: Math.round(sum * 100) / 100,
      mean: Math.round(mean * 100) / 100,
      median: Math.round(median * 100) / 100,
      min: sortedValues[0],
      max: sortedValues[sortedValues.length - 1],
      q1: Math.round(q1 * 100) / 100,
      q3: Math.round(q3 * 100) / 100,
      stdDev: Math.round(stdDev * 100) / 100,
      variance: Math.round(variance * 100) / 100,
    };
  }

  getPercentile(sortedArray, percentile) {
    const index = (percentile / 100) * (sortedArray.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);

    if (lower === upper) {
      return sortedArray[lower];
    }

    const weight = index - lower;
    return sortedArray[lower] * (1 - weight) + sortedArray[upper] * weight;
  }

  groupByTimePeriod(
    data,
    period = "day",
    valueKey = "value",
    aggregation = "sum"
  ) {
    const groups = new Map();

    data.forEach((item) => {
      const date = new Date(item.date);
      let key;

      switch (period) {
        case "week":
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          key = this.normalizeDate(weekStart);
          break;
        case "month":
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
            2,
            "0"
          )}`;
          break;
        case "year":
          key = date.getFullYear().toString();
          break;
        default: // day
          key = this.normalizeDate(date);
      }

      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key).push(item[valueKey] || 0);
    });

    return Array.from(groups.entries())
      .map(([period, values]) => {
        let aggregatedValue;

        switch (aggregation) {
          case "avg":
          case "average":
            aggregatedValue =
              values.reduce((sum, val) => sum + val, 0) / values.length;
            break;
          case "max":
            aggregatedValue = Math.max(...values);
            break;
          case "min":
            aggregatedValue = Math.min(...values);
            break;
          case "count":
            aggregatedValue = values.length;
            break;
          default: // sum
            aggregatedValue = values.reduce((sum, val) => sum + val, 0);
        }

        return {
          period,
          value: Math.round(aggregatedValue * 100) / 100,
          count: values.length,
        };
      })
      .sort((a, b) => a.period.localeCompare(b.period));
  }

  cacheResult(key, data, ttl = 3600) {
    const expiry = Date.now() + ttl * 1000;
    this.cache.set(key, { data, expiry });
  }

  getCached(key) {
    const cached = this.cache.get(key);
    if (!cached) return null;

    if (Date.now() > cached.expiry) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  clearExpiredCache() {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now > value.expiry) {
        this.cache.delete(key);
      }
    }
  }
}

module.exports = DataProcessor;
