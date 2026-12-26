import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const buyerRouter = Router();

buyerRouter.use(requireAuth, requireRole('BUYER'));

/**
 * GET /api/buyer/overview
 * Returns real, authenticated buyer dashboard data:
 * - buyer profile
 * - transaction-derived order KPIs (scoped strictly to req.user.id)
 * - recent orders/transactions
 * - farmer-approved public crop batches (produce)
 * - farmer-approved public farm listings
 */
buyerRouter.get('/overview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const buyerId = req.user!.id;

    const [profile, transactions, availableBatches, availableBatchesCount, publicFarms, publicFarmsCount] =
      await Promise.all([
        prisma.buyerProfile.findUnique({
          where: { userId: buyerId },
        }),
        prisma.farmerTransaction.findMany({
          where: { buyerId },
          orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
          include: {
            farmer: { select: { fullName: true } },
            farm: { select: { name: true, publicFarmId: true, traceabilityPublic: true, city: true, district: true, state: true } },
            crop: { select: { name: true } },
            batch: { select: { batchId: true, cropName: true } },
          },
        }),
        prisma.cropBatch.findMany({
          where: {
            publiclyApproved: true,
            farm: { traceabilityPublic: true, publicFarmId: { not: null } },
          },
          orderBy: [{ plantedAt: 'desc' }, { createdAt: 'desc' }],
          take: 12,
          select: {
            batchId: true,
            cropName: true,
            plantedAt: true,
            expectedHarvest: true,
            actualHarvest: true,
            quantity: true,
            quantityUnit: true,
            status: true,
            farm: {
              select: {
                publicFarmId: true,
                name: true,
                city: true,
                district: true,
                state: true,
                user: { select: { fullName: true } },
              },
            },
          },
        }),
        prisma.cropBatch.count({
          where: {
            publiclyApproved: true,
            farm: { traceabilityPublic: true, publicFarmId: { not: null } },
          },
        }),
        prisma.farm.findMany({
          where: { traceabilityPublic: true, publicFarmId: { not: null } },
          orderBy: [{ updatedAt: 'desc' }],
          take: 12,
          select: {
            publicFarmId: true,
            name: true,
            city: true,
            district: true,
            state: true,
            acreage: true,
            user: { select: { fullName: true } },
            _count: {
              select: {
                batches: { where: { publiclyApproved: true } },
              },
            },
          },
        }),
        prisma.farm.count({
          where: { traceabilityPublic: true, publicFarmId: { not: null } },
        }),
      ]);

    const pendingOrders = transactions.filter((t) => t.status === 'PENDING').length;
    const completedOrders = transactions.filter((t) => t.status === 'COMPLETED').length;
    const cancelledOrders = transactions.filter((t) => t.status === 'CANCELLED').length;

    const pricedTransactions = transactions.filter(
      (t) => t.status !== 'CANCELLED' && typeof t.agreedPrice === 'number' && Number.isFinite(t.agreedPrice)
    );
    const totalPurchaseValue = pricedTransactions.reduce((sum, t) => sum + (t.agreedPrice ?? 0), 0);
    const currencies = [...new Set(pricedTransactions.map((t) => t.currency).filter(Boolean))];
    const primaryCurrency = currencies.length === 1 ? currencies[0] : null;

    const orders = transactions.map((t) => ({
      id: t.id,
      farmerName: t.farmer.fullName,
      farmName: t.farm.name,
      publicFarmId: t.farm.traceabilityPublic ? t.farm.publicFarmId : null,
      farmLocation: [t.farm.city, t.farm.district, t.farm.state].filter(Boolean).join(', '),
      cropName: t.batch?.cropName || t.crop?.name || 'Unspecified crop',
      batchId: t.batch?.batchId || null,
      quantity: t.quantity,
      quantityUnit: t.quantityUnit || 'units',
      agreedPrice: t.agreedPrice,
      currency: t.currency,
      transactionDate: t.transactionDate.toISOString(),
      status: t.status,
      notes: t.notes,
    }));

    const products = availableBatches.map((b) => ({
      batchId: b.batchId,
      cropName: b.cropName,
      status: b.status,
      quantity: b.quantity,
      quantityUnit: b.quantityUnit || 'units',
      expectedHarvest: b.expectedHarvest?.toISOString() ?? null,
      actualHarvest: b.actualHarvest?.toISOString() ?? null,
      farmId: b.farm.publicFarmId as string,
      farmName: b.farm.name,
      farmerName: b.farm.user.fullName,
      location: [b.farm.city, b.farm.district, b.farm.state].filter(Boolean).join(', '),
    }));

    const farms = publicFarms.map((f) => ({
      farmId: f.publicFarmId as string,
      name: f.name,
      farmerName: f.user.fullName,
      location: [f.city, f.district, f.state].filter(Boolean).join(', '),
      acreage: f.acreage,
      approvedBatchCount: f._count.batches,
    }));

    res.json({
      portal: 'BUYER',
      profile,
      stats: {
        totalOrders: transactions.length,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalPurchaseValue,
        primaryCurrency,
        availableProducts: availableBatchesCount,
        publicFarms: publicFarmsCount,
      },
      orders,
      products,
      farms,
    });
  } catch (err) {
    next(err);
  }
});
