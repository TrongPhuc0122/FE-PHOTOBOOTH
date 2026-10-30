import { Route } from '@angular/router';
import { Login } from './pages/auth/login';
import { ForgotPassword } from './pages/auth/forgot-password';
import { EmailConfirm } from './pages/auth/email-confirm';
import { LoginOtp } from './pages/auth/login-otp';
import { loginOtpGuard } from './guards/login-otp.guard';
import { authorizationGuard } from './guards/authorization.guard';
import { unauthenticatedGuard } from '@next.client/shared';
import { NotFound } from './pages/home/not-found';
import { AccountTable } from './pages/account/account-table';
import {
  accountListResolver,
  rolesListResolver,
} from './resolvers/account.resolver';
import { RoleTable } from './pages/account/role-table';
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
    canActivateChild: [authorizationGuard, authenticationGuard],
    children: [
      {
        path: 'list',
        component: AccountTable,
        data: {
          title: navItems[0]!.children![0]!.label,
          authOptions: {
            permissions: ['SettingAccount'],
          },
        },
        resolve: { response: accountListResolver },
      },
      {
        path: 'roles-permissions',
        component: RoleTable,
        data: {
          title: navItems[0]!.children![1]!.label,
          authOptions: {
            permissions: ['SettingAccount'],
          },
        },
        resolve: { response: rolesListResolver },
      },
    ],
  },
    // ===== PHOTOBOOTH =====
  { path: 'branch', component: BranchTable, data: { title: navItems[1]!.label } },
  { path: 'booth', component: BoothTable, data: { title: navItems[2]!.label } },
  { path: 'voucher', component: VoucherTable, data: { title: navItems[3]!.label } },
  { path: 'invoice', component: PhototakInvoiceTable, data: { title: navItems[4]!.label } },
  { path: 'dashboard', component: DashboardTable, data: { title: navItems[5]!.label } },
  {
    path: 'setting',
    children: [
      { path: 'topic', component: TopicTable, data: { title: navItems[6]!.children![0]!.label } },
      { path: 'frame', component: FrameTable, data: { title: navItems[6]!.children![1]!.label } },
      { path: 'setting', component: SettingTable, data: { title: navItems[6]!.children![2]!.label } },
    ],
  },
  { path: 'not-found', component: NotFound },
  { path: '**', component: NotFound, pathMatch: 'full' },
];
