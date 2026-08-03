import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import {
  fileIncidentHandler,
  listIncidentsHandler,
  getIncidentHandler,
  assignIncidentHandler,
  appendNoteHandler,
  escalateIncidentHandler,
  resolveIncidentHandler,
  reopenIncidentHandler,
  setIncidentPriorityHandler,
} from './incidents.controller';

export const incidentsRouter = Router();

// Filing endpoints per app role
incidentsRouter.post(
  '/driver/incidents',
  requireAuth,
  requireRole(Role.DRIVER),
  idempotent(),
  fileIncidentHandler,
);

incidentsRouter.post(
  '/attendant/incidents',
  requireAuth,
  requireRole(Role.ONFIELD_ATTENDANT),
  idempotent(),
  fileIncidentHandler,
);

incidentsRouter.post(
  '/manager/incidents',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN),
  idempotent(),
  fileIncidentHandler,
);

// Triage & Management endpoints - Phase 13: widened to OPS_ADMIN/SUPPORT_AGENT,
// "complaint management" being squarely their job per CLAUDE.md's MVP bullet list.
// getIncidentOrThrow's company-scope check (assertCompanyScope) already bypasses
// correctly for every Admin Dashboard role, not just SUPER_ADMIN, so these are safe to
// widen without any service-layer change.
incidentsRouter.get(
  '/incidents',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  listIncidentsHandler,
);

// Single-ticket detail view (Sections A-D of the dispute detail page) - same role list as
// the list endpoint above, same company-scope check inside getIncidentById.
incidentsRouter.get(
  '/incidents/:id',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  getIncidentHandler,
);

incidentsRouter.post(
  '/incidents/:id/assign',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN),
  idempotent(),
  assignIncidentHandler,
);

// Triage priority override - same role list as resolve/reopen below (support-agent-level
// triage decision, not a pure admin one like assign).
incidentsRouter.patch(
  '/incidents/:id/priority',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  setIncidentPriorityHandler,
);

incidentsRouter.post(
  '/incidents/:id/note',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  appendNoteHandler,
);

incidentsRouter.post(
  '/incidents/:id/escalate',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  escalateIncidentHandler,
);

incidentsRouter.post(
  '/incidents/:id/resolve',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  resolveIncidentHandler,
);

incidentsRouter.post(
  '/incidents/:id/reopen',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  reopenIncidentHandler,
);
