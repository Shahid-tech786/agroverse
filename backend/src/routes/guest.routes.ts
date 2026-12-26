import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { z } from 'zod';

export const guestRouter = Router();

const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
  crop: z.string().trim().max(100).optional(),
  status: z.enum(['PLANNED', 'GROWING', 'HARVESTED', 'ARCHIVED']).optional(),
  sort: z.enum(['name_asc', 'name_desc', 'recent']).optional().default('recent'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

function formatLocation(parts: Array<string | null | undefined>): string[] {
  return parts.map((p) => (p ?? '').trim()).filter(Boolean);
}

/**
 * GET /api/public/farms
 * Strictly read-only directory of farms explicitly approved for public visibility (traceabilityPublic = true).
 * Never exposes private fields (userId, email, phone, passwordHash, transactions, irrigationPlans, etc.).
 */
guestRouter.get('/farms', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const farms = await prisma.farm.findMany({
      where: {
        traceabilityPublic: true,
        publicFarmId: { not: null },
      },
      orderBy: [{ name: 'asc' }],
      select: {
        publicFarmId: true,
        name: true,
        city: true,
        district: true,
        state: true,
        acreage: true,
        updatedAt: true,
        user: {
          select: {
            fullName: true,
          },
        },
        batches: {
          where: { publiclyApproved: true },
          orderBy: [{ plantedAt: 'desc' }, { createdAt: 'desc' }],
          select: {
            batchId: true,
            cropName: true,
            status: true,
          },
        },
      },
    });

    const mapped = farms.map((farm) => {
      const location = formatLocation([farm.city, farm.district, farm.state]);
      const cropNames = [...new Set(farm.batches.map((b) => b.cropName.trim()).filter(Boolean))];
      return {
        farmId: farm.publicFarmId as string,
        name: farm.name,
        farmerDisplayName: farm.user.fullName,
        location,
        acreage: farm.acreage,
        approvedBatchCount: farm.batches.length,
        crops: cropNames,
        updatedAt: farm.updatedAt.toISOString(),
      };
    });

    const allLocations = [...new Set(mapped.flatMap((f) => f.location))].sort();
    const allCrops = [...new Set(mapped.flatMap((f) => f.crops))].sort();

    const qLower = query.q?.toLocaleLowerCase();
    const locLower = query.location?.toLocaleLowerCase();
    const cropLower = query.crop?.toLocaleLowerCase();

    const filtered = mapped.filter((farm) => {
      if (qLower) {
        const haystack = [farm.farmId, farm.name, farm.farmerDisplayName, ...farm.location, ...farm.crops]
          .join(' ')
          .toLocaleLowerCase();
        if (!haystack.includes(qLower)) return false;
      }
      if (locLower && !farm.location.some((l) => l.toLocaleLowerCase().includes(locLower))) {
        return false;
      }
      if (cropLower && !farm.crops.some((c) => c.toLocaleLowerCase().includes(cropLower))) {
        return false;
      }
      return true;
    });

    const total = filtered.length;
    const start = (query.page - 1) * query.limit;
    const paged = filtered.slice(start, start + query.limit);

    res.json({
      farms: paged,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
      filters: {
        locations: allLocations,
        crops: allCrops,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/public/batches
 * Strictly read-only explorer of farmer-approved crop batches belonging to public farms.
 */
guestRouter.get('/batches', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const batches = await prisma.cropBatch.findMany({
      where: {
        publiclyApproved: true,
        farm: {
          traceabilityPublic: true,
          publicFarmId: { not: null },
        },
      },
      orderBy: [{ plantedAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        batchId: true,
        cropName: true,
        plantedAt: true,
        expectedHarvest: true,
        actualHarvest: true,
        quantity: true,
        quantityUnit: true,
        status: true,
        notes: true,
        createdAt: true,
        farm: {
          select: {
            publicFarmId: true,
            name: true,
            city: true,
            district: true,
            state: true,
            user: {
              select: {
                fullName: true,
              },
            },
          },
        },
      },
    });

    const mapped = batches.map((batch) => ({
      batchId: batch.batchId,
      cropName: batch.cropName,
      plantedAt: batch.plantedAt?.toISOString() ?? null,
      expectedHarvest: batch.expectedHarvest?.toISOString() ?? null,
      actualHarvest: batch.actualHarvest?.toISOString() ?? null,
      quantity: batch.quantity,
      quantityUnit: batch.quantityUnit,
      status: batch.status,
      notes: batch.notes,
      createdAt: batch.createdAt.toISOString(),
      farm: {
        farmId: batch.farm.publicFarmId as string,
        name: batch.farm.name,
        farmerDisplayName: batch.farm.user.fullName,
        location: formatLocation([batch.farm.city, batch.farm.district, batch.farm.state]),
      },
    }));

    const allCrops = [...new Set(mapped.map((b) => b.cropName.trim()).filter(Boolean))].sort();
    const allLocations = [...new Set(mapped.flatMap((b) => b.farm.location))].sort();

    const qLower = query.q?.toLocaleLowerCase();
    const locLower = query.location?.toLocaleLowerCase();
    const cropLower = query.crop?.toLocaleLowerCase();

    const filtered = mapped.filter((batch) => {
      if (query.status && batch.status !== query.status) return false;
      if (qLower) {
        const haystack = [
          batch.batchId,
          batch.cropName,
          batch.notes ?? '',
          batch.farm.farmId,
          batch.farm.name,
          batch.farm.farmerDisplayName,
          ...batch.farm.location,
        ]
          .join(' ')
          .toLocaleLowerCase();
        if (!haystack.includes(qLower)) return false;
      }
      if (locLower && !batch.farm.location.some((l) => l.toLocaleLowerCase().includes(locLower))) {
        return false;
      }
      if (cropLower && batch.cropName.toLocaleLowerCase() !== cropLower) {
        return false;
      }
      return true;
    });

    if (query.sort === 'name_asc') {
      filtered.sort((a, b) => a.cropName.localeCompare(b.cropName));
    } else if (query.sort === 'name_desc') {
      filtered.sort((a, b) => b.cropName.localeCompare(a.cropName));
    }

    const total = filtered.length;
    const start = (query.page - 1) * query.limit;
    const paged = filtered.slice(start, start + query.limit);

    res.json({
      batches: paged,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
      filters: {
        crops: allCrops,
        locations: allLocations,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/public/batches/:batchId
 * Returns a single approved crop batch belonging to a public farm.
 */
guestRouter.get('/batches/:batchId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const batchId = String(req.params.batchId || '').trim();
    if (!batchId) {
      res.status(400).json({ error: 'Batch ID is required.' });
      return;
    }

    const batch = await prisma.cropBatch.findFirst({
      where: {
        batchId,
        publiclyApproved: true,
        farm: {
          traceabilityPublic: true,
          publicFarmId: { not: null },
        },
      },
      select: {
        batchId: true,
        cropName: true,
        plantedAt: true,
        expectedHarvest: true,
        actualHarvest: true,
        quantity: true,
        quantityUnit: true,
        status: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        farm: {
          select: {
            publicFarmId: true,
            name: true,
            city: true,
            district: true,
            state: true,
            acreage: true,
            user: {
              select: {
                fullName: true,
              },
            },
          },
        },
      },
    });

    if (!batch) {
      res.status(404).json({ error: 'Public crop batch record not found.' });
      return;
    }

    res.json({
      batch: {
        batchId: batch.batchId,
        cropName: batch.cropName,
        plantedAt: batch.plantedAt?.toISOString() ?? null,
        expectedHarvest: batch.expectedHarvest?.toISOString() ?? null,
        actualHarvest: batch.actualHarvest?.toISOString() ?? null,
        quantity: batch.quantity,
        quantityUnit: batch.quantityUnit,
        status: batch.status,
        notes: batch.notes,
        createdAt: batch.createdAt.toISOString(),
        updatedAt: batch.updatedAt.toISOString(),
        farm: {
          farmId: batch.farm.publicFarmId as string,
          name: batch.farm.name,
          farmerDisplayName: batch.farm.user.fullName,
          location: formatLocation([batch.farm.city, batch.farm.district, batch.farm.state]),
          acreage: batch.farm.acreage,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/public/search
 * Unified read-only search across approved public farms and crop batches.
 */
guestRouter.get('/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = z.string().trim().max(100).optional().parse(req.query.q);
    if (!q) {
      res.json({ farms: [], batches: [] });
      return;
    }
    const qLower = q.toLocaleLowerCase();

    const [farms, batches] = await Promise.all([
      prisma.farm.findMany({
        where: { traceabilityPublic: true, publicFarmId: { not: null } },
        take: 25,
        select: {
          publicFarmId: true,
          name: true,
          city: true,
          district: true,
          state: true,
          user: { select: { fullName: true } },
        },
      }),
      prisma.cropBatch.findMany({
        where: {
          publiclyApproved: true,
          farm: { traceabilityPublic: true, publicFarmId: { not: null } },
        },
        take: 25,
        select: {
          batchId: true,
          cropName: true,
          status: true,
          farm: {
            select: {
              publicFarmId: true,
              name: true,
              city: true,
              district: true,
              state: true,
            },
          },
        },
      }),
    ]);

    const matchedFarms = farms
      .map((farm) => ({
        farmId: farm.publicFarmId as string,
        name: farm.name,
        farmerDisplayName: farm.user.fullName,
        location: formatLocation([farm.city, farm.district, farm.state]),
      }))
      .filter((farm) =>
        [farm.farmId, farm.name, farm.farmerDisplayName, ...farm.location].join(' ').toLocaleLowerCase().includes(qLower)
      )
      .slice(0, 6);

    const matchedBatches = batches
      .map((batch) => ({
        batchId: batch.batchId,
        cropName: batch.cropName,
        status: batch.status,
        farmId: batch.farm.publicFarmId as string,
        farmName: batch.farm.name,
        location: formatLocation([batch.farm.city, batch.farm.district, batch.farm.state]),
      }))
      .filter((batch) =>
        [batch.batchId, batch.cropName, batch.farmId, batch.farmName, ...batch.location].join(' ').toLocaleLowerCase().includes(qLower)
      )
      .slice(0, 6);

    res.json({ farms: matchedFarms, batches: matchedBatches });
  } catch (err) {
    next(err);
  }
});
