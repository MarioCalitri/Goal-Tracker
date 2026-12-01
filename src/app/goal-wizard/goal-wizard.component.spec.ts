import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GoalWizardComponent } from './goal-wizard.component';

describe('GoalWizardComponent', () => {
  let component: GoalWizardComponent;
  let fixture: ComponentFixture<GoalWizardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GoalWizardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GoalWizardComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
