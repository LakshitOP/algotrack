import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import session from 'express-session';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import jwt from 'jsonwebtoken';
import { prisma } from './config/prisma';

import authRoutes from './routes/auth.routes';
import userRoutes from './routes/users.routes';
import analyticsRoutes from './routes/analytics.routes';
import submissionsRoutes from './routes/submissions.routes';
import contestsRoutes from './routes/contests.routes';
import recommendationsRoutes from './routes/recommendations.routes';

dotenv.config();

const app: Express = express();
const port = process.env.PORT || 4000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const JWT_SECRET = process.env.JWT_SECRET || 'secret';

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'cpt-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 5 * 60 * 1000 }, // 5 min — only needed for OAuth handshake
  })
);
app.use(passport.initialize());
app.use(passport.session());

// ─── Passport serializers (minimal — JWT is stateless) ────────────────────────
passport.serializeUser((user: any, done) => done(null, user.id));
passport.deserializeUser(async (id: string, done) => {
  const user = await prisma.user.findUnique({ where: { id } });
  done(null, user);
});

// ─── Google OAuth Strategy ────────────────────────────────────────────────────
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

if (
  googleClientId &&
  googleClientSecret &&
  googleClientId !== 'your_google_client_id' &&
  googleClientSecret !== 'your_google_client_secret'
) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL: `${process.env.BACKEND_URL || 'http://localhost:4000'}/api/auth/google/callback`,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) return done(new Error('No email returned from Google'));

          let user = await prisma.user.findFirst({
            where: { OR: [{ email }, { googleId: profile.id }] },
          });

          if (!user) {
            user = await prisma.user.create({
              data: {
                email,
                fullName: profile.displayName || email,
                googleId: profile.id,
                avatarUrl: profile.photos?.[0]?.value,
              },
            });
          } else if (!user.googleId) {
            user = await prisma.user.update({
              where: { id: user.id },
              data: { googleId: profile.id, avatarUrl: profile.photos?.[0]?.value },
            });
          }

          done(null, user);
        } catch (err) {
          done(err as Error);
        }
      }
    )
  );

  // Google OAuth routes
  app.get('/api/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

  app.get(
    '/api/auth/google/callback',
    passport.authenticate('google', { failureRedirect: `${FRONTEND_URL}/login?error=google_failed` }),
    (req: Request, res: Response) => {
      const user = req.user as any;
      const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '72h' });
      const hasProfiles = async () => {
        const count = await prisma.platformProfile.count({ where: { userId: user.id } });
        return count > 0;
      };
      hasProfiles().then((linked) => {
        const redirect = linked ? FRONTEND_URL : `${FRONTEND_URL}/onboarding`;
        res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}&redirect=${encodeURIComponent(redirect)}`);
      });
    }
  );
} else {
  console.warn('[OAuth] Google credentials not configured. /api/auth/google will return 503.');
  app.get('/api/auth/google', (_req, res) => {
    res.status(503).json({
      error: 'Google OAuth not configured',
      setup: 'Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your .env file',
    });
  });
}

// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Competitive Programming Tracker API', version: '2.0.0' });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/submissions', submissionsRoutes);
app.use('/api/contests', contestsRoutes);
app.use('/api/recommendations', recommendationsRoutes);

// ─── 404 catch-all ───────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(port, () => {
  console.log(`[server]: CP Tracker API v2.0 running at http://localhost:${port}`);
  console.log(`[server]: Google OAuth: ${googleClientId && googleClientId !== 'your_google_client_id' ? 'Enabled ✓' : 'Not configured (add GOOGLE_CLIENT_ID)'}`);
});
