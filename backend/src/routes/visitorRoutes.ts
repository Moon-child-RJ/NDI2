import { Router } from 'express';
import { createVisitor, getVisitor, updateVisitor } from '../controllers/museumController';

export const visitorRoutes = Router();

visitorRoutes.post('/', createVisitor);
visitorRoutes.get('/:id', getVisitor);
visitorRoutes.patch('/:id', updateVisitor);
