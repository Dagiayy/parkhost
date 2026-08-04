import { Request, Response } from 'express';
import { CompanyDocumentType, CompanyStatus } from '@prisma/client';
import * as companiesService from './companies.service';
import { AppError } from '../../lib/errors';

export async function listCompaniesHandler(req: Request, res: Response) {
  const { status } = req.query as { status?: CompanyStatus };
  const companies = await companiesService.listCompaniesForUser(req.user!.id, req.user!.role, status);
  res.json({ companies });
}

export async function getCompanyHandler(req: Request, res: Response) {
  const company = await companiesService.getCompanyById(req.params.id, req.user!.id, req.user!.role);
  res.json({ company });
}

export async function createCompanyHandler(req: Request, res: Response) {
  const result = await companiesService.createCompanyByAdmin(req.user!, req.body, req);
  res.status(201).json(result);
}

export async function updateCompanyStatusHandler(req: Request, res: Response) {
  const { status, commissionRate } = req.body;
  const company = await companiesService.updateCompanyStatus(req.params.id, req.user!, status as CompanyStatus, commissionRate, req);
  res.json({ company });
}

export async function updateCompanyDetailsHandler(req: Request, res: Response) {
  const company = await companiesService.updateCompanyDetails(req.params.id, req.user!, req.body, req);
  res.json({ company });
}

export async function updateCompanyVerificationHandler(req: Request, res: Response) {
  const company = await companiesService.updateCompanyVerification(req.params.id, req.user!, req.body, req);
  res.json({ company });
}

export async function uploadCompanyDocumentHandler(req: Request, res: Response) {
  if (!req.file) {
    throw new AppError('A document file is required (field name "document")', 400);
  }
  const { type, expiresAt } = req.body as { type: CompanyDocumentType; expiresAt?: string };
  const document = await companiesService.addCompanyDocument(req.params.id, req.user!, type, req.file, expiresAt, req);
  res.status(201).json({ document });
}

export async function listCompanyDocumentsHandler(req: Request, res: Response) {
  const documents = await companiesService.listCompanyDocuments(req.params.id, req.user!);
  res.json({ documents });
}

export async function uploadCompanyLogoHandler(req: Request, res: Response) {
  if (!req.file) {
    throw new AppError('A logo file is required (field name "logo")', 400);
  }
  const result = await companiesService.addCompanyLogo(req.params.id, req.user!, req.file, req);
  res.status(201).json(result);
}
