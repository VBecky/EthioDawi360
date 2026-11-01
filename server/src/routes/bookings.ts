
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { auth, AuthRequest } from '../middleware/auth';

const r = Router();

const bookingInput = z.object({
  providerId: z.string().min(1),
  date: z.string().datetime({ offset: true }).refine(
    (value) => new Date(value).getTime() > Date.now(),
    'Booking date must be in the future'
  ),
  guests: z.number().int().min(1).max(30),
  note: z.string().trim().max(1000).optional(),
});

const statusInput = z.object({
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'REJECTED',
    'CANCELLED',
    'COMPLETED',
  ]),
});

// Get bookings belonging to the signed-in tourist.
r.get('/mine', auth, async (req: AuthRequest, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user!.id },
      include: { provider: true },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(bookings);
  } catch {
    return res.status(500).json({ message: 'Could not load your bookings.' });
  }
});

// Create a booking request.
r.post('/', auth, async (req: AuthRequest, res) => {
  const parsed = bookingInput.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Enter a valid future date, provider, guest count, and note.',
    });
  }

  const data = parsed.data;

  try {
    const provider = await prisma.provider.findUnique({
      where: { id: data.providerId },
    });

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found.' });
    }

    if (provider.ownerId === req.user!.id) {
      return res.status(400).json({
        message: 'You cannot book your own service.',
      });
    }

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          userId: req.user!.id,
          providerId: data.providerId,
          date: new Date(data.date),
          guests: data.guests,
          note: data.note || undefined,
        },
        include: { provider: true },
      });

      if (provider.ownerId) {
        await tx.notification.create({
          data: {
            userId: provider.ownerId,
            type: 'BOOKING',
            title: 'New booking request',
            body: `${data.guests} guest(s) requested ${provider.name}.`,
          },
        });
      }

      return created;
    });

    return res.status(201).json(booking);
  } catch {
    return res.status(500).json({
      message: 'Could not save the booking. Please try again.',
    });
  }
});

// Change booking status with role and ownership checks.
r.patch('/:id/status', auth, async (req: AuthRequest, res) => {
  const parsed = statusInput.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid booking status.' });
  }

  const { status } = parsed.data;
  const userId = req.user!.id;
  const role = req.user!.role;
  const bookingId = Array.isArray(req.params.id)
    ? req.params.id[0]
    : req.params.id;

  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { provider: true },
    });

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    const provider = await prisma.provider.findUnique({
      where: { id: booking.providerId },
    });

    if (!provider) {
      return res.status(404).json({ message: 'Provider not found.' });
    }

    const isAdmin = role === 'ADMIN';
    const isTourist = booking.userId === userId;
    const isProviderOwner = provider.ownerId === userId;

    if (!isAdmin && !isTourist && !isProviderOwner) {
      return res.status(403).json({
        message: 'You cannot change this booking.',
      });
    }

    if (!isAdmin) {
      if (isTourist) {
        // Tourists may cancel pending or confirmed bookings,
        // but cannot confirm or complete their own bookings.
        if (
          status !== 'CANCELLED' ||
          !['PENDING', 'CONFIRMED'].includes(booking.status)
        ) {
          return res.status(403).json({
            message: 'You may only cancel a pending or confirmed booking.',
          });
        }
      } else if (isProviderOwner) {
        const allowed =
          (booking.status === 'PENDING' &&
            ['CONFIRMED', 'REJECTED'].includes(status)) ||
          (booking.status === 'CONFIRMED' &&
            ['COMPLETED', 'CANCELLED'].includes(status));

        if (!allowed) {
          return res.status(400).json({
            message: 'This status change is not allowed for the provider.',
          });
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.booking.update({
        where: { id: booking.id },
        data: { status },
        include: { provider: true },
      });

      const recipientId = isTourist
        ? provider.ownerId
        : booking.userId;

      if (recipientId && recipientId !== userId) {
        await tx.notification.create({
          data: {
            userId: recipientId,
            type: 'BOOKING',
            title: 'Booking status updated',
            body: `Your booking with ${provider.name} is now ${status.toLowerCase()}.`,
          },
        });
      }

      return result;
    });

    return res.json(updated);
  } catch {
    return res.status(500).json({
      message: 'Could not update the booking. Please try again.',
    });
  }
});

export default r;
