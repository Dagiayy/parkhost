import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';

export const dashboardRouter = Router();

// These prove RBAC end-to-end: each route is only reachable by the matching role,
// independent of anything the client claims. Payloads are demo data on purpose -
// only the authentication/authorization layer is production-grade in this pass.

dashboardRouter.get('/admin/overview', requireAuth, requireRole(Role.SUPER_ADMIN), (req, res) => {
  res.json({
    scope: 'SUPER_ADMIN',
    viewer: req.user,
    stats: { totalUsers: 128, totalProviders: 34, totalDrivers: 91, openDisputes: 3 },
  });
});

dashboardRouter.get('/provider/overview', requireAuth, requireRole(Role.COMPANY_ADMIN), (req, res) => {
  res.json({
    scope: 'COMPANY_ADMIN',
    viewer: req.user,
    stats: { activeSpots: 6, bookingsToday: 11, monthlyEarnings: 2140.5 },
  });
});

dashboardRouter.get('/driver/overview', requireAuth, requireRole(Role.DRIVER), (req, res) => {
  res.json({
    scope: 'DRIVER',
    viewer: req.user,
    stats: { savedSpots: 4, activeBooking: null, completedBookings: 17 },
  });
});
