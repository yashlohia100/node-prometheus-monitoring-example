// Before creating custom metrics
import express from 'express';
import promClient from 'prom-client';
import { doSomeHeavyTask } from './util.js';

const app = express();

// Create a registry which registers the metrics
const register = new promClient.Registry();

// Enable collection of default metrics
promClient.collectDefaultMetrics({ register });

app.get('/', (req, res) => {
  res.status(200).json({ message: 'Hello from the server!' });
});

app.get('/slow', async (req, res) => {
  try {
    const timeTaken = await doSomeHeavyTask();

    res.status(200).json({
      status: 'success',
      message: `Heavy task completed in ${timeTaken}ms.`,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Something went wrong!',
    });
  }
});

// Send metrics that were collected by prometheus
app.get('/metrics', async (req, res) => {
  const metrics = await register.metrics();
  res.setHeader('Content-Type', register.contentType);
  res.status(200).send(metrics);
});

const port = 8000;

app.listen(port, () => {
  console.log(`Server is listening on port ${port}...`);
});
