// Local API server for development and Docker. On Vercel, api/index.js serves the same app.
import app from './app.js';

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => {
  console.log(`CloudTask API listening on http://localhost:${port}`);
});
