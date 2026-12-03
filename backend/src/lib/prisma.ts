import { PrismaClient } from '@prisma/client';

/** Instance unique du client Prisma partagee par toute l'application. */
export const prisma = new PrismaClient();
