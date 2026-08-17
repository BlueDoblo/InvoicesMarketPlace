import { PrismaClient, Rol, EstadoCuenta, NivelRiesgo } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('Sembrando datos iniciales...');

  await prisma.usuario.upsert({
    where: { email: 'admin@yerbal.com.ar' },
    update: {},
    create: { googleId: 'seed-admin', email: 'admin@yerbal.com.ar', nombre: 'Admin Yerbal', rol: Rol.ADMIN, estadoCuenta: EstadoCuenta.ACTIVA },
  });

  const sponsors = [
    { razonSocial: 'Molinos Yerbatero S.A.', cuit: '30-50987654-1', nivelRiesgo: NivelRiesgo.BAJO },
    { razonSocial: 'Cooperativa Liebig',     cuit: '30-50223344-5', nivelRiesgo: NivelRiesgo.MEDIO },
    { razonSocial: 'Establecimiento Las Marías', cuit: '30-50556677-9', nivelRiesgo: NivelRiesgo.BAJO },
  ];
  for (const s of sponsors) await prisma.sponsor.upsert({ where: { cuit: s.cuit }, update: {}, create: s });

  const configs = [
    { clave: 'PLAZO_MINIMO_DIAS',          valor: '15',      descripcion: 'Plazo mínimo (días)',            categoria: 'limites' },
    { clave: 'PLAZO_MAXIMO_DIAS',          valor: '120',     descripcion: 'Plazo máximo (días)',            categoria: 'limites' },
    { clave: 'MONTO_MINIMO_FACTURA',       valor: '100000',  descripcion: 'Monto mínimo ARS',              categoria: 'limites' },
    { clave: 'MONTO_MAXIMO_FACTURA',       valor: '50000000',descripcion: 'Monto máximo ARS',              categoria: 'limites' },
    { clave: 'HORAS_VALIDEZ_OFERTA',       valor: '24',      descripcion: 'Validez de oferta (hs)',        categoria: 'general' },
    { clave: 'HORAS_PAGO_TRAS_ACEPTACION', valor: '48',      descripcion: 'Horas para pagar tras aceptar', categoria: 'general' },
    { clave: 'TEXTO_LEGAL_PUBLICACION',    valor: 'Al publicar esta factura, declaro que la información es veraz y que el destinatario (sponsor) ha sido notificado de esta operación.', descripcion: 'Texto legal al publicar', categoria: 'textos' },
    { clave: 'TEXTO_LEGAL_OFERTA',         valor: 'Al enviar esta oferta declaro conocer los riesgos de la operación. El cobro al vencimiento depende del pago del sponsor avalista.',  descripcion: 'Texto legal al ofertar',  categoria: 'textos' },
  ];
  for (const c of configs) await prisma.configuracionGlobal.upsert({ where: { clave: c.clave }, update: {}, create: c });

  console.log('✓ Seed completo.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
