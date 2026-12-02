const prisma = require('../config/prisma');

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
    include: { user: true },
  });
}

async function signup({ email, nickname, passwordHash, tokenHash, expiresAt }) {
  try {
    return await prisma.$transaction(async (tx) => {
      const existingEmail = await tx.user.findUnique({ where: { email } });
      if (existingEmail) {
        const error = new Error('이미 사용 중인 이메일입니다.');
        error.code = 'EMAIL_IN_USE';
        error.status = 409;
        throw error;
      }

      const existingNickname = await tx.user.findUnique({ where: { nickname } });
      if (existingNickname) {
        const error = new Error('이미 사용 중인 닉네임입니다.');
        error.code = 'NICKNAME_IN_USE';
        error.status = 409;
        throw error;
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
        },
      });

      await tx.session.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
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
      const conflictError = new Error(
        nicknameConflict ? '이미 사용 중인 닉네임입니다.' : '이미 사용 중인 이메일입니다.',
      );
      conflictError.code = nicknameConflict ? 'NICKNAME_IN_USE' : 'EMAIL_IN_USE';
      conflictError.status = 409;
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
