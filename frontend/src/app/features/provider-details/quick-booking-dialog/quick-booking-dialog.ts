import { Component, Inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, DateAdapter, MAT_DATE_FORMATS, MAT_NATIVE_DATE_FORMATS, NativeDateAdapter } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProviderService, ServiceItem } from '../../../services/provider.service';
import { AppointmentService } from '../../../services/appointment.service';
import { finalize } from 'rxjs';

export interface QuickBookingDialogData {
  providerId: number;
  providerName: string;
  service: ServiceItem;
}

@Component({
  selector: 'app-quick-booking-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    ReactiveFormsModule
  ],
  providers: [
    { provide: DateAdapter, useClass: NativeDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: MAT_NATIVE_DATE_FORMATS }
  ],
  templateUrl: './quick-booking-dialog.html',
  styleUrl: './quick-booking-dialog.scss'
})
export class QuickBookingDialogComponent implements OnInit {
  bookingForm: FormGroup;
  availableHours: string[] = [];
  isLoadingSlots = false;
  isSubmitting = false;
  minDate = new Date();

  constructor(
    public dialogRef: MatDialogRef<QuickBookingDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: QuickBookingDialogData,
    private fb: FormBuilder,
    private providerService: ProviderService,
    private appointmentService: AppointmentService,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) {
    this.bookingForm = this.fb.group({
      date: ['', Validators.required],
      time: ['', Validators.required]
    });
  }

  ngOnInit() {
    // Tarih değiştiğinde saatleri yükle
    this.bookingForm.get('date')?.valueChanges.subscribe((date: Date) => {
      if (date) {
        this.loadAvailableSlots(date);
      }
    });
  }

  loadAvailableSlots(date: Date) {
    this.isLoadingSlots = true;
    this.availableHours = [];
    this.bookingForm.patchValue({ time: '' });

    this.providerService.getAvailableSlots(this.data.providerId, this.data.service.id, date)
      .pipe(finalize(() => {
        this.isLoadingSlots = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (slots: string[]) => {
          this.availableHours = slots;
          if (slots.length === 0) {
            this.snackBar.open('Bu tarih için müsait saat yok', 'Kapat', { duration: 3000 });
          }
        },
        error: (error) => {
          console.error('Müsait saatler yüklenirken hata:', error);
          this.snackBar.open('Müsait saatler yüklenemedi', 'Kapat', { duration: 3000 });
        }
      });
  }

  onSubmit() {
    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    const selectedDate: Date = this.bookingForm.value.date;
    const selectedTime: string = this.bookingForm.value.time;

    const appointmentData = {
      serviceProviderId: this.data.providerId,
      serviceId: this.data.service.id,
      date: selectedDate.toISOString(),
      time: selectedTime
    };

    this.isSubmitting = true;

    this.appointmentService.createAppointment(appointmentData)
      .pipe(finalize(() => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (response) => {
          this.snackBar.open('Randevu başarıyla oluşturuldu!', 'Kapat', { duration: 3000 });
          this.dialogRef.close(true);
        },
        error: (error) => {
          console.error('Randevu oluşturulurken hata:', error);
          this.snackBar.open(error.error?.message || 'Randevu oluşturulamadı', 'Kapat', { duration: 5000 });
        }
      });
  }

  onCancel() {
    this.dialogRef.close(false);
  }
}
