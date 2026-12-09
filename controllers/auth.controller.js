const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

function createAuthController({ adminEmail, adminPassword, jwtSecret }) {
  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be configured.');
  }
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters.');
  }

  const salt = crypto.randomBytes(16);
  const passwordHash = crypto.scryptSync(adminPassword, salt, 64);

  return {
    login(req, res, next) {
      const { email, password } = req.body || {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ error: 'Email dan password wajib diisi.' });
      }

      const candidateHash = crypto.scryptSync(password, salt, 64);
      const passwordMatches = crypto.timingSafeEqual(passwordHash, candidateHash);
      if (email !== adminEmail || !passwordMatches) {
        return res.status(401).json({ error: 'Email atau password salah.' });
      }

      try {
        const token = jwt.sign({ sub: adminEmail }, jwtSecret, { expiresIn: '2h' });
        return res.json({ token, user: { email: adminEmail } });
      } catch (error) {
        return next(error);
      }
    },
  };
}

module.exports = { createAuthController };
