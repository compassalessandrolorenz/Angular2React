import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/user.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private subscription = new Subscription();

  currentUser: User | null = null;

  readonly featureCards = [
    {
      icon: '📣',
      title: 'Campaigns',
      description: 'Create, manage, and track your marketing campaigns.',
      badge: '3 active'
    },
    {
      icon: '📈',
      title: 'Analytics',
      description: 'Real-time insights into your campaign performance and ROI.',
      badge: 'Live'
    },
    {
      icon: '👥',
      title: 'Contacts',
      description: 'Manage your customer database and segment your audience.',
      badge: '1,240 contacts'
    },
    {
      icon: '🔗',
      title: 'Integrations',
      description: 'Connect with your favourite tools and automate workflows.',
      badge: '5 connected'
    },
    {
      icon: '📧',
      title: 'Email',
      description: 'Design and send targeted email campaigns.',
      badge: 'New'
    },
    {
      icon: '📅',
      title: 'Schedule',
      description: 'Plan and schedule your content calendar.',
      badge: null
    }
  ];

  ngOnInit(): void {
    this.subscription.add(
      this.authService.currentUser$.subscribe(user => {
        this.currentUser = user;
        this.cdr.markForCheck();
      })
    );
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  trackByTitle(_index: number, card: { title: string }): string {
    return card.title;
  }
}