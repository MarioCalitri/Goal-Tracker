import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { GoalService } from '../services/goal.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="dashboard">
      <header class="dashboard-header">
        <div>
          <h1>Goal Dashboard</h1>
          <p *ngIf="auth.currentUser() as user">Welcome back, {{ user.name }}.</p>
        </div>
        <a routerLink="/setup" class="btn">Goal Wizard</a>
      </header>

      <div class="stats-grid">
        <div class="stat-card">
          <span class="label">Target Weight</span>
          <strong class="value">
            {{ goalService.summary().targetWeight !== null ? (goalService.summary().targetWeight | number:'1.1-1') + ' lbs' : 'Not set' }}
          </strong>
        </div>

        <div class="stat-card">
          <span class="label">Current Weight</span>
          <strong class="value">
            {{ goalService.summary().currentWeight !== null ? (goalService.summary().currentWeight | number:'1.1-1') + ' lbs' : 'No entry yet' }}
          </strong>
        </div>

        <div class="stat-card">
          <span class="label">Difference to Goal</span>
          <strong class="value">
            {{ goalService.summary().remainingWeight !== null ? (goalService.summary().remainingWeight | number:'1.1-1') + ' lbs' : '--' }}
          </strong>
        </div>

        <div class="stat-card">
          <span class="label">Progress</span>
          <strong class="value">
            {{ goalService.summary().progressPercent !== null ? goalService.summary().progressPercent + '%' : '--' }}
          </strong>
        </div>
      </div>

      <section class="recent-entries" *ngIf="goalService.entries().length > 0">
        <h2>Recent Weigh-Ins</h2>
        <ul>
          <li *ngFor="let item of goalService.entries().slice(0, 5)">
            <span>{{ item.entry_date }}</span>
            <strong>{{ item.weight | number:'1.1-1' }} lbs</strong>
            <span *ngIf="item.notes"> — {{ item.notes }}</span>
          </li>
        </ul>
      </section>
    </section>
  `,
})
export class DashboardComponent implements OnInit {
  auth = inject(AuthService);
  goalService = inject(GoalService);

  ngOnInit(): void {
    this.goalService.loadEntries().subscribe({
      error: () => {
        // Keeps locally stored entries when get_weights.php is not yet created
      },
    });
  }
}