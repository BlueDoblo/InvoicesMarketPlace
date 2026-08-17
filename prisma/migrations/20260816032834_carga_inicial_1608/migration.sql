-- CreateTable
CREATE TABLE `Usuario` (
    `id` VARCHAR(191) NOT NULL,
    `googleId` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `avatarUrl` TEXT NULL,
    `rol` ENUM('PENDIENTE', 'PRESTAMISTA', 'EMISOR', 'ADMIN') NOT NULL DEFAULT 'PENDIENTE',
    `estadoCuenta` ENUM('PENDIENTE_APROBACION', 'ACTIVA', 'RECHAZADA', 'SUSPENDIDA') NOT NULL DEFAULT 'PENDIENTE_APROBACION',
    `cuit` VARCHAR(191) NULL,
    `razonSocial` VARCHAR(191) NULL,
    `telefono` VARCHAR(191) NULL,
    `aliasBancario` VARCHAR(191) NULL,
    `banco` VARCHAR(191) NULL,
    `aprobadoPorId` VARCHAR(191) NULL,
    `fechaAprobacion` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Usuario_googleId_key`(`googleId`),
    UNIQUE INDEX `Usuario_email_key`(`email`),
    INDEX `Usuario_rol_estadoCuenta_idx`(`rol`, `estadoCuenta`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Sponsor` (
    `id` VARCHAR(191) NOT NULL,
    `razonSocial` VARCHAR(191) NOT NULL,
    `cuit` VARCHAR(191) NOT NULL,
    `nivelRiesgo` ENUM('BAJO', 'MEDIO', 'ALTO') NOT NULL DEFAULT 'MEDIO',
    `habilitado` BOOLEAN NOT NULL DEFAULT true,
    `notas` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Sponsor_cuit_key`(`cuit`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Factura` (
    `id` VARCHAR(191) NOT NULL,
    `numero` VARCHAR(191) NOT NULL,
    `emisorId` VARCHAR(191) NOT NULL,
    `sponsorId` VARCHAR(191) NOT NULL,
    `concepto` TEXT NOT NULL,
    `montoNeto` DECIMAL(14, 2) NOT NULL,
    `cae` VARCHAR(191) NULL,
    `tipoComprobante` VARCHAR(191) NULL,
    `puntoVenta` VARCHAR(191) NULL,
    `nroComprobante` VARCHAR(191) NULL,
    `aliasBancarioEmisor` VARCHAR(191) NULL,
    `bancoEmisor` VARCHAR(191) NULL,
    `fechaEmision` DATETIME(3) NOT NULL,
    `fechaVencimiento` DATETIME(3) NOT NULL,
    `estado` ENUM('PENDIENTE_REVISION', 'EN_OFERTA', 'OFERTA_ACEPTADA', 'FINANCIADA', 'COBRADA', 'RECHAZADA_ADMIN', 'VENCIDA_IMPAGA') NOT NULL DEFAULT 'PENDIENTE_REVISION',
    `motivoRechazo` TEXT NULL,
    `revisadoPorId` VARCHAR(191) NULL,
    `fechaRevision` DATETIME(3) NULL,
    `archivoPdfUrl` TEXT NULL,
    `ofertaGanadoraId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Factura_numero_key`(`numero`),
    UNIQUE INDEX `Factura_ofertaGanadoraId_key`(`ofertaGanadoraId`),
    INDEX `Factura_estado_idx`(`estado`),
    INDEX `Factura_emisorId_idx`(`emisorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Oferta` (
    `id` VARCHAR(191) NOT NULL,
    `facturaId` VARCHAR(191) NOT NULL,
    `prestamistaId` VARCHAR(191) NOT NULL,
    `montoOfrecido` DECIMAL(14, 2) NOT NULL,
    `estado` ENUM('PENDIENTE', 'ACEPTADA', 'RECHAZADA', 'VENCIDA', 'PAGADA') NOT NULL DEFAULT 'PENDIENTE',
    `venceEn` DATETIME(3) NOT NULL,
    `comprobanteUrl` TEXT NULL,
    `nroOperacion` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Oferta_facturaId_estado_idx`(`facturaId`, `estado`),
    INDEX `Oferta_prestamistaId_idx`(`prestamistaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ConfiguracionGlobal` (
    `clave` VARCHAR(191) NOT NULL,
    `valor` TEXT NOT NULL,
    `descripcion` TEXT NULL,
    `categoria` VARCHAR(191) NOT NULL DEFAULT 'general',
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`clave`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TramoTasa` (
    `id` VARCHAR(191) NOT NULL,
    `plazoDiasMin` INTEGER NOT NULL,
    `plazoDiasMax` INTEGER NOT NULL,
    `nivelRiesgo` ENUM('BAJO', 'MEDIO', 'ALTO') NOT NULL,
    `tasaPorcentaje` DECIMAL(5, 2) NOT NULL,
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Usuario` ADD CONSTRAINT `Usuario_aprobadoPorId_fkey` FOREIGN KEY (`aprobadoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Factura` ADD CONSTRAINT `Factura_emisorId_fkey` FOREIGN KEY (`emisorId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Factura` ADD CONSTRAINT `Factura_sponsorId_fkey` FOREIGN KEY (`sponsorId`) REFERENCES `Sponsor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Factura` ADD CONSTRAINT `Factura_revisadoPorId_fkey` FOREIGN KEY (`revisadoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Factura` ADD CONSTRAINT `Factura_ofertaGanadoraId_fkey` FOREIGN KEY (`ofertaGanadoraId`) REFERENCES `Oferta`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Oferta` ADD CONSTRAINT `Oferta_facturaId_fkey` FOREIGN KEY (`facturaId`) REFERENCES `Factura`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Oferta` ADD CONSTRAINT `Oferta_prestamistaId_fkey` FOREIGN KEY (`prestamistaId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
