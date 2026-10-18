import { Router } from 'express';
import { prisma } from '../db';
import { auth, type AuthRequest } from '../middleware/auth';

const r = Router();

// GET /api/destinations
// List destinations with search and category filters
r.get('/', async (req, res) => {
  try {
    const q = String(req.query.q || '');
    const category = String(req.query.category || '');

    const where: any = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { region: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (category && category.toLowerCase() !== 'all') {
      where.category = {
        equals: category,
        mode: 'insensitive',
      };
    }

    const data = await prisma.destination.findMany({
      where,
      orderBy: { rating: 'desc' },
    });

    return res.json(data);
  } catch (error) {
    console.error('Failed to fetch destinations:', error);
    return res.status(500).json({
      message: 'Unable to fetch destinations.',
    });
  }
});

// GET /api/destinations/:slug
// Get destination details and reviews
r.get('/:slug', async (req, res) => {
  try {
    const param = req.params.slug;
    const slug = Array.isArray(param) ? param[0] : param;

    const d = await prisma.destination.findUnique({
      where: { slug },
      include: {
        reviews: {
          include: {
            user: {
              select: { name: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!d) {
      return res.status(404).json({
        message: 'Destination not found',
      });
    }

    return res.json(d);
  } catch (error) {
    console.error('Failed to fetch destination details:', error);
    return res.status(500).json({
      message: 'Unable to fetch destination details.',
    });
  }
});

// POST /api/destinations/:id/favorite
// Toggle the logged-in user's favorite status
r.post('/:id/favorite', auth, async (req: AuthRequest, res) => {
  try {
    const param = req.params.id;
    const destinationId = Array.isArray(param) ? param[0] : param;
    const userId = req.user?.id;

    if (!destinationId) {
      return res.status(400).json({
        message: 'A valid destination ID is required.',
      });
    }

    if (!userId) {
      return res.status(401).json({
        message: 'You must be logged in to favorite destinations.',
      });
    }

    const destination = await prisma.destination.findUnique({
      where: { id: destinationId },
      select: { id: true },
    });

    if (!destination) {
      return res.status(404).json({
        message: 'Destination not found.',
      });
    }

    const old = await prisma.favorite.findFirst({
      where: {
        userId,
        destinationId,
      },
    });

    if (old) {
      await prisma.favorite.delete({
        where: { id: old.id },
      });

      return res.json({ favorite: false });
    }

    await prisma.favorite.create({
      data: {
        userId,
        destinationId,
      },
    });

    return res.json({ favorite: true });
  } catch (error) {
    console.error('Failed to update favorite:', error);
    return res.status(500).json({
      message: 'Unable to update favorite.',
    });
  }
});

export default r;