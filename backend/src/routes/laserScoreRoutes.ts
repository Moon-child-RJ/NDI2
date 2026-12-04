import { Router } from 'express';
import { deleteScore, getLaserGhost, getLaserScores, postLaserScore } from '../controllers/museumController';

/* Classement du Labyrinthe des Archives Oubliees (defi LaserGame Evolution). */
export const laserScoreRoutes = Router();

laserScoreRoutes.get('/', getLaserScores);
laserScoreRoutes.post('/', postLaserScore);
laserScoreRoutes.get('/ghost', getLaserGhost);
laserScoreRoutes.delete('/:id', deleteScore);
