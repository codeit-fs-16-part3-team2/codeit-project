const bcrypt = require('bcryptjs');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash('SeedPassword1!', 12);

  const seller = await prisma.user.upsert({
    where: { email: 'seed-seller@example.com' },
    update: {},
    create: {
      email: 'seed-seller@example.com',
      nickname: '시드판매자',
      passwordHash,
      pointBalance: 0,
    },
  });

  const buyer = await prisma.user.upsert({
    where: { email: 'seed-buyer@example.com' },
    update: {},
    create: {
      email: 'seed-buyer@example.com',
      nickname: '시드구매자',
      passwordHash,
      pointBalance: 10,
    },
  });

  const signupEntry = await prisma.pointEntry.findFirst({
    where: {
      userId: buyer.id,
      kind: 'SIGNUP_BONUS',
    },
  });

  if (!signupEntry) {
    await prisma.pointEntry.create({
      data: {
        userId: buyer.id,
        kind: 'SIGNUP_BONUS',
        amount: 10,
      },
    });
  }

  const seedCard = await prisma.photoCard.upsert({
    where: { id: '00000000-0000-4000-8000-000000000001' },
    update: {
      name: '시드 콘서트 포토카드',
      minimumPrice: 4,
      grade: 'COMMON',
      genre: '콘서트',
      description: '12월 4일 배포 시연용 시드 카드입니다.',
      imageUrl: 'https://picsum.photos/360/270?random=seed-01',
      issuedQuantity: 3,
      createdByUserId: null,
    },
    create: {
      id: '00000000-0000-4000-8000-000000000001',
      name: '시드 콘서트 포토카드',
      minimumPrice: 4,
      grade: 'COMMON',
      genre: '콘서트',
      description: '12월 4일 배포 시연용 시드 카드입니다.',
      imageUrl: 'https://picsum.photos/360/270?random=seed-01',
      issuedQuantity: 3,
      createdByUserId: null,
    },
  });

  await prisma.inventory.upsert({
    where: {
      userId_photoCardId: {
        userId: seller.id,
        photoCardId: seedCard.id,
      },
    },
    update: {
      ownedQuantity: 3,
    },
    create: {
      userId: seller.id,
      photoCardId: seedCard.id,
      ownedQuantity: 3,
      lastAcquiredAt: new Date(),
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
