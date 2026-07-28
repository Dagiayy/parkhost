import { Request, Response } from 'express';
import { CompanyStatus } from '@prisma/client';
import * as companiesService from './companies.service';

export async function createCompanyHandler(req: Request, res: Response) {
  const company = await companiesService.createCompany(req.user!.id, req.body, req);
  res.status(201).json({ company });
}

export async function listCompaniesHandler(req: Request, res: Response) {
  const { status } = req.query as { status?: CompanyStatus };
  const companies = await companiesService.listCompaniesForUser(req.user!.id, req.user!.role, status);
  res.json({ companies });
}

export async function getCompanyHandler(req: Request, res: Response) {
  const company = await companiesService.getCompanyById(req.params.id, req.user!.id, req.user!.role);
  res.json({ company });
}

export async function updateCompanyStatusHandler(req: Request, res: Response) {
  const { status, commissionRate } = req.body;
  const company = await companiesService.updateCompanyStatus(
    req.params.id,
    req.user!.id,
    status as CompanyStatus,
    commissionRate,
    req,
  );
  res.json({ company });
}

export async function updateCompanyDetailsHandler(req: Request, res: Response) {
  const company = await companiesService.updateCompanyDetails(
    req.params.id,
    req.user!.id,
    req.user!.role,
    req.body,
    req,
  );
  res.json({ company });
}
