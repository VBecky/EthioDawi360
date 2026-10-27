import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { auth, roles } from "../middleware/auth";
import bcrypt from "bcryptjs";

const r = Router();

r.use(auth, roles("ADMIN"));

const destinationSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(180)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must use lowercase letters, numbers and hyphens",
    ),
  region: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(10000),
  imageUrl: z.string().trim().url(),
  priceFrom: z.number().int().nonnegative(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),

  // Optional destination visit information.
  bestTimeToVisit: z.string().trim().max(200).optional(),
  recommendedDuration: z.string().trim().max(100).optional(),
  entranceFee: z.string().trim().max(200).optional(),
  openingHours: z.string().trim().max(200).optional(),
  difficultyLevel: z
    .string()
    .trim()
    .max(50)
    .optional(),
});

const destinationUpdateSchema = destinationSchema.partial();

function sendError(res: any, error: unknown, fallback: string) {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: string }).code;

    if (code === "P2002") {
      return res.status(409).json({
        message: "A destination with this slug already exists.",
      });
    }

    if (code === "P2025") {
      return res.status(404).json({
        message: "The requested record was not found.",
      });
    }

    if (code === "P2003") {
      return res.status(409).json({
        message:
          "This record is linked to other data and cannot be changed this way.",
      });
    }
  }

  console.error(fallback, error);
  return res.status(500).json({ message: fallback });
}

// Dashboard statistics
r.get("/stats", async (_req, res) => {
  try {
    const [users, destinations, providers, bookings, reviews] =
      await Promise.all([
        prisma.user.count(),
        prisma.destination.count(),
        prisma.provider.count(),
        prisma.booking.count(),
        prisma.review.count(),
      ]);

    res.json({ users, destinations, providers, bookings, reviews });
  } catch (error) {
    sendError(res, error, "Unable to load admin statistics.");
  }
});

// Booking management
r.get("/bookings", async (_req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        provider: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(bookings);
  } catch (error) {
    sendError(res, error, "Unable to load bookings.");
  }
});

// Provider management
r.get("/providers", async (_req, res) => {
  try {
    const providers = await prisma.provider.findMany({
      include: {
        owner: { select: { id: true, name: true, email: true } },
      },
      orderBy: { verified: "asc" },
    });

    res.json(providers);
  } catch (error) {
    sendError(res, error, "Unable to load providers.");
  }
});


const providerAccountSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
  type: z.enum(["GUIDE", "HOTEL", "RESTAURANT", "ACTIVITY", "TRANSPORT"]),
  region: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(5000),
  imageUrl: z.string().trim().url(),
  priceFrom: z.number().int().nonnegative(),
  destinationId: z.string().trim().optional(),
});

// Create a provider account and its linked provider profile.
// The router already applies auth and roles("ADMIN") to every route.
r.post("/providers", async (req, res) => {
  try {
    const input = providerAccountSchema.parse(req.body);

    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
          role: "PROVIDER",
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      });

      const provider = await tx.provider.create({
        data: {
          name: input.name,
          type: input.type,
          region: input.region,
          description: input.description,
          imageUrl: input.imageUrl,
          priceFrom: input.priceFrom,
          verified: false,
          ownerId: user.id,
          ...(input.destinationId
            ? { destinationId: input.destinationId }
            : {}),
        },
      });

      return { user, provider };
    });

    return res.status(201).json({
      message: "Provider account created successfully.",
      user: result.user,
      provider: result.provider,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Please check the provider account details.",
        errors: error.issues,
      });
    }

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    console.error("Unable to create provider account:", error);
    return res.status(500).json({
      message: "Unable to create provider account.",
    });
  }
});


// Provider verification
r.patch("/providers/:id/verification", async (req, res) => {
  try {
    const input = z
      .object({
        verified: z.boolean(),
        verificationNote: z.string().trim().max(500).optional(),
      })
      .parse(req.body);

    const provider = await prisma.provider.update({
      where: { id: req.params.id },
      data: {
        verified: input.verified,
        verificationNote: input.verificationNote ?? null,
      },
    });

    if (provider.ownerId) {
      await prisma.notification.create({
        data: {
          userId: provider.ownerId,
          type: "PROVIDER",
          title: input.verified
            ? "Provider verified"
            : "Verification update",
          body: input.verified
            ? `${provider.name} is now verified on EthioDawi360.`
            : "Your provider profile needs attention before it can be verified.",
        },
      });
    }

    res.json(provider);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Invalid verification details.",
        errors: error.issues,
      });
    }

    sendError(res, error, "Unable to update provider verification.");
  }
});

// List destinations, with optional search
r.get("/destinations", async (req, res) => {
  try {
    const search =
      typeof req.query.q === "string" ? req.query.q.trim() : "";

    const destinations = await prisma.destination.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { region: { contains: search, mode: "insensitive" } },
              { category: { contains: search, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: {
        _count: {
          select: {
            reviews: true,
            favorites: true,
            providers: true,
            tripStops: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    res.json(destinations);
  } catch (error) {
    sendError(res, error, "Unable to load destinations.");
  }
});

// Create destination
r.post("/destinations", async (req, res) => {
  try {
    const input = destinationSchema.parse(req.body);

    const destination = await prisma.destination.create({
      data: {
        ...input,
        rating: 0,
        reviewCount: 0,
      },
    });

    res.status(201).json(destination);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Please check the destination details.",
        errors: error.issues,
      });
    }

    sendError(res, error, "Unable to create destination.");
  }
});

// Update destination
r.patch("/destinations/:id", async (req, res) => {
  try {
    const input = destinationUpdateSchema.parse(req.body);

    if (Object.keys(input).length === 0) {
      return res.status(400).json({
        message: "Provide at least one field to update.",
      });
    }

    const destination = await prisma.destination.update({
      where: { id: req.params.id },
      data: input,
    });

    res.json(destination);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Please check the destination details.",
        errors: error.issues,
      });
    }

    sendError(res, error, "Unable to update destination.");
  }
});

// Delete destination
r.delete("/destinations/:id", async (req, res) => {
  try {
    const destination = await prisma.destination.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });

    if (!destination) {
      return res.status(404).json({
        message: "Destination not found.",
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.review.deleteMany({
        where: { destinationId: req.params.id },
      });

      await tx.favorite.deleteMany({
        where: { destinationId: req.params.id },
      });

      await tx.tripStop.deleteMany({
        where: { destinationId: req.params.id },
      });

      await tx.provider.updateMany({
        where: { destinationId: req.params.id },
        data: { destinationId: null },
      });

      await tx.destination.delete({
        where: { id: req.params.id },
      });
    });

    res.status(204).send();
  } catch (error) {
    sendError(res, error, "Unable to delete destination.");
  }
});

export default r;
