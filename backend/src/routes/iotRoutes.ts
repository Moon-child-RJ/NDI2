import { Router } from 'express';
import { getTelemetry, postAnomaly } from '../controllers/museumController';

export const iotRoutes = Router();

iotRoutes.get('/telemetry', getTelemetry);
iotRoutes.post('/anomaly', postAnomaly);
