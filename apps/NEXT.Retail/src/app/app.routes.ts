import { Route } from '@angular/router';
import { Login } from './pages/auth/login';
import { ForgotPassword } from './pages/auth/forgot-password';
import { EmailConfirm } from './pages/auth/email-confirm';
import { LoginOtp } from './pages/auth/login-otp';
import { loginOtpGuard } from './guards/login-otp.guard';
import { unauthenticatedGuard } from '@next.client/shared';
import { NotFound } from './pages/home/not-found';
import { AccountTable } from './pages/account/account-table';
import { authenticationGuard } from './guards/authentication.guard';
import { ResetPassword } from './pages/auth/reset-password';
import { resetPasswordGuard } from './guards/reset-password.guard';
import { navItems } from './utils/nav-items';
import { BranchTable } from './pages/phototak/branch-table';
import { BoothTable } from './pages/phototak/booth-table';
import { VoucherTable } from './pages/phototak/voucher-table';
import { TopicTable } from './pages/phototak/topic-table';
import { FrameTable } from './pages/phototak/frame-table';
import { PhototakInvoiceTable } from './pages/phototak/invoice-table';
import { DashboardTable } from './pages/phototak/dashboard-table';
import { SettingTable } from './pages/phototak/setting-table';
import { PaymentTable } from './pages/phototak/payment-table';
import { SettingHistoryTable } from './pages/phototak/setting-history-table';
import { permissionGuard } from './guards/permission.guard';
import { Permissions } from './utils/permissions';

export const appRoutes: Route[] = [
  {
    path: '',
    component: Login,
    runGuardsAndResolvers: 'always',
    canActivate: [unauthenticatedGuard],
  },
  {
    path: 'auth',
    children: [
      {
        path: 'reset-password',
        component: ResetPassword,
        runGuardsAndResolvers: 'always',
        canActivate: [unauthenticatedGuard, resetPasswordGuard],
      },
      {
        path: 'forgot-password',
        component: ForgotPassword,
        runGuardsAndResolvers: 'always',
        canActivate: [unauthenticatedGuard],
      },
      {
        path: 'email-confirm',
        component: EmailConfirm,
      },
      {
        path: 'otp-login',
        component: LoginOtp,
        runGuardsAndResolvers: 'always',
        canActivate: [unauthenticatedGuard, loginOtpGuard],
      },
    ],
  },
  
  // ====== ACCOUNT ======
  {
    path: 'account',
    runGuardsAndResolvers: 'always',
    canActivateChild: [authenticationGuard, permissionGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'list' },
      { path: 'list', component: AccountTable, data: { title: navItems[0]!.children![0]!.label, permissions: [Permissions.UserRead] } },
    ],
  },
  // ===== PHOTOBOOTH (phải đăng nhập) =====
  {
    path: '',
    runGuardsAndResolvers: 'always',
    canActivateChild: [authenticationGuard, permissionGuard],
    children: [
      { path: 'branch', component: BranchTable, data: { title: navItems[1]!.label, permissions: [Permissions.BranchRead] } },
      { path: 'booth', component: BoothTable, data: { title: navItems[2]!.label, permissions: [Permissions.BoothRead] } },
      { path: 'voucher', component: VoucherTable, data: { title: navItems[3]!.label, permissions: [Permissions.VoucherRead] } },
      { path: 'invoice', component: PhototakInvoiceTable, data: { title: navItems[4]!.label, permissions: [Permissions.InvoiceRead] } },
      { path: 'dashboard', component: DashboardTable, data: { title: navItems[5]!.label, permissions: [Permissions.DashboardRead] } },
      { path: 'payment', component: PaymentTable, data: { title: navItems[7]!.label, permissions: [Permissions.PaymentRead] } },
      {
        path: 'setting',
        children: [
          { path: 'topic', component: TopicTable, data: { title: navItems[6]!.children![0]!.label, permissions: [Permissions.TopicRead] } },
          { path: 'frame', component: FrameTable, data: { title: navItems[6]!.children![1]!.label, permissions: [Permissions.FrameRead] } },
          { path: 'setting', component: SettingTable, data: { title: navItems[6]!.children![2]!.label, permissions: [Permissions.SettingRead] } },
          { path: 'history', component: SettingHistoryTable, data: { title: navItems[6]!.children![3]!.label, permissions: [Permissions.SettingRead] } },
        ],
      },
    ],
  },
  { path: 'not-found', component: NotFound },
  { path: '**', component: NotFound, pathMatch: 'full' },
];
