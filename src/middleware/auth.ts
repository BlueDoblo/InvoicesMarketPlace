import { Request, Response, NextFunction } from 'express';
import { Rol, EstadoCuenta } from '@prisma/client';

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) return res.status(401).json({ error: 'No autenticado.' });
  next();
}

export function requireActivo(req: Request, res: Response, next: NextFunction) {
  const u = req.user as any;
  if (!u) return res.status(401).json({ error: 'No autenticado.' });
  if (u.estadoCuenta === EstadoCuenta.PENDIENTE_APROBACION) return res.status(403).json({ error: 'Cuenta pendiente de aprobación.', code: 'PENDIENTE' });
  if (u.estadoCuenta !== EstadoCuenta.ACTIVA) return res.status(403).json({ error: 'Cuenta inactiva.', code: 'INACTIVA' });
  next();
}

export function requireRol(...roles: Rol[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const u = req.user as any;
    if (!u || !roles.includes(u.rol)) return res.status(403).json({ error: 'Acceso denegado para tu rol.' });
    next();
  };
}

export const soloAdmin       = [requireRol(Rol.ADMIN)];
export const soloEmisor      = [requireRol(Rol.EMISOR, Rol.ADMIN)];
export const soloPrestamista = [requireRol(Rol.PRESTAMISTA, Rol.ADMIN)];
