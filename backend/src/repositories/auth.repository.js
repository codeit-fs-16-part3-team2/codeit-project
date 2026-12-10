const prisma = require('../config/prisma');
const { ConflictError } = require('../errors/app-error');

async function findUserByEmail(email) {
  return prisma.user.findUnique({ where: { email } });
}

async function findUserByNickname(nickname) {
  return prisma.user.findUnique({ where: { nickname } });
}

async function findValidSessionByTokenHash(tokenHash) {
  return prisma.session.findFirst({
    where: {
      tokenHash,
      expiresAt: { gt: new Date() },
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          nickname: true,
          pointBalance: true,
        },
      },
    },
  });
}

async function signup({ email, nickname, passwordHash, tokenHash, expiresAt }) {
  try {
    return await prisma.$transaction(async (tx) => {
      const existingUsers = await tx.user.findMany({
        where: {
          OR: [{ email }, { nickname }],
        },
        select: {
          email: true,
          nickname: true,
        },
      });

      if (existingUsers.some((existingUser) => existingUser.email === email)) {
        throw new ConflictError('이미 사용 중인 이메일입니다.', 'EMAIL_IN_USE');
      }

      if (existingUsers.some((existingUser) => existingUser.nickname === nickname)) {
        throw new ConflictError('이미 사용 중인 닉네임입니다.', 'NICKNAME_IN_USE');
      }

      const user = await tx.user.create({
        data: {
          email,
          nickname,
          passwordHash,
          pointBalance: 10,
          pointEntries: {
            create: {
              kind: 'SIGNUP_BONUS',
              amount: 10,
            },
          },
          sessions: {
            create: {
              tokenHash,
              expiresAt,
            },
          },
        },
      });

      return user;
    });
  } catch (error) {
    if (error.code === 'P2002') {
      const targets = error.meta?.target || [];
      const targetText = Array.isArray(targets) ? targets.join(',') : String(targets);
      const nicknameConflict =
        targetText.includes('nickname') || targetText.includes('user_nickname_key');
      const conflictError = new ConflictError(
        nicknameConflict ? '이미 사용 중인 닉네임입니다.' : '이미 사용 중인 이메일입니다.',
        nicknameConflict ? 'NICKNAME_IN_USE' : 'EMAIL_IN_USE',
      );
      throw conflictError;
    }
    throw error;
  }
}

async function createLoginSession({ userId, tokenHash, expiresAt }) {
  return prisma.session.create({
    data: { userId, tokenHash, expiresAt },
  });
}

async function deleteSessionByTokenHash(tokenHash) {
  return prisma.session.deleteMany({ where: { tokenHash } });
}

module.exports = {
  findUserByEmail,
  findUserByNickname,
  findValidSessionByTokenHash,
  signup,
  createLoginSession,
  deleteSessionByTokenHash,
};
