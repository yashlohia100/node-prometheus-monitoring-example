import express from 'express';
import promClient from 'prom-client';
import responseTime from 'response-time';
import { createLogger } from 'winston';
import LokiTransport from 'winston-loki';
import { doSomeHeavyTask } from './util.js';

const app = express();

// -----------------------------------------------------------------------------
// Logger Configuration
// -----------------------------------------------------------------------------

const logger = createLogger({
  transports: [new LokiTransport({ host: 'http://localhost:3100' })],
});

// -----------------------------------------------------------------------------
// Prometheus Metrics Configuration
// -----------------------------------------------------------------------------

// Create a Prometheus registry to hold all metrics
const register = new promClient.Registry();

// Collect default system metrics like CPU usage, memory, etc.
promClient.collectDefaultMetrics({ register });

// -----------------------------------------------------------------------------
// Custom Metric: HTTP Request Counter
// -----------------------------------------------------------------------------

// Define a counter metric to track the total number of HTTP requests
// Labeled by HTTP method, route path, and response status code
const httpRequestCounter = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
});

// Register the counter metric with the registry
register.registerMetric(httpRequestCounter);

// Middleware to increment the request counter after each response is sent
app.use((req, res, next) => {
  res.on('finish', () => {
    httpRequestCounter
      .labels({
        method: req.method,
        route: req.path,
        status: res.statusCode.toString(),
      })
      .inc();
  });
  next();
});

// -----------------------------------------------------------------------------
// Custom Metric: HTTP Response Time Histogram
// -----------------------------------------------------------------------------

// Define a histogram metric to measure response times of HTTP requests
// Labeled by HTTP method, route path, and response status code
const responseTimeHistogram = new promClient.Histogram({
  name: 'http_response_time',
  help: 'Response time for each HTTP request',
  labelNames: ['method', 'route', 'status'],
  // buckets: [1, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000],
  buckets: Array.from({ length: 21 }, (_, i) => i * 100 || 1),
});

// Register the histogram metric with the registry
register.registerMetric(responseTimeHistogram);

// Middleware to observe and record the response time of each request
app.use(
  responseTime((req, res, time) => {
    responseTimeHistogram
      .labels({
        method: req.method,
        route: req.path,
        status: res.statusCode.toString(),
      })
      .observe(time);
  })
);

// -----------------------------------------------------------------------------
// Application Routes
// -----------------------------------------------------------------------------

app.get('/', (req, res) => {
  logger.info('Request came on / route');
  res.status(200).json({ message: 'Hello from the server!' });
});

app.get('/slow', async (req, res) => {
  logger.info('Request came on /slow route');
  try {
    const timeTaken = await doSomeHeavyTask();

    res.status(200).json({
      status: 'success',
      message: `Heavy task completed in ${timeTaken}ms.`,
    });
  } catch (error) {
    logger.error('Something went wrong');
    res.status(500).json({
      status: 'error',
      message: 'Something went wrong!',
    });
  }
});

// Endpoint for Prometheus to scrape metrics
app.get('/metrics', async (req, res) => {
  const metrics = await register.metrics();
  res.setHeader('Content-Type', register.contentType);
  res.status(200).send(metrics);
});

// -----------------------------------------------------------------------------
// Start the server
// -----------------------------------------------------------------------------

const port = 8000;

app.listen(port, () => {
  console.log(`Server is listening on port ${port}...`);
});
