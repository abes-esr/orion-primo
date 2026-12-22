import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CustomNdeLocationItemsContainerComponent } from './custom-nde-location-items-container.component';

describe('CustomNdeLocationItemsContainerComponent', () => {
  let component: CustomNdeLocationItemsContainerComponent;
  let fixture: ComponentFixture<CustomNdeLocationItemsContainerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CustomNdeLocationItemsContainerComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CustomNdeLocationItemsContainerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
