import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { SalesReport } from '../models/home/sales-report';
import { Platform } from '../models/online-sales/platform';
import { environment } from '../../environments/environment.development';
import { ParamKey } from '../models/shared/param-key';
import { getNormalizedDateRangeParam } from '../utils/common-utils';
import { PageResult } from '@next.client/shared';

type RevenueReportBytime = {
  unit: string;
  time: string;
  revenue: number;
  cost: number;
  profit: number;
};

type ChannelRevenueReport = {
  shopId: number;
  shopName: string;
  platform: Platform;
  revenue: number;
  quantity: number;
  profit: number;
};

type ChannelMonthlyRevenueReport = {
  shopName: string;
  shopId: number;
  platform: Platform;
  revenue: number;
  quantity: number;
  profit: number;
  monthlyReports: {
    month: number;
    revenue: number;
    quantity: number;
    profit: number;
  }[];
};

type TopProductReport = {
  productId: number;
  productName: string;
  brand: string;
  revenue: number;
  quantity: number;
  profit: number;
  platforms: {
    name: Platform;
    revenue: number;
    quantity: number;
    profit: number;
  }[];
};

type RevenueReport = {
  year: number;
  month: string;
  revenue: number;
  cost: number;
  discount: number;
  otherFee: number;
  fees: { amount: number; name: string }[];
  estimatedProfit: number;
};

type TopCustomerReport = {
  code: string;
  name: string;
  revenue: number;
  cost: number;
  debt: number;
  profit: number;
  quantity: number;
};

type TopSupplierReport = {
  code: string;
  name: string;
  cost: number;
  debt: number;
  quantity: number;
};

type StaffRevenueReport = {
  userId: string;
  userName: string;
  fullName: string;
  revenue: number;
};

type BrandRevenueReport = {
  brandName: string;
  brandId: number;
  revenue: number;
  quantity: number;
  profit: number;
  platforms: {
    name: Platform;
    revenue: number;
    quantity: number;
    profit: number;
  }[];
};

type BrandMonthlyRevenueReport = {
  brandName: string;
  brandId: number;
  revenue: number;
  quantity: number;
  profit: number;
  monthlyReports: {
    month: number;
    revenue: number;
    quantity: number;
    profit: number;
  }[];
};

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  private readonly _http = inject(HttpClient);

  fetchOverview(
    branchId?: number,
    context?: HttpContext
  ): Observable<SalesReport> {
    const httpParams = new HttpParams({
      fromObject: {
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    return this._http.get<SalesReport>(
      `${environment.apiUrl}/api/OverviewReport/GetOverview`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchRevenue(
    date: [Date, Date],
    timeUnit: string,
    branchId?: number,
    context?: HttpContext
  ): Observable<RevenueReportBytime[]> {
    const dateRangeParams = Object.fromEntries(
      Object.entries(getNormalizedDateRangeParam(date)!).map(
        ([key, { value, ref }]) => [key, value]
      )
    );

    const httpParams = new HttpParams({
      fromObject: {
        ...dateRangeParams,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    }).set('timeUnit', timeUnit);

    return this._http.get<RevenueReportBytime[]>(
      `${environment.apiUrl}/api/OverviewReport/GetRevenues`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchChannelRevenue(
    date: [Date, Date],
    branchIds: number[],
    context?: HttpContext
  ): Observable<ChannelRevenueReport[]> {
    const dateRangeParams = Object.fromEntries(
      Object.entries(getNormalizedDateRangeParam(date)!).map(
        ([key, { value, ref }]) => [key, value]
      )
    );

    const httpParams = new HttpParams({
      fromObject: { ...dateRangeParams, [ParamKey.Branches]: branchIds },
    });

    return this._http.get<ChannelRevenueReport[]>(
      `${environment.apiUrl}/api/SaleReport/GetShopReport`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchChannelMonthlyRevenue(
    channelId: number,
    year: number,
    branchId?: number,
    context?: HttpContext
  ): Observable<ChannelMonthlyRevenueReport> {
    const httpParams = new HttpParams({
      fromObject: {
        year,
        [ParamKey.Channel]: channelId,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    return this._http.get<ChannelMonthlyRevenueReport>(
      `${environment.apiUrl}/api/SaleReport/GetShopMonthlyReport`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchTopProducts(
    date: [Date, Date],
    sortBy: string,
    pageIndex: number,
    pageSize: number,
    branchId?: number,
    channelId?: number,
    context?: HttpContext
  ): Observable<PageResult<TopProductReport>> {
    const dateRangeParams = Object.fromEntries(
      Object.entries(getNormalizedDateRangeParam(date)!).map(
        ([key, { value, ref }]) => [key, value]
      )
    );

    let httpParams = new HttpParams({
      fromObject: {
        ...dateRangeParams,
        [ParamKey.PageIndex]: pageIndex,
        [ParamKey.PageSize]: pageSize,
        [ParamKey.SortBy]: sortBy,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    if (channelId) httpParams = httpParams.set(ParamKey.Channel, channelId);

    return this._http.get<PageResult<TopProductReport>>(
      `${environment.apiUrl}/api/OverviewReport/GetTopProducts`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchRevenueReport(
    date: [Date, Date],
    branchId?: number,
    context?: HttpContext
  ): Observable<RevenueReport> {
    const dateRangeParams = Object.fromEntries(
      Object.entries(getNormalizedDateRangeParam(date)!).map(
        ([key, { value, ref }]) => [key, value]
      )
    );

    const httpParams = new HttpParams({
      fromObject: {
        ...dateRangeParams,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    return this._http.get<RevenueReport>(
      `${environment.apiUrl}/api/OverviewReport/GetRevenueReport`,
      { params: httpParams, context }
    );
  }

  fetchTopCustomers(
    date: [Date, Date],
    sortBy: string,
    pageIndex: number,
    pageSize: number,
    branchId?: number,
    context?: HttpContext
  ): Observable<PageResult<TopCustomerReport>> {
    const dateRangeParams = Object.fromEntries(
      Object.entries(getNormalizedDateRangeParam(date)!).map(
        ([key, { value, ref }]) => [key, value]
      )
    );

    const httpParams = new HttpParams({
      fromObject: {
        ...dateRangeParams,
        [ParamKey.PageIndex]: pageIndex,
        [ParamKey.PageSize]: pageSize,
        [ParamKey.SortBy]: sortBy,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    return this._http.get<PageResult<TopCustomerReport>>(
      `${environment.apiUrl}/api/CustomerReport/GetTopCustomers`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchTopSuppliers(
    date: [Date, Date],
    sortBy: string,
    pageIndex: number,
    pageSize: number,
    branchId?: number,
    context?: HttpContext
  ): Observable<PageResult<TopSupplierReport>> {
    const dateRangeParams = Object.fromEntries(
      Object.entries(getNormalizedDateRangeParam(date)!).map(
        ([key, { value, ref }]) => [key, value]
      )
    );

    const httpParams = new HttpParams({
      fromObject: {
        ...dateRangeParams,
        [ParamKey.PageIndex]: pageIndex,
        [ParamKey.PageSize]: pageSize,
        [ParamKey.SortBy]: sortBy,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    return this._http.get<PageResult<TopSupplierReport>>(
      `${environment.apiUrl}/api/SupplierReport/GetTopSuppliers`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchStaffRevenue(
    date: [Date, Date],
    branchId?: number,
    context?: HttpContext
  ): Observable<StaffRevenueReport[]> {
    const dateRangeParams = Object.fromEntries(
      Object.entries(getNormalizedDateRangeParam(date)!).map(
        ([key, { value, ref }]) => [key, value]
      )
    );

    const httpParams = new HttpParams({
      fromObject: {
        ...dateRangeParams,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    return this._http.get<StaffRevenueReport[]>(
      `${environment.apiUrl}/api/Kpi/GetRevenues`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchBrandReport(
    date: [Date, Date],
    branchId?: number,
    context?: HttpContext
  ): Observable<BrandRevenueReport[]> {
    const dateRangeParams = Object.fromEntries(
      Object.entries(getNormalizedDateRangeParam(date)!).map(
        ([key, { value, ref }]) => [key, value]
      )
    );

    const httpParams = new HttpParams({
      fromObject: {
        ...dateRangeParams,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    return this._http.get<BrandRevenueReport[]>(
      `${environment.apiUrl}/api/OverviewReport/GetBrandReport`,
      {
        params: httpParams,
        context,
      }
    );
  }

  fetchBrandMonthlyReport(
    brandId: number,
    year: number,
    branchId?: number,
    context?: HttpContext
  ): Observable<BrandMonthlyRevenueReport> {
    const httpParams = new HttpParams({
      fromObject: {
        year,
        brandId,
        [ParamKey.Branches]: [branchId].filter(Boolean) as number[],
      },
    });

    return this._http.get<BrandMonthlyRevenueReport>(
      `${environment.apiUrl}/api/SaleReport/GetBrandRevenue`,
      {
        params: httpParams,
        context,
      }
    );
  }
}
