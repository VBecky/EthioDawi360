import { PrismaClient, Role, ProviderType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('Password123!', 10);

  const users = [
    ['tourist@ethiodawi360.com', 'Abebe Traveler', Role.TOURIST],
    ['guide@ethiodawi360.com', 'Hana Tours', Role.PROVIDER],
    ['admin@ethiodawi360.com', 'EthioDawi Admin', Role.ADMIN],
  ] as const;

  for (const [email, name, role] of users) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { email, name, role, passwordHash: hash },
    });
  }

  const destinations = [
    {
      name: 'Lalibela',
      slug: 'lalibela',
      region: 'Amhara',
      category: 'History',
      description:
        'A remarkable complex of rock-hewn churches carved from living stone.',
      imageUrl: '/uploads/destinations/Lalibela.png',
      rating: 4.9,
      reviewCount: 128,
      priceFrom: 500,
      lat: 12.032,
      lng: 39.047,
    },
    {
      name: 'Simien Mountains',
      slug: 'simien-mountains',
      region: 'Amhara',
      category: 'Nature',
      description:
        'Dramatic escarpments, endemic wildlife and highland trekking.',
      imageUrl: '/uploads/destinations/Simienmountains.png',
      rating: 4.8,
      reviewCount: 94,
      priceFrom: 1000,
      lat: 13.183,
      lng: 38.066,
    },
    {
      name: 'Gondar',
      slug: 'gondar',
      region: 'Amhara',
      category: 'Culture',
      description:
        'Royal castles, churches and centuries of Ethiopian history.',
      imageUrl: '/uploads/destinations/Gondar.png',
      rating: 4.7,
      reviewCount: 76,
      priceFrom: 700,
      lat: 12.603,
      lng: 37.452,
    },
    {
      name: 'Axum',
      slug: 'axum',
      region: 'Tigray',
      category: 'History',
      description:
        'Ancient stelae, archaeological treasures and deep Ethiopian heritage.',
      imageUrl: '/uploads/destinations/Axum.png',
      rating: 4.7,
      reviewCount: 63,
      priceFrom: 650,
      lat: 14.130,
      lng: 38.718,
    },
    {
      name: 'Harar',
      slug: 'harar',
      region: 'Harari',
      category: 'Culture',
      description:
        'A historic walled city known for architecture, markets and coffee culture.',
      imageUrl: '/uploads/destinations/Harar.png',
      rating: 4.6,
      reviewCount: 51,
      priceFrom: 600,
      lat: 9.312,
      lng: 42.127,
    },
    {
      name: 'Bahir Dar',
      slug: 'bahir-dar',
      region: 'Amhara',
      category: 'Relaxation',
      description:
        'A lakeside base for Blue Nile Falls and Lake Tana adventures.',
      imageUrl: '/uploads/destinations/BahiDar.png',
      rating: 4.6,
      reviewCount: 44,
      priceFrom: 550,
      lat: 11.594,
      lng: 37.391,
    },
  ];

  for (const destination of destinations) {
    const { slug, ...destinationData } = destination;

    await prisma.destination.upsert({
      where: { slug },
      update: {
        imageUrl: destinationData.imageUrl,
      },
      create: {
        slug,
        ...destinationData,
      },
    });
  }

  const providerOwner = await prisma.user.findUniqueOrThrow({
    where: { email: 'guide@ethiodawi360.com' },
  });

  const providers = [
    [
      'Hana Ethiopia Guides',
      ProviderType.GUIDE,
      'Addis Ababa',
      'Licensed local guides for cultural and nature journeys.',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=80',
      4.9,
      1200,
      true,
    ],
    [
      'Highland Haven Hotel',
      ProviderType.HOTEL,
      'Lalibela',
      'Comfortable stay close to the historic churches.',
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
      4.7,
      1800,
      true,
    ],
    [
      'Buna & Beyond',
      ProviderType.RESTAURANT,
      'Addis Ababa',
      'Modern Ethiopian dining and coffee experiences.',
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
      4.8,
      450,
      true,
    ],
  ] as const;

  for (const provider of providers) {
    const [
      name,
      type,
      region,
      description,
      imageUrl,
      rating,
      priceFrom,
      verified,
    ] = provider;

    // Avoid creating duplicate providers every time the seed runs.
    const existingProvider = await prisma.provider.findFirst({
      where: { name },
    });

    if (!existingProvider) {
      await prisma.provider.create({
        data: {
          name,
          type,
          region,
          description,
          imageUrl,
          rating,
          priceFrom,
          verified,
          ownerId:
            type === ProviderType.GUIDE ? providerOwner.id : null,
        },
      });
    }
  }

  console.log('EthioDawi360 seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    throw error;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });