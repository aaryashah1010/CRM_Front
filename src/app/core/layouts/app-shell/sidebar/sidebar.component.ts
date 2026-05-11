import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../../auth/auth.service';

interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly path: string | null;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly primaryItems: ReadonlyArray<NavItem> = [
    { label: 'Dashboard',           icon: 'dashboard',     path: '/dashboard' },
    { label: 'User Management',     icon: 'group',         path: '/users' },
    { label: 'Employee Management', icon: 'badge',         path: '/employees' },
    { label: 'Customers',           icon: 'person',        path: '/customers' },
    { label: 'Vendors',             icon: 'store',         path: '/vendors' },
    { label: 'Product Categories',  icon: 'category',      path: '/product-categories' },
    { label: 'Products',            icon: 'inventory_2',   path: '/products' },
    { label: 'Leads/CRM',           icon: 'leaderboard',   path: '/leads' },
    { label: 'Follow-Ups',          icon: 'event_repeat',  path: '/followups' },
    { label: 'Quotations',          icon: 'request_quote', path: '/quotations' },
    { label: 'Sales Orders',        icon: 'shopping_cart', path: '/sales-orders' },
    { label: 'Purchase Orders',     icon: 'shopping_bag',  path: '/purchase-orders' },
    { label: 'Invoices',            icon: 'receipt_long',  path: '/invoices' },
    { label: 'Inventory',           icon: 'warehouse',     path: '/inventory' },
    { label: 'Vendor Payments',     icon: 'payments',      path: '/payments' },
    { label: 'Reports',             icon: 'bar_chart',     path: '/reports' },
    { label: 'Settings',            icon: 'settings',      path: '/settings' },
  ];

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
