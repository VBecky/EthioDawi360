
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { auth, AuthRequest } from '../middleware/auth';

const r = Router();

const bookingInput = z.object({
  providerId: z.string().min(1),

  // Existing generic service booking fields
  date: z.string().datetime({ offset: true }).optional(),
  guests: z.number().int().min(1).max(30).optional(),

  // Hotel reservation fields
  roomTypeId: z.string().min(1).optional(),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  adults: z.number().int().min(1).max(30).optional(),
  children: z.number().int().min(0).max(30).optional(),
  rooms: z.number().int().min(1).max(10).optional(),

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
      include: {
        provider: true,
        roomType: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json(bookings);
  } catch (error) {
    console.error('Could not load bookings:', error);

    return res.status(500).json({
      message: 'Could not load your bookings.',
    });
  }
});

// Create a generic service booking or hotel reservation.
r.post('/', auth, async (req: AuthRequest, res) => {
  const parsed = bookingInput.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Invalid booking information.',
      errors: parsed.error.flatten(),
    });
  }

  const data = parsed.data;
  const userId = req.user!.id;

  try {
    const provider = await prisma.provider.findUnique({
      where: { id: data.providerId },
    });

    if (!provider) {
      return res.status(404).json({
        message: 'Provider not found.',
      });
    }

    if (provider.ownerId === userId) {
      return res.status(400).json({
        message: 'You cannot book your own service.',
      });
    }

    const isHotel = provider.type === 'HOTEL';

    // ------------------------------------------------
    // HOTEL BOOKING VALIDATION
    // ------------------------------------------------

    let checkInDate: Date | undefined;
    let checkOutDate: Date | undefined;
    let roomTypeId: string | undefined;
    let roomCount = 1;
    let guestCount = 0;

    if (isHotel) {
      if (
        !data.roomTypeId ||
        !data.checkIn ||
        !data.checkOut ||
        !data.adults
      ) {
        return res.status(400).json({
          message: 'Select a room, check-in date, check-out date, and at least one adult.',
        });
      }

      checkInDate = new Date(`${data.checkIn}T00:00:00.000Z`);
      checkOutDate = new Date(`${data.checkOut}T00:00:00.000Z`);

      if (
        Number.isNaN(checkInDate.getTime()) ||
        Number.isNaN(checkOutDate.getTime())
      ) {
        return res.status(400).json({
          message: 'Invalid reservation dates.',
        });
      }

      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);

      if (checkInDate < today) {
        return res.status(400).json({
          message: 'Check-in date cannot be in the past.',
        });
      }

      if (checkOutDate <= checkInDate) {
        return res.status(400).json({
          message: 'Check-out must be after check-in.',
        });
      }

      roomTypeId = data.roomTypeId;
      roomCount = data.rooms ?? 1;
      guestCount = (data.adults ?? 0) + (data.children ?? 0);

      if (guestCount > 30) {
        return res.status(400).json({
          message: 'The maximum number of guests is 30.',
        });
      }
    } else {
      // ------------------------------------------------
      // GENERIC SERVICE BOOKING VALIDATION
      // ------------------------------------------------

      if (!data.date || !data.guests) {
        return res.status(400).json({
          message: 'Enter a booking date and guest count.',
        });
      }

      if (new Date(data.date).getTime() <= Date.now()) {
        return res.status(400).json({
          message: 'Booking date must be in the future.',
        });
      }

      if (data.roomTypeId || data.checkIn || data.checkOut) {
        return res.status(400).json({
          message: 'Hotel reservation fields cannot be used for this service.',
        });
      }

      guestCount = data.guests;
    }

    // ------------------------------------------------
    // CREATE BOOKING
    // ------------------------------------------------

    const booking = await prisma.$transaction(
      async (tx) => {
        if (isHotel) {
          const roomType = await tx.roomType.findFirst({
            where: {
              id: roomTypeId!,
              providerId: provider.id,
              isActive: true,
            },
          });

          if (!roomType) {
            throw new Error('ROOM_TYPE_NOT_FOUND');
          }

          const totalCapacity =
            roomType.maxAdults + roomType.maxChildren;

          if (
            (data.adults ?? 0) > roomType.maxAdults ||
            (data.children ?? 0) > roomType.maxChildren ||
            guestCount > totalCapacity
          ) {
            throw new Error('ROOM_CAPACITY_EXCEEDED');
          }

          // Find rooms already occupied during any part
          // of the requested date range.
          const existingBookings = await tx.booking.aggregate({
            where: {
              roomTypeId: roomType.id,
              status: {
                in: ['PENDING', 'CONFIRMED'],
              },
              checkIn: {
                lt: checkOutDate!,
              },
              checkOut: {
                gt: checkInDate!,
              },
            },
            _sum: {
              rooms: true,
            },
          });

          const bookedRooms = existingBookings._sum.rooms ?? 0;
          const availableRooms = roomType.totalRooms - bookedRooms;

          if (availableRooms < roomCount) {
            throw new Error('ROOMS_NOT_AVAILABLE');
          }

          const created = await tx.booking.create({
            data: {
              userId,
              providerId: provider.id,
              date: checkInDate!,
              guests: guestCount,
              note: data.note || undefined,
              roomTypeId: roomType.id,
              checkIn: checkInDate!,
              checkOut: checkOutDate!,
              rooms: roomCount,
            },
            include: {
              provider: true,
              roomType: true,
            },
          });

          if (provider.ownerId) {
            await tx.notification.create({
              data: {
                userId: provider.ownerId,
                type: 'BOOKING',
                title: 'New hotel reservation',
                body: `${guestCount} guest(s) requested ${roomCount} room(s) at ${provider.name}.`,
              },
            });
          }

          return created;
        }

        // Existing generic service booking behavior.
        const created = await tx.booking.create({
          data: {
            userId,
            providerId: provider.id,
            date: new Date(data.date!),
            guests: guestCount,
            note: data.note || undefined,
          },
          include: {
            provider: true,
          },
        });

        if (provider.ownerId) {
          await tx.notification.create({
            data: {
              userId: provider.ownerId,
              type: 'BOOKING',
              title: 'New booking request',
              body: `${guestCount} guest(s) requested ${provider.name}.`,
            },
          });
        }

        return created;
      },
      {
        isolationLevel: 'Serializable',
      }
    );

    return res.status(201).json(booking);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'ROOM_TYPE_NOT_FOUND') {
        return res.status(404).json({
          message: 'The selected room type is unavailable.',
        });
      }

      if (error.message === 'ROOM_CAPACITY_EXCEEDED') {
        return res.status(400).json({
          message: 'The selected room cannot accommodate these guests.',
        });
      }

      if (error.message === 'ROOMS_NOT_AVAILABLE') {
        return res.status(409).json({
          message: 'Not enough rooms are available for these dates.',
        });
      }

      // PostgreSQL serialization conflict.
      // The tourist can retry the reservation.
      if ('code' in error && error.code === 'P2034') {
        return res.status(409).json({
          message: 'Room availability changed. Please try booking again.',
        });
      }
    }

    console.error('Failed to create booking:', error);

    return res.status(500).json({
      message: 'Could not save the booking. Please try again.',
    });
  }
});

// Change booking status with role and ownership checks.
r.patch('/:id/status', auth, async (req: AuthRequest, res) => {
  const parsed = statusInput.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: 'Invalid booking status.',
    });
  }

  const { status } = parsed.data;
  const userId = req.user!.id;
  const role = req.user!.role;

  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
      include: { provider: true },
    });

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found.',
      });
    }

    const isAdmin = role === 'ADMIN';
    const isTourist = booking.userId === userId;
    const isProviderOwner = booking.provider.ownerId === userId;

    if (!isAdmin && !isTourist && !isProviderOwner) {
      return res.status(403).json({
        message: 'You cannot change this booking.',
      });
    }

    if (!isAdmin) {
      if (isTourist) {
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
        ? booking.provider.ownerId
        : booking.userId;

      if (recipientId && recipientId !== userId) {
        await tx.notification.create({
          data: {
            userId: recipientId,
            type: 'BOOKING',
            title: 'Booking status updated',
            body: `Your booking with ${booking.provider.name} is now ${status.toLowerCase()}.`,
          },
        });
      }

      return result;
    });

    return res.json(updated);
  } catch (error) {
    console.error('Failed to update booking:', error);

    return res.status(500).json({
      message: 'Could not update the booking. Please try again.',
    });
  }
});

export default r;
