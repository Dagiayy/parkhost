import { Request, Response } from 'express';
import * as companyService from './company.service';
import { ListCompaniesQuery } from './company.schemas';

export async function listCompaniesForAdminHandler(req: Request, res: Response) {
  const result = await companyService.listCompaniesForAdmin(req.query as unknown as ListCompaniesQuery);
  res.json(result);
}

export async function updateCompanyStatusHandler(req: Request, res: Response) {
  const company = await companyService.updateCompanyStatus(req.user!, req.params.id, req.body, req);
  res.json({ company });
}
