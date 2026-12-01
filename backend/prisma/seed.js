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

  const seedCards = [
    {
      name: '시드 콘서트 포토카드',
      minimumPrice: 4,
      grade: 'COMMON',
      genre: '콘서트',
      description: '12월 4일 배포 시연용 시드 카드입니다.',
      issuedQuantity: 3,
    },
    {
      name: '시드 앨범 포토카드',
      minimumPrice: 2,
      grade: 'COMMON',
      genre: '앨범',
      description: '앨범 발매 기념으로 제작한 시드 카드입니다.',
      issuedQuantity: 5,
    },
    {
      name: '시드 특전 포토카드',
      minimumPrice: 3,
      grade: 'RARE',
      genre: '특전',
      description: '구매 특전 콘셉트의 시드 카드입니다.',
      issuedQuantity: 4,
    },
    {
      name: '시드 팬싸 포토카드',
      minimumPrice: 5,
      grade: 'RARE',
      genre: '팬싸',
      description: '팬사인회 기념 콘셉트의 시드 카드입니다.',
      issuedQuantity: 3,
    },
    {
      name: '시드 시즌그리팅 포토카드',
      minimumPrice: 6,
      grade: 'SUPER RARE',
      genre: '시즌그리팅',
      description: '시즌그리팅 구성품 콘셉트의 시드 카드입니다.',
      issuedQuantity: 2,
    },
    {
      name: '시드 팬미팅 포토카드',
      minimumPrice: 4,
      grade: 'COMMON',
      genre: '팬미팅',
      description: '팬미팅 기념 콘셉트의 시드 카드입니다.',
      issuedQuantity: 4,
    },
    {
      name: '시드 MD 포토카드',
      minimumPrice: 7,
      grade: 'RARE',
      genre: 'MD',
      description: '공식 굿즈 콘셉트의 시드 카드입니다.',
      issuedQuantity: 3,
    },
    {
      name: '시드 콜라보 포토카드',
      minimumPrice: 8,
      grade: 'SUPER RARE',
      genre: '콜라보',
      description: '콜라보 이벤트 콘셉트의 시드 카드입니다.',
      issuedQuantity: 2,
    },
    {
      name: '시드 팬클럽 포토카드',
      minimumPrice: 3,
      grade: 'COMMON',
      genre: '팬클럽',
      description: '팬클럽 회원 기념 콘셉트의 시드 카드입니다.',
      issuedQuantity: 5,
    },
    {
      name: '시드 기타 포토카드',
      minimumPrice: 1,
      grade: 'COMMON',
      genre: '기타',
      description: '다양한 테마로 활용할 수 있는 시드 카드입니다.',
      issuedQuantity: 4,
    },
    {
      name: '시드 앨범 한정 포토카드',
      minimumPrice: 9,
      grade: 'LEGENDARY',
      genre: '앨범',
      description: '한정판 앨범 콘셉트의 시드 카드입니다.',
      issuedQuantity: 1,
    },
    {
      name: '시드 콘서트 앙코르 포토카드',
      minimumPrice: 5,
      grade: 'RARE',
      genre: '콘서트',
      description: '앙코르 무대 기념 콘셉트의 시드 카드입니다.',
      issuedQuantity: 3,
    },
    {
      name: '시드 특전 스페셜 포토카드',
      minimumPrice: 10,
      grade: 'SUPER RARE',
      genre: '특전',
      description: '스페셜 특전 콘셉트의 시드 카드입니다.',
      issuedQuantity: 2,
    },
    {
      name: '시드 팬싸 사인 포토카드',
      minimumPrice: 8,
      grade: 'LEGENDARY',
      genre: '팬싸',
      description: '사인회 기념 콘셉트의 시드 카드입니다.',
      issuedQuantity: 1,
    },
    {
      name: '시드 시즌그리팅 겨울 포토카드',
      minimumPrice: 4,
      grade: 'COMMON',
      genre: '시즌그리팅',
      description: '겨울 시즌그리팅 콘셉트의 시드 카드입니다.',
      issuedQuantity: 4,
    },
    {
      name: '시드 팬미팅 스페셜 포토카드',
      minimumPrice: 6,
      grade: 'RARE',
      genre: '팬미팅',
      description: '스페셜 팬미팅 콘셉트의 시드 카드입니다.',
      issuedQuantity: 3,
    },
    {
      name: '시드 MD 한정 포토카드',
      minimumPrice: 9,
      grade: 'SUPER RARE',
      genre: 'MD',
      description: '한정 굿즈 콘셉트의 시드 카드입니다.',
      issuedQuantity: 2,
    },
    {
      name: '시드 콜라보 스페셜 포토카드',
      minimumPrice: 7,
      grade: 'RARE',
      genre: '콜라보',
      description: '스페셜 콜라보 콘셉트의 시드 카드입니다.',
      issuedQuantity: 3,
    },
    {
      name: '시드 팬클럽 기념 포토카드',
      minimumPrice: 2,
      grade: 'COMMON',
      genre: '팬클럽',
      description: '팬클럽 기념일 콘셉트의 시드 카드입니다.',
      issuedQuantity: 5,
    },
    {
      name: '시드 기타 스페셜 포토카드',
      minimumPrice: 5,
      grade: 'RARE',
      genre: '기타',
      description: '스페셜 테마로 제작한 시드 카드입니다.',
      issuedQuantity: 3,
    },
  ];

  for (const [index, card] of seedCards.entries()) {
    const id = `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
    const cardData = {
      ...card,
      imageUrl: `https://picsum.photos/360/270?random=seed-${String(index + 1).padStart(2, '0')}`,
      createdByUserId: null,
    };
    const seedCard = await prisma.photoCard.upsert({
      where: { id },
      update: cardData,
      create: { id, ...cardData },
    });

    await prisma.inventory.upsert({
      where: {
        userId_photoCardId: {
          userId: seller.id,
          photoCardId: seedCard.id,
        },
      },
      update: {
        ownedQuantity: card.issuedQuantity,
      },
      create: {
        userId: seller.id,
        photoCardId: seedCard.id,
        ownedQuantity: card.issuedQuantity,
        lastAcquiredAt: new Date(),
      },
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
