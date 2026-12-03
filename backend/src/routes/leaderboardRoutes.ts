import { Router } from 'express';
import { deleteScore, getLeaderboard, postScore } from '../controllers/museumController';

export const leaderboardRoutes = Router();

leaderboardRoutes.get('/', getLeaderboard);
leaderboardRoutes.post('/', postScore);
leaderboardRoutes.delete('/:id', deleteScore);
