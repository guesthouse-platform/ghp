import 'dotenv/config';
import express, {
  type ErrorRequestHandler,
  type Request,
  type Response,
} from 'express';
import propertiesRouter from './routes/properties';

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'communehub-api',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/properties', propertiesRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Malformed JSON body' },
    });
    return;
  }
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
  });
};
app.use(errorHandler);

app.listen(port, () => {
  console.log(`CommuneHub API listening on http://localhost:${port}`);
});
