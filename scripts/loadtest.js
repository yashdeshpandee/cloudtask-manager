// Load test: 500 concurrent connections hitting the task list for 20 seconds.
// Usage: start the API (npm run server), then `npm run loadtest`.
// Point it elsewhere with: TARGET=https://your-app.vercel.app npm run loadtest
import autocannon from 'autocannon';

const target = process.env.TARGET || 'http://localhost:4000';

const login = await fetch(`${target}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'manager@cloudtask.dev', password: 'demo1234' }),
}).then((r) => r.json());

const result = await autocannon({
  url: `${target}/api/tasks`,
  connections: 500,
  duration: 20,
  headers: { authorization: `Bearer ${login.token}` },
});

console.log(autocannon.printResult(result));
