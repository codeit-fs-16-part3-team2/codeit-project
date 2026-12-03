const { z } = require('zod');

const emailSchema = z.string().trim().email().transform((email) => email.toLowerCase());

const signupSchema = z
  .object({
    email: emailSchema,
    nickname: z.string().min(2).max(12),
    password: z.string().min(8).max(32).regex(/^\S+$/),
    passwordConfirmation: z.string(),
  })
  .refine((input) => input.password === input.passwordConfirmation, {
    path: ['passwordConfirmation'],
  });

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

module.exports = { signupSchema, loginSchema };
