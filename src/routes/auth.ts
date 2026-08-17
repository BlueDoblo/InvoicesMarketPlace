import { Router } from 'express';
import passport from '../lib/passport';

const router = Router();

router.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/?error=auth' }),
  (req, res) => {
    const u = req.user as any;
    const base = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    if (u.estadoCuenta === 'PENDIENTE_APROBACION') return res.redirect(`${base}/?estado=pendiente`);
    if (['RECHAZADA','SUSPENDIDA'].includes(u.estadoCuenta)) return res.redirect(`${base}/?estado=denegado`);
    res.redirect(`${base}/`);
  }
);

router.post('/logout', (req, res, next) => {
  req.logout((err) => { if (err) return next(err); res.redirect('/'); });
});

router.get('/api/me', (req, res) => {
  if (!req.isAuthenticated()) return res.json({ autenticado: false });
  const u = req.user as any;
  res.json({ autenticado: true, id: u.id, nombre: u.nombre, email: u.email, avatarUrl: u.avatarUrl, rol: u.rol, estadoCuenta: u.estadoCuenta });
});

export default router;
