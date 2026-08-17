import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, requireActivo, soloEmisor, soloPrestamista } from '../middleware/auth';

const router = Router();
const guard = [requireAuth, requireActivo];

// Marketplace
router.get('/api/facturas', ...guard, async (_req, res) => {
  const facturas = await prisma.factura.findMany({
    where: { estado: 'EN_OFERTA' },
    include: { sponsor: { select: { razonSocial: true, nivelRiesgo: true } }, emisor: { select: { nombre: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(facturas);
});

// Detalle
router.get('/api/facturas/:id', ...guard, async (req, res) => {
  const f = await prisma.factura.findUnique({
    where: { id: req.params.id },
    include: { sponsor: true, emisor: { select: { nombre: true, aliasBancario: true, banco: true } }, ofertas: { include: { prestamista: { select: { nombre: true, email: true } } }, orderBy: { montoOfrecido: 'desc' } } },
  });
  if (!f) return res.status(404).json({ error: 'Factura no encontrada.' });
  res.json(f);
});

// Publicar factura (solo emisor)
router.post('/api/facturas', ...guard, ...soloEmisor, async (req, res) => {
  const emisor = req.user as any;
  const { sponsorId, concepto, montoNeto, cae, tipoComprobante, puntoVenta, nroComprobante, fechaVencimiento } = req.body;
  if (!sponsorId || !concepto || !montoNeto || !fechaVencimiento) return res.status(400).json({ error: 'Faltan campos obligatorios.' });
  const numero = `FC-A-${Date.now()}`;
  const f = await prisma.factura.create({
    data: { numero, emisorId: emisor.id, sponsorId, concepto, montoNeto, cae, tipoComprobante, puntoVenta, nroComprobante, aliasBancarioEmisor: emisor.aliasBancario, bancoEmisor: emisor.banco, fechaEmision: new Date(), fechaVencimiento: new Date(fechaVencimiento), estado: 'PENDIENTE_REVISION' },
  });
  res.status(201).json(f);
});

// Enviar oferta (solo prestamista)
router.post('/api/facturas/:id/ofertas', ...guard, ...soloPrestamista, async (req, res) => {
  const prestamista = req.user as any;
  const { montoOfrecido } = req.body;
  const factura = await prisma.factura.findUnique({ where: { id: req.params.id } });
  if (!factura || factura.estado !== 'EN_OFERTA') return res.status(400).json({ error: 'La factura no está disponible.' });
  if (Number(montoOfrecido) > Number(factura.montoNeto)) return res.status(400).json({ error: 'La oferta no puede superar el monto neto.' });
  const config = await prisma.configuracionGlobal.findUnique({ where: { clave: 'HORAS_VALIDEZ_OFERTA' } });
  const horas = parseInt(config?.valor ?? '24');
  const oferta = await prisma.oferta.create({ data: { facturaId: factura.id, prestamistaId: prestamista.id, montoOfrecido, venceEn: new Date(Date.now() + horas * 3600000), estado: 'PENDIENTE' } });
  res.status(201).json(oferta);
});

// Aceptar oferta (solo emisor dueño)
router.post('/api/ofertas/:id/aceptar', ...guard, ...soloEmisor, async (req, res) => {
  const emisor = req.user as any;
  const oferta = await prisma.oferta.findUnique({ where: { id: req.params.id }, include: { factura: true } });
  if (!oferta) return res.status(404).json({ error: 'Oferta no encontrada.' });
  if (oferta.factura.emisorId !== emisor.id) return res.status(403).json({ error: 'No es tu factura.' });
  if (oferta.estado !== 'PENDIENTE') return res.status(400).json({ error: 'La oferta ya no está pendiente.' });
  await prisma.$transaction([
    prisma.oferta.update({ where: { id: oferta.id }, data: { estado: 'ACEPTADA' } }),
    prisma.oferta.updateMany({ where: { facturaId: oferta.facturaId, id: { not: oferta.id }, estado: 'PENDIENTE' }, data: { estado: 'RECHAZADA' } }),
    prisma.factura.update({ where: { id: oferta.facturaId }, data: { estado: 'OFERTA_ACEPTADA', ofertaGanadoraId: oferta.id } }),
  ]);
  res.json({ ok: true });
});

// Rechazar oferta (solo emisor dueño)
router.post('/api/ofertas/:id/rechazar', ...guard, ...soloEmisor, async (req, res) => {
  const emisor = req.user as any;
  const oferta = await prisma.oferta.findUnique({ where: { id: req.params.id }, include: { factura: true } });
  if (!oferta) return res.status(404).json({ error: 'Oferta no encontrada.' });
  if (oferta.factura.emisorId !== emisor.id) return res.status(403).json({ error: 'No es tu factura.' });
  await prisma.oferta.update({ where: { id: oferta.id }, data: { estado: 'RECHAZADA' } });
  const pendientes = await prisma.oferta.count({ where: { facturaId: oferta.facturaId, estado: 'PENDIENTE' } });
  if (pendientes === 0) await prisma.factura.update({ where: { id: oferta.facturaId }, data: { estado: 'EN_OFERTA' } });
  res.json({ ok: true });
});

// Subir comprobante (prestamista tras aceptación)
router.post('/api/ofertas/:id/comprobante', ...guard, ...soloPrestamista, async (req, res) => {
  const prestamista = req.user as any;
  const { comprobanteUrl, nroOperacion } = req.body;
  const oferta = await prisma.oferta.findUnique({ where: { id: req.params.id } });
  if (!oferta || oferta.prestamistaId !== prestamista.id) return res.status(403).json({ error: 'No autorizado.' });
  if (oferta.estado !== 'ACEPTADA') return res.status(400).json({ error: 'La oferta no está en estado ACEPTADA.' });
  await prisma.$transaction([
    prisma.oferta.update({ where: { id: oferta.id }, data: { estado: 'PAGADA', comprobanteUrl, nroOperacion } }),
    prisma.factura.update({ where: { id: oferta.facturaId }, data: { estado: 'FINANCIADA' } }),
  ]);
  res.json({ ok: true });
});

// Mis operaciones
router.get('/api/mis-operaciones', ...guard, async (req, res) => {
  const u = req.user as any;
  if (u.rol === 'EMISOR' || u.rol === 'ADMIN') {
    return res.json({ tipo: 'emisor', facturas: await prisma.factura.findMany({ where: { emisorId: u.id }, include: { sponsor: { select: { razonSocial: true } }, ofertas: { orderBy: { montoOfrecido: 'desc' } } }, orderBy: { createdAt: 'desc' } }) });
  }
  if (u.rol === 'PRESTAMISTA') {
    return res.json({ tipo: 'prestamista', ofertas: await prisma.oferta.findMany({ where: { prestamistaId: u.id }, include: { factura: { include: { sponsor: { select: { razonSocial: true } } } } }, orderBy: { createdAt: 'desc' } }) });
  }
  res.json({ tipo: u.rol, data: [] });
});

export default router;
