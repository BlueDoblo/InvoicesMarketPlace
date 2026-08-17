import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { prisma } from './prisma';
import { Rol, EstadoCuenta } from '@prisma/client';

// Solo registrar la estrategia si las credenciales están configuradas
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy(
    {
      clientID:     process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL:  process.env.GOOGLE_CALLBACK_URL!,
    },
    async (_at, _rt, profile, done) => {
      try {
        const email    = profile.emails?.[0]?.value ?? '';
        const googleId = profile.id;
        let usuario = await prisma.usuario.findUnique({ where: { googleId } });
        if (!usuario) {
          usuario = await prisma.usuario.create({
            data: {
              googleId,
              email,
              nombre:       profile.displayName ?? email,
              avatarUrl:    profile.photos?.[0]?.value,
              rol:          Rol.PENDIENTE,
              estadoCuenta: EstadoCuenta.PENDIENTE_APROBACION,
            },
          });
        }
        return done(null, usuario);
      } catch (err) { return done(err as Error); }
    }
  ));
} else {
  console.warn('⚠️  GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET no configurados. Login con Google deshabilitado.');
}

passport.serializeUser((user: any, done) => done(null, user.id));
passport.deserializeUser(async (id: string, done) => {
  try {
    const u = await prisma.usuario.findUnique({ where: { id } });
    done(null, u ?? false);
  } catch (err) { done(err); }
});

export default passport;