import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, requireActivo, soloAdmin } from '../middleware/auth';
import { Rol, EstadoCuenta } from '@prisma/client';

const router = Router();
const guard = [requireAuth, requireActivo, ...soloAdmin];

// Usuarios pendientes
router.get('/api/admin/usuarios/pendientes', ...guard, async (_req, res) => {
  res.json(await prisma.usuario.findMany({ where: { estadoCuenta: EstadoCuenta.PENDIENTE_APROBACION }, orderBy: { createdAt: 'asc' } }));
});

router.get('/api/admin/usuarios', ...guard, async (_req, res) => {
  res.json(await prisma.usuario.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, nombre: true, email: true, rol: true, estadoCuenta: true, createdAt: true } }));
});

// Aprobar usuario con rol
router.post('/api/admin/usuarios/:id/aprobar', ...guard, async (req, res) => {
  const { rol } = req.body as { rol: Rol };
  if (!Object.values(Rol).includes(rol) || rol === Rol.PENDIENTE) return res.status(400).json({ error: 'Rol inválido.' });
  const admin = req.user as any;
  const u = await prisma.usuario.update({ where: { id: req.params.id }, data: { rol, estadoCuenta: EstadoCuenta.ACTIVA, aprobadoPorId: admin.id, fechaAprobacion: new Date() } });
  res.json({ ok: true, rol: u.rol, estadoCuenta: u.estadoCuenta });
});

// Rechazar usuario
router.post('/api/admin/usuarios/:id/rechazar', ...guard, async (req, res) => {
  const u = await prisma.usuario.update({ where: { id: req.params.id }, data: { estadoCuenta: EstadoCuenta.RECHAZADA } });
  res.json({ ok: true, estadoCuenta: u.estadoCuenta });
});

// Facturas pendientes de revisión
router.get('/api/admin/facturas/pendientes', ...guard, async (_req, res) => {
  res.json(await prisma.factura.findMany({ where: { estado: 'PENDIENTE_REVISION' }, include: { emisor: { select: { nombre: true, email: true } }, sponsor: true }, orderBy: { createdAt: 'asc' } }));
});

// Aprobar factura
router.post('/api/admin/facturas/:id/aprobar', ...guard, async (req, res) => {
  const admin = req.user as any;
  const f = await prisma.factura.update({ where: { id: req.params.id }, data: { estado: 'EN_OFERTA', revisadoPorId: admin.id, fechaRevision: new Date() } });
  res.json({ ok: true, estado: f.estado });
});

// Rechazar factura (motivo obligatorio)
router.post('/api/admin/facturas/:id/rechazar', ...guard, async (req, res) => {
  const { motivo } = req.body as { motivo: string };
  if (!motivo?.trim()) return res.status(400).json({ error: 'El motivo es obligatorio.' });
  const admin = req.user as any;
  const f = await prisma.factura.update({ where: { id: req.params.id }, data: { estado: 'RECHAZADA_ADMIN', motivoRechazo: motivo, revisadoPorId: admin.id, fechaRevision: new Date() } });
  res.json({ ok: true, estado: f.estado });
});

// Configuración global
router.get('/api/admin/config', ...guard, async (_req, res) => {
  res.json(await prisma.configuracionGlobal.findMany({ orderBy: { categoria: 'asc' } }));
});

router.put('/api/admin/config/:clave', ...guard, async (req, res) => {
  const { valor } = req.body as { valor: string };
  if (valor === undefined) return res.status(400).json({ error: 'Falta el valor.' });
  const c = await prisma.configuracionGlobal.upsert({ where: { clave: req.params.clave }, update: { valor }, create: { clave: req.params.clave, valor } });
  res.json({ ok: true, config: c });
});

// Sponsors
router.get('/api/admin/sponsors', ...guard, async (_req, res) => {
  res.json(await prisma.sponsor.findMany({ orderBy: { razonSocial: 'asc' } }));
});

router.post('/api/admin/sponsors', ...guard, async (req, res) => {
  const s = await prisma.sponsor.create({ data: req.body });
  res.status(201).json(s);
});

router.patch('/api/admin/sponsors/:id', ...guard, async (req, res) => {
  const s = await prisma.sponsor.update({ where: { id: req.params.id }, data: req.body });
  res.json(s);
});

export default router;
