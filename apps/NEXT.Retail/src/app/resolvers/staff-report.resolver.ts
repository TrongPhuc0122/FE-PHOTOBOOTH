import { ResolveFn } from '@angular/router';
import { ReportService } from '../services/report.service';
import { inject } from '@angular/core';
import { startOfMonth } from 'date-fns';

export const staffReportResolver: ResolveFn<
  {
    userId: string;
    userName: string;
    fullName: string;
    revenue: number;
  }[]
> = (route, state) => {
  const service = inject(ReportService);

  const today = new Date();

  return service.fetchStaffRevenue([startOfMonth(today), today]);
};
