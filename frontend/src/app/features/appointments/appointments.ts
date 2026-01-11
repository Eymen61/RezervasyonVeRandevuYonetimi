import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';
import { AppointmentService, Appointment } from '../../services/appointment.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatDialogModule,
    RouterModule
  ],
  templateUrl: './appointments.html',
  styleUrl: './appointments.scss'
})
export class AppointmentsComponent implements OnInit {
  appointments: Appointment[] = [];
  isLoading = false;

  constructor(
    private appointmentService: AppointmentService,
    private snackBar: MatSnackBar,
    private router: Router,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadAppointments();
  }

  loadAppointments() {
    this.isLoading = true;
    
    this.appointmentService.getMyAppointments()
      .pipe(finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (data) => {
          this.appointments = data;
        },
        error: (error) => {
          this.snackBar.open('Randevular yüklenemedi: ' + (error.error?.message || error.message), 'Kapat', { duration: 5000 });
        }
      });
  }

  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Pending': 'Bekliyor',
      'Confirmed': 'Onaylandı',
      'Completed': 'Tamamlandı',
      'Cancelled': 'İptal Edildi'
    };
    return statusMap[status] || status;
  }

  getStatusColor(status: string): string {
    const colorMap: { [key: string]: string } = {
      'Pending': 'warn',
      'Confirmed': 'primary',
      'Completed': 'accent',
      'Cancelled': ''
    };
    return colorMap[status] || '';
  }

  cancelAppointment(id: number) {
    if (confirm('Randevuyu iptal etmek istediğinize emin misiniz?')) {
      this.appointmentService.cancelAppointment(id, 'Müşteri tarafından iptal edildi').subscribe({
        next: () => {
          this.snackBar.open('Randevu iptal edildi', 'Kapat', { duration: 3000 });
          this.loadAppointments();
        },
        error: (error) => {
          console.error('Randevu iptal edilirken hata:', error);
          this.snackBar.open('Randevu iptal edilemedi', 'Kapat', { duration: 3000 });
        }
      });
    }
  }

  goBack() {
    this.router.navigate(['/customer-dashboard']);
  }
}
