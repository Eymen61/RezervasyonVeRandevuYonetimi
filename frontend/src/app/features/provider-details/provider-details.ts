import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { ProviderService, ProviderDetail, ServiceItem } from '../../services/provider.service';
import { QuickBookingDialogComponent } from './quick-booking-dialog/quick-booking-dialog';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-provider-details',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatSnackBarModule,
    MatDialogModule,
    RouterModule
  ],
  templateUrl: './provider-details.html',
  styleUrl: './provider-details.scss'
})
export class ProviderDetailsComponent implements OnInit {
  provider: ProviderDetail | null = null;
  isLoading = false;
  providerId: number = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private providerService: ProviderService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog
  ) { }

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.providerId = +params['id'];
      this.loadProviderDetails();
    });
  }

  loadProviderDetails() {
    this.isLoading = true;
    
    this.providerService.getProviderById(this.providerId)
      .pipe(finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (data) => {
          this.provider = data;
        },
        error: (error) => {
          this.snackBar.open('Sağlayıcı detayları yüklenemedi: ' + (error.error?.message || error.message), 'Kapat', { duration: 5000 });
        }
      });
  }

  bookService(serviceId: number) {
    const selectedService = this.provider?.services.find(s => s.id === serviceId);
    
    if (!selectedService || !this.provider) {
      this.snackBar.open('Hizmet bilgileri yüklenemedi', 'Kapat', { duration: 3000 });
      return;
    }

    const dialogRef = this.dialog.open(QuickBookingDialogComponent, {
      width: '600px',
      data: {
        providerId: this.providerId,
        providerName: this.provider.businessName,
        service: selectedService
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.snackBar.open('Randevu başarıyla oluşturuldu!', 'Kapat', { duration: 3000 });
      }
    });
  }

  goBack() {
    this.router.navigate(['/browse-providers']);
  }
}
