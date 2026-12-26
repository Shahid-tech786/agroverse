import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const consumerRouter = Router();

consumerRouter.use(requireAuth, requireRole('CONSUMER'));

const consumerProfileUpdateSchema = z.object({
  preferredLocation: z.string().trim().max(120).optional().nullable(),
});

/**
 * GET /api/consumer/overview
 * Returns the authenticated consumer's profile plus real farmer-approved public
 * produce batches and public farms. Never fabricates orders, cart items, or products.
 */
consumerRouter.get('/overview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const consumerId = req.user!.id;

    const [profile, batches, availableProduceCount, publicFarms, publicFarmsCount] = await Promise.all([
      prisma.consumerProfile.findUnique({ where: { userId: consumerId } }),
      prisma.cropBatch.findMany({
        where: {
          publiclyApproved: true,
          farm: { traceabilityPublic: true, publicFarmId: { not: null } },
        },
        orderBy: [{ plantedAt: 'desc' }, { createdAt: 'desc' }],
        take: 24,
        select: {
          batchId: true,
          cropName: true,
          status: true,
          quantity: true,
          quantityUnit: true,
          plantedAt: true,
          expectedHarvest: true,
          actualHarvest: true,
          notes: true,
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
        take: 24,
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

    res.json({
      portal: 'CONSUMER',
      profile,
      stats: {
        availableProduce: availableProduceCount,
        publicFarms: publicFarmsCount,
      },
      products: batches.map((b) => ({
        batchId: b.batchId,
        cropName: b.cropName,
        status: b.status,
        quantity: b.quantity,
        quantityUnit: b.quantityUnit || 'units',
        plantedAt: b.plantedAt?.toISOString() ?? null,
        expectedHarvest: b.expectedHarvest?.toISOString() ?? null,
        actualHarvest: b.actualHarvest?.toISOString() ?? null,
        notes: b.notes,
        farmId: b.farm.publicFarmId as string,
        farmName: b.farm.name,
        farmerName: b.farm.user.fullName,
        location: [b.farm.city, b.farm.district, b.farm.state].filter(Boolean).join(', '),
      })),
      farms: publicFarms.map((f) => ({
        farmId: f.publicFarmId as string,
        name: f.name,
        farmerName: f.user.fullName,
        location: [f.city, f.district, f.state].filter(Boolean).join(', '),
        acreage: f.acreage,
        approvedBatchCount: f._count.batches,
      })),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/consumer/profile
 * Persists consumer profile preferences using the authenticated consumer identity.
 */
consumerRouter.put('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = consumerProfileUpdateSchema.parse(req.body);
    const consumerId = req.user!.id;

    const profile = await prisma.consumerProfile.upsert({
      where: { userId: consumerId },
      create: {
        userId: consumerId,
        preferredLocation: data.preferredLocation || null,
      },
      update: {
        preferredLocation: data.preferredLocation || null,
      },
    });

    res.json({ profile, message: 'Consumer profile updated successfully.' });
  } catch (err) {
    next(err);
  }
});
