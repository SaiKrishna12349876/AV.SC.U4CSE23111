{
  "notifications": [
    {
      "ID": "<uuid>",
      "Type": "Placement | Result | Event",
      "Message": "<string>",
      "Timestamp": "YYYY-MM-DD HH:MM:SS"
    }
  ]
}

// logging_middleware/middleware.js
// Logging middleware for the campus notification platform

const fs   = require("fs");
const path = require("path");

/**
 * Returns an Express-compatible logging middleware.
 * Logs method, URL, status, response time, and body size to console + file.
 *
 * Usage:
 *   const { createLogger } = require('./logging_middleware/middleware');
 *   app.use(createLogger());
 */
function createLogger(options = {}) {
  const logFile = options.logFile || path.join(__dirname, "requests.log");

  return function logger(req, res, next) {
    const start = Date.now();

    res.on("finish", () => {
      const duration = Date.now() - start;
      const entry = {
        timestamp:    new Date().toISOString(),
        method:       req.method,
        url:          req.originalUrl || req.url,
        status:       res.statusCode,
        responseTime: `${duration}ms`,
        contentLength: res.get("Content-Length") || "-",
        userAgent:    req.headers["user-agent"] || "-",
      };

      const line = JSON.stringify(entry);
      console.log(line);

      fs.appendFile(logFile, line + "\n", (err) => {
        if (err) console.error("[Logger] Failed to write log:", err.message);
      });
    });

    next();
  };
}

module.exports = { createLogger };

# logging_middleware

Express-compatible request logging middleware for the campus notification platform.

## Usage

```js
const express = require("express");
const { createLogger } = require("./logging_middleware/middleware");

const app = express();
app.use(createLogger());

{
  "timestamp":    "2026-04-22T17:51:30.000Z",
  "method":       "GET",
  "url":          "/evaluation-service/notifications",
  "status":       200,
  "responseTime": "45ms",
  "contentLength": "1248",
  "userAgent":    "Mozilla/5.0 ..."
}