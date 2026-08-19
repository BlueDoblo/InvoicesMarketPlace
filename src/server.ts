import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import path from 'path';
import passport from './lib/passport';
import authRouter     from './routes/auth';
import adminRouter    from './routes/admin';
import facturasRouter from './routes/facturas';

const app  = express();
const PORT = process.env.PORT ?? 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret:            process.env.SESSION_SECRET ?? 'dev-secret-cambiar',
  resave:            false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure:   false,   // ← false aunque uses HTTPS en Codespaces
    sameSite: 'lax',   // ← necesario para el redirect de Google
    maxAge:   7 * 24 * 3600000,
  },
}));

app.use(passport.initialize());
app.use(passport.session());

app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(authRouter);
app.use(adminRouter);
app.use(facturasRouter);

// SPA fallback
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

app.listen(PORT, () => {
  console.log(`\n🌿 Yerbal corriendo en http://localhost:${PORT}\n`);
});
