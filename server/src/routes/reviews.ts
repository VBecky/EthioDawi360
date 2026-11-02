
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { auth, type AuthRequest } from '../middleware/auth';

const r = Router();

const reviewSchema = z.object({
  destinationId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(5).max(2000),
});

const hotelReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(5).max(2000),
});

// --------------------------------------------------
// DESTINATION REVIEWS
// --------------------------------------------------

r.post('/', auth, async (req: AuthRequest, res) => {
  const parsed = reviewSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Provide a rating from 1 to 5 and a review of 5–2000 characters.',
    });
  }

  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: 'Please log in to submit a review.',
    });
  }

  const { destinationId, rating, body } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const destination = await tx.destination.findUnique({
        where: { id: destinationId },
        select: { id: true },
      });

      if (!destination) {
        throw new Error('DESTINATION_NOT_FOUND');
      }

      const existingReview = await tx.review.findFirst({
        where: { userId, destinationId },
        select: { id: true },
      });

      const review = existingReview
        ? await tx.review.update({
            where: { id: existingReview.id },
            data: { rating, body, createdAt: new Date() },
            include: {
              user: { select: { name: true } },
            },
          })
        : await tx.review.create({
            data: { userId, destinationId, rating, body },
            include: {
              user: { select: { name: true } },
            },
          });

      const aggregate = await tx.review.aggregate({
        where: { destinationId },
        _avg: { rating: true },
        _count: { _all: true },
      });

      await tx.destination.update({
        where: { id: destinationId },
        data: {
          rating: aggregate._avg.rating ?? 0,
          reviewCount: aggregate._count._all,
        },
      });

      return {
        review,
        rating: aggregate._avg.rating ?? 0,
        reviewCount: aggregate._count._all,
      };
    });

    return res.status(200).json({
      ...result,
      message: 'Review saved successfully.',
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'DESTINATION_NOT_FOUND') {
      return res.status(404).json({ message: 'Destination not found.' });
    }

    console.error('Failed to save destination review:', error);

    return res.status(500).json({
      message: 'Unable to save your review. Please try again.',
    });
  }
});

// --------------------------------------------------
// HOTEL REVIEWS
// --------------------------------------------------

// Get reviews for a hotel
r.get('/providers/:providerId', async (req, res) => {
  const { providerId } = req.params;

  try {
    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
      select: { id: true, type: true },
    });

    if (!provider || provider.type !== 'HOTEL') {
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    const reviews = await prisma.providerReview.findMany({
      where: { providerId },
      include: {
        user: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const aggregate = await prisma.providerReview.aggregate({
      where: { providerId },
      _avg: { rating: true },
      _count: { _all: true },
    });

    return res.json({
      reviews,
      rating: aggregate._avg.rating ?? 0,
      reviewCount: aggregate._count._all,
    });
  } catch (error) {
    console.error('Failed to load hotel reviews:', error);

    return res.status(500).json({
      message: 'Unable to load hotel reviews.',
    });
  }
});

// Submit or update a hotel review
r.post('/providers/:providerId', auth, async (req: AuthRequest, res) => {
  const parsed = hotelReviewSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Provide a rating from 1 to 5 and a review of 5–2000 characters.',
    });
  }

  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      message: 'Please log in to submit a review.',
    });
  }

  const { providerId } = req.params;
  const { rating, body } = parsed.data;

  try {
    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
      select: { id: true, type: true },
    });

    if (!provider || provider.type !== 'HOTEL') {
      return res.status(404).json({ message: 'Hotel not found.' });
    }

    const completedBooking = await prisma.booking.findFirst({
      where: {
        providerId,
        userId,
        status: 'COMPLETED',
      },
      select: { id: true },
    });

    if (!completedBooking) {
      return res.status(403).json({
        message: 'You can review this hotel after completing a booking.',
      });
    }

    const review = await prisma.providerReview.upsert({
      where: {
        userId_providerId: {
          userId,
          providerId,
        },
      },
      create: {
        userId,
        providerId,
        rating,
        body,
      },
      update: {
        rating,
        body,
        createdAt: new Date(),
      },
      include: {
        user: {
          select: { name: true },
        },
      },
    });

    const aggregate = await prisma.providerReview.aggregate({
      where: { providerId },
      _avg: { rating: true },
      _count: { _all: true },
    });

    return res.status(200).json({
      review,
      rating: aggregate._avg.rating ?? 0,
      reviewCount: aggregate._count._all,
      message: 'Hotel review saved successfully.',
    });
  } catch (error) {
    console.error('Failed to save hotel review:', error);

    return res.status(500).json({
      message: 'Unable to save your hotel review. Please try again.',
    });
  }
});

export default r;
