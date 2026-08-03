import { Request, Response, NextFunction } from 'express';
import {
  fileIncident,
  listIncidents,
  getIncidentById,
  assignIncident,
  appendIncidentNote,
  escalateIncident,
  resolveIncident,
  reopenIncident,
  setIncidentPriority,
} from './incidents.service';
import {
  fileIncidentSchema,
  listIncidentsQuerySchema,
  assignIncidentSchema,
  appendNoteSchema,
  resolveIncidentSchema,
  setIncidentPrioritySchema,
} from './incidents.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function fileIncidentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = fileIncidentSchema.parse(req.body);
    const result = await fileIncident(validated, actorFromReq(req), req);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listIncidentsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = listIncidentsQuerySchema.parse(req.query);
    const result = await listIncidents(validated, actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getIncidentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getIncidentById(req.params.id, actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function setIncidentPriorityHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = setIncidentPrioritySchema.parse(req.body);
    const result = await setIncidentPriority(req.params.id, validated.priority, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function assignIncidentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = assignIncidentSchema.parse(req.body);
    const result = await assignIncident(req.params.id, validated.assignedToUserId, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function appendNoteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = appendNoteSchema.parse(req.body);
    const result = await appendIncidentNote(req.params.id, validated.note, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function escalateIncidentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await escalateIncident(req.params.id, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function resolveIncidentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = resolveIncidentSchema.parse(req.body);
    const result = await resolveIncident(req.params.id, validated.resolutionNotes, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function reopenIncidentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await reopenIncident(req.params.id, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
