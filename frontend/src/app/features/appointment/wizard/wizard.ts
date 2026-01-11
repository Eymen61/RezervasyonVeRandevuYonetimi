import { Component, OnInit, AfterViewInit, ChangeDetectorRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatStepperModule, MatStepper } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatRadioModule } from '@angular/material/radio';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router, ActivatedRoute } from '@angular/router';
import { ProviderService, Provider, ServiceItem } from '../../../services/provider.service';
import { AppointmentService } from '../../../services/appointment.service';

@Component({
  selector: 'app-appointment-wizard',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatStepperModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatRadioModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './wizard.html',
  styleUrl: './wizard.scss'
})
export class AppointmentWizardComponent implements OnInit, AfterViewInit {
  @ViewChild('stepper') stepper!: MatStepper;

  // Form Grupları
  categoryFormGroup: FormGroup;
  providerFormGroup: FormGroup;
  serviceFormGroup: FormGroup;
  dateFormGroup: FormGroup;

  // API'den Gelen Veriler
  categories: string[] = [];
  providers: Provider[] = [];
  services: ServiceItem[] = [];
  availableHours: string[] = []; // Dinamik olarak API'den gelecek

  // Yükleniyordurumları
  isLoadingCategories = false;
  isLoadingProviders = false;
  isLoadingServices = false;
  isLoadingSlots = false;
  isSubmitting = false;

  // Seçilen değerler
  selectedCategory: string | null = null;
  selectedProvider: Provider | null = null;
  selectedService: ServiceItem | null = null;
  
  // Auto-select için bekleyen parametreler
  pendingProviderId: number | null = null;
  pendingServiceId: number | null = null;

  // Minimum tarih (bugün)
  minDate = new Date();

  constructor(
    private _formBuilder: FormBuilder,
    private providerService: ProviderService,
    private appointmentService: AppointmentService,
    private snackBar: MatSnackBar,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {
    this.categoryFormGroup = this._formBuilder.group({
      category: ['', Validators.required],
    });

    this.providerFormGroup = this._formBuilder.group({
      provider: ['', Validators.required],
    });

    this.serviceFormGroup = this._formBuilder.group({
      service: ['', Validators.required],
    });

    this.dateFormGroup = this._formBuilder.group({
      date: ['', Validators.required],
      time: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.loadCategories();

    // Query parametrelerini kontrol et
    this.route.queryParams.subscribe(params => {
      const providerId = params['providerId'];
      const serviceId = params['serviceId'];

      if (providerId && serviceId) {
        // Parametreleri kaydet, AfterViewInit'te kullanılacak
        this.pendingProviderId = +providerId;
        this.pendingServiceId = +serviceId;
      }
    });

    // Tarih değişikliğini dinle
    this.dateFormGroup.get('date')?.valueChanges.subscribe((date: Date) => {
      if (date && this.providerFormGroup.value.provider && this.serviceFormGroup.value.service) {
        this.loadAvailableSlots(date);
      }
    });
  }

  ngAfterViewInit() {
    // Stepper hazır olduktan sonra bekleyen parametreleri işle
    if (this.pendingProviderId && this.pendingServiceId) {
      this.autoSelectProviderAndService(this.pendingProviderId, this.pendingServiceId);
    }
  }

  autoSelectProviderAndService(providerId: number, serviceId: number) {
    // Provider detaylarını yükle
    this.providerService.getProviderById(providerId).subscribe({
      next: (providerDetail) => {
        // Provider'ı seç
        const provider: Provider = {
          id: providerDetail.id,
          businessName: providerDetail.businessName,
          firstName: providerDetail.firstName,
          lastName: providerDetail.lastName,
          email: providerDetail.email,
          phoneNumber: providerDetail.phoneNumber,
          address: providerDetail.address,
          description: providerDetail.description,
          averageRating: providerDetail.averageRating,
          serviceCount: providerDetail.services.length
        };

        this.selectedProvider = provider;
        this.providers = [provider];
        
        // Hizmetleri yükle
        this.services = providerDetail.services;
        const selectedService = this.services.find(s => s.id === serviceId);
        
        if (selectedService) {
          this.selectedService = selectedService;
          
          // Kategoriyi de otomatik seç
          if (selectedService.category) {
            this.selectedCategory = selectedService.category;
            this.categoryFormGroup.patchValue({ category: selectedService.category });
          }
          
          // Provider formunu doldur
          this.providerFormGroup.patchValue({ provider: providerId });
          
          // Service formunu doldur
          this.serviceFormGroup.patchValue({ service: serviceId });
          
          // Tüm formları valid yap
          this.categoryFormGroup.markAllAsTouched();
          this.categoryFormGroup.updateValueAndValidity();
          this.providerFormGroup.markAllAsTouched();
          this.providerFormGroup.updateValueAndValidity();
          this.serviceFormGroup.markAllAsTouched();
          this.serviceFormGroup.updateValueAndValidity();
          
          // Stepper'ı 3. adıma (Tarih-Saat) geç
          setTimeout(() => {
            if (this.stepper) {
              this.stepper.selectedIndex = 3;
              this.cdr.detectChanges();
            }
          }, 1000);
        }

        this.cdr.detectChanges();
      },
      error: () => {
        this.snackBar.open('Sağlayıcı bilgileri yüklenemedi', 'Kapat', { duration: 3000 });
      }
    });
  }

  loadCategories() {
    this.isLoadingCategories = true;
    this.providerService.getCategories().subscribe({
      next: (data: string[]) => {
        this.categories = data;
        this.isLoadingCategories = false;
        this.cdr.detectChanges();

        if (data.length === 0) {
          this.snackBar.open('Henüz kategori bulunmuyor.', 'Tamam', { duration: 3000 });
        }
      },
      error: () => {
        this.isLoadingCategories = false;
        this.snackBar.open('Kategoriler yüklenirken bir hata oluştu.', 'Tamam', { duration: 3000 });
      }
    });
  }

  onCategoryChange(category: string) {
    this.selectedCategory = category;
    this.loadProviders(category);
  }

  loadProviders(category?: string) {
    this.isLoadingProviders = true;
    this.providers = [];
    this.providerFormGroup.reset();

    this.providerService.getAllProviders(category).subscribe({
      next: (data: Provider[]) => {
        this.providers = data;
        this.isLoadingProviders = false;
        this.cdr.detectChanges();

        if (data.length === 0) {
          this.snackBar.open('Henüz kayıtlı hizmet sağlayıcı bulunmuyor.', 'Tamam', { duration: 5000 });
        }
      },
      error: () => {
        this.isLoadingProviders = false;
        this.snackBar.open('Sağlayıcılar yüklenirken bir hata oluştu.', 'Tamam', { duration: 3000 });
      }
    });
  }

  onProviderChange(providerId: number) {
    this.selectedProvider = this.providers.find(p => p.id === providerId) || null;
    this.loadProviderServices(providerId);
  }

  loadProviderServices(providerId: number) {
    this.isLoadingServices = true;
    this.services = [];
    this.serviceFormGroup.reset();

    this.providerService.getProviderServices(providerId).subscribe({
      next: (data: ServiceItem[]) => {
        // Seçilen kategoriye göre hizmetleri filtrele
        if (this.selectedCategory) {
          this.services = data.filter(s => s.category === this.selectedCategory);
        } else {
          this.services = data;
        }
        this.isLoadingServices = false;
        this.cdr.detectChanges();

        if (data.length === 0) {
          this.snackBar.open('Bu sağlayıcının henüz hizmeti bulunmuyor.', 'Tamam', { duration: 3000 });
        }
      },
      error: () => {
        this.isLoadingServices = false;
      }
    });
  }

  onServiceChange(serviceId: number) {
    this.selectedService = this.services.find(s => s.id === serviceId) || null;
    // Hizmet değiştiğinde seçili tarih varsa saatleri yenile
    if (this.dateFormGroup.value.date) {
      this.loadAvailableSlots(this.dateFormGroup.value.date);
    }
  }

  loadAvailableSlots(date: Date) {
    const providerId = this.providerFormGroup.value.provider;
    const serviceId = this.serviceFormGroup.value.service;

    if (!providerId || !serviceId) {
      return;
    }

    this.isLoadingSlots = true;
    this.availableHours = [];
    this.dateFormGroup.patchValue({ time: '' }); // Önceki saat seçimini temizle

    this.providerService.getAvailableSlots(providerId, serviceId, date).subscribe({
      next: (slots: string[]) => {
        this.availableHours = slots;
        this.isLoadingSlots = false;
        this.cdr.detectChanges();

        if (slots.length === 0) {
          this.snackBar.open('Bu tarihte müsait saat bulunmuyor.', 'Tamam', { duration: 3000 });
        }
      },
      error: (error: any) => {
        this.isLoadingSlots = false;
        // API hatası durumunda varsayılan saatleri göster
        this.availableHours = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
        console.error('Müsait saatler yüklenirken hata:', error);
      }
    });
  }

  selectTime(time: string) {
    this.dateFormGroup.patchValue({ time: time });
  }

  finishAppointment() {
    if (this.providerFormGroup.valid && this.serviceFormGroup.valid && this.dateFormGroup.valid) {
      this.isSubmitting = true;

      const selectedDate = this.dateFormGroup.value.date as Date;
      const selectedTime = this.dateFormGroup.value.time as string;

      const appointmentData = {
        serviceProviderId: this.providerFormGroup.value.provider,
        serviceId: this.serviceFormGroup.value.service,
        date: selectedDate.toISOString(),
        time: selectedTime
      };

      this.appointmentService.createAppointment(appointmentData).subscribe({
        next: (response: any) => {
          this.isSubmitting = false;
          this.snackBar.open('Randevunuz başarıyla oluşturuldu!', 'Tamam', { duration: 5000 });
          this.router.navigate(['/customer-dashboard']);
        },
        error: (error: any) => {
          this.isSubmitting = false;
          const message = error.error || 'Randevu oluşturulamadı. Lütfen tekrar deneyin.';
          this.snackBar.open(message, 'Tamam', { duration: 5000 });
        }
      });
    } else {
      this.snackBar.open('Lütfen tüm alanları doldurunuz.', 'Tamam', { duration: 3000 });
    }
  }
}