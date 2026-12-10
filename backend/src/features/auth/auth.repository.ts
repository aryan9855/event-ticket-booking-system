import { Role, User } from '@prisma/client';
import { prisma } from '../../db/prisma';

export interface CreateUserParams {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

export class AuthRepository {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async createUser(params: CreateUserParams): Promise<User> {
    return prisma.user.create({
      data: {
        name: params.name,
        email: params.email,
        passwordHash: params.passwordHash,
        role: params.role ?? 'USER',
      },
    });
  }
}
