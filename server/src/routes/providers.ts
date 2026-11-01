
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { auth, AuthRequest, roles } from '../middleware/auth';

const r = Router();

const roomInput = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional(),
  pricePerNight: z.number().int().min(1).max(10000000),
  maxAdults: z.number().int().min(1).max(30),
  maxChildren: z.number().int().min(0).max(30),
  totalRooms: z.number().int().min(1).max(10000),
  amenities: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  isActive: z.boolean().optional(),
});

// GET /api/providers
// Optional filters:
// ?type=HOTEL
// ?destination=lalibela
// ?type=HOTEL&destination=lalibela
r.get('/', async (req, res) => {
  try {
    const type = String(req.query.type || '');
    const destination = String(req.query.destination || '');

    const data = await prisma.provider.findMany({
      where: {
        ...(type ? { type: type as any } : {}),
        ...(destination
          ? {
              destination: {
                is: { slug: destination },
              },
            }
          : {}),
      },
      include: {
        destination: {
          select: {
            id: true,
            name: true,
            slug: true,
            region: true,
            lat: true,
            lng: true,
          },
        },
      },
      orderBy: { rating: 'desc' },
    });

    res.json(data);
  } catch (error) {
    console.error('Failed to fetch providers:', error);
    res.status(500).json({ message: 'Failed to fetch providers' });
  }
});

// GET /api/providers/mine/dashboard
r.get(
  '/mine/dashboard',
  auth,
  roles('PROVIDER'),
  async (req: AuthRequest, res) => {
    try {
      const provider = await prisma.provider.findFirst({
        where: { ownerId: req.user!.id },
        include: {
          roomTypes: {
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!provider) {
        return res.status(404).json({
          message: 'No provider profile is linked to this account',
        });
      }

      const bookings = await prisma.booking.findMany({
        where: { providerId: provider.id },
        include: {
          user: {
            select: { name: true, email: true },
          },
          roomType: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.json({
        provider,
        pending: bookings.filter((x) => x.status === 'PENDING').length,
        confirmed: bookings.filter((x) => x.status === 'CONFIRMED').length,
        bookings,
      });
    } catch (error) {
      console.error('Failed to load provider dashboard:', error);
      return res.status(500).json({
        message: 'Failed to load provider dashboard',
      });
    }
  },
);

// POST /api/providers/mine/rooms
// Create a room type for the signed-in provider's hotel.
r.post(
  '/mine/rooms',
  auth,
  roles('PROVIDER'),
  async (req: AuthRequest, res) => {
    const parsed = roomInput.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: 'Please provide valid room details.',
        errors: parsed.error.flatten(),
      });
    }

    try {
      const provider = await prisma.provider.findFirst({
        where: { ownerId: req.user!.id },
      });

      if (!provider) {
        return res.status(404).json({
          message: 'No provider profile is linked to this account.',
        });
      }

      if (provider.type !== 'HOTEL') {
        return res.status(403).json({
          message: 'Room management is only available to hotel providers.',
        });
      }

      const room = await prisma.roomType.create({
        data: {
          providerId: provider.id,
          ...parsed.data,
        },
      });

      return res.status(201).json(room);
    } catch (error) {
      console.error('Failed to create room type:', error);
      return res.status(500).json({
        message: 'Could not create the room type.',
      });
    }
  },
);

// PATCH /api/providers/mine/rooms/:roomId
// Update a room type owned by the signed-in provider.
r.patch(
  '/mine/rooms/:roomId',
  auth,
  roles('PROVIDER'),
  async (req: AuthRequest, res) => {
    const parsed = roomInput.partial().safeParse(req.body);

    if (!parsed.success || Object.keys(parsed.data || {}).length === 0) {
      return res.status(400).json({
        message: 'Provide valid room details to update.',
      });
    }

    try {
      const provider = await prisma.provider.findFirst({
        where: { ownerId: req.user!.id },
      });

      if (!provider) {
        return res.status(404).json({
          message: 'No provider profile is linked to this account.',
        });
      }

      if (provider.type !== 'HOTEL') {
        return res.status(403).json({
          message: 'Room management is only available to hotel providers.',
        });
      }

      const room = await prisma.roomType.findFirst({
        where: {
          id: req.params.roomId,
          providerId: provider.id,
        },
      });

      if (!room) {
        return res.status(404).json({
          message: 'Room type not found.',
        });
      }

      const updated = await prisma.roomType.update({
        where: { id: room.id },
        data: parsed.data,
      });

      return res.json(updated);
    } catch (error) {
      console.error('Failed to update room type:', error);
      return res.status(500).json({
        message: 'Could not update the room type.',
      });
    }
  },
);

// DELETE /api/providers/mine/rooms/:roomId
// Soft-delete: deactivate the room type instead of destroying history.
r.delete(
  '/mine/rooms/:roomId',
  auth,
  roles('PROVIDER'),
  async (req: AuthRequest, res) => {
    try {
      const provider = await prisma.provider.findFirst({
        where: { ownerId: req.user!.id },
      });

      if (!provider) {
        return res.status(404).json({
          message: 'No provider profile is linked to this account.',
        });
      }

      if (provider.type !== 'HOTEL') {
        return res.status(403).json({
          message: 'Room management is only available to hotel providers.',
        });
      }

      const room = await prisma.roomType.findFirst({
        where: {
          id: req.params.roomId,
          providerId: provider.id,
        },
      });

      if (!room) {
        return res.status(404).json({
          message: 'Room type not found.',
        });
      }

      const updated = await prisma.roomType.update({
        where: { id: room.id },
        data: { isActive: false },
      });

      return res.json({
        message: 'Room type deactivated.',
        room: updated,
      });
    } catch (error) {
      console.error('Failed to deactivate room type:', error);
      return res.status(500).json({
        message: 'Could not deactivate the room type.',
      });
    }
  },
);

// GET /api/providers/:id
r.get('/:id', async (req, res) => {
  try {
    const provider = await prisma.provider.findUnique({
      where: { id: req.params.id },
      include: {
        destination: {
          select: {
            id: true,
            name: true,
            slug: true,
            region: true,
            lat: true,
            lng: true,
          },
        },
        roomTypes: {
          where: { isActive: true },
          orderBy: { pricePerNight: 'asc' },
        },
      },
    });

    if (!provider) {
      return res.status(404).json({
        message: 'Provider not found',
      });
    }

    return res.json(provider);
  } catch (error) {
    console.error('Failed to fetch provider:', error);
    return res.status(500).json({
      message: 'Failed to fetch provider',
    });
  }
});

export default r;
