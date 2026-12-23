import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';

// Signing secret: JWT_SECRET if set. Otherwise it is derived from the private DATABASE_URL,
// so every serverless instance shares the same secret without a separate variable.
// The fixed fallback is only used by the in-memory local demo.
const SECRET =
  process.env.JWT_SECRET ||
  (process.env.DATABASE_URL
    ? createHash('sha256').update(`cloudtask-jwt|${process.env.DATABASE_URL}`).digest('hex')
    : 'dev-only-secret-change-me');
const EXPIRES_IN = '8h';

export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, name: user.name }, SECRET, { expiresIn: EXPIRES_IN });
}

/** Rejects requests without a valid "Authorization: Bearer <token>" header. */
export function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Sign in to continue.' });
  }
  try {
    const payload = jwt.verify(token, SECRET);
    req.user = { id: payload.sub, role: payload.role, name: payload.name };
    next();
  } catch {
    res.status(401).json({ error: 'Your session has expired. Sign in again.' });
  }
}

/** Role-based access control: only the listed roles may continue. */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Your role does not allow this action.' });
    }
    next();
  };
}
