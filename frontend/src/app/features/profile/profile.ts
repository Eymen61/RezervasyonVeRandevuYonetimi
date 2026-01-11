import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs'; // Sekmeler için
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { PhoneMaskDirective } from '../../shared/directives/phone-mask.directive';
import { ProfileService } from '../../services/profile.service';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    ReactiveFormsModule,
    PhoneMaskDirective
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.scss'
})
export class ProfileComponent implements OnInit {
  infoForm: FormGroup;
  passwordForm: FormGroup;
  hidePassword = true;
  isLoading = false;
  errorMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private cdr: ChangeDetectorRef
  ) {
    // Profil Bilgileri Formu
    this.infoForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['']
    });

    // Şifre Değiştirme Formu
    this.passwordForm = this.fb.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.isLoading = true;
    this.errorMessage = null;
    
    this.profileService.getProfile()
      .pipe(finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (data) => {
          this.infoForm.patchValue({
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            email: data.email || '',
            phone: data.phoneNumber || ''
          });
        },
        error: (err) => {
          if (err.status === 401) {
             this.errorMessage = 'Oturumunuzun süresi dolmuş veya giriş yapmamışsınız. Lütfen tekrar giriş yapın.';
          } else {
             // Hata mesajını güvenli bir şekilde al
             let detail = '';
             if (typeof err.error === 'string') {
                 detail = err.error;
             } else if (err.error && typeof err.error === 'object' && err.error.message) {
                 detail = err.error.message;
             }
             
             this.errorMessage = `Bir hata oluştu: ${err.status} - ${err.statusText || ''}. ${detail}`;
          }
        }
      });
  }

  updateInfo() {
    if (this.infoForm.valid) {
      const formValue = this.infoForm.value;
      const updateData = {
        firstName: formValue.firstName,
        lastName: formValue.lastName,
        email: formValue.email,
        phoneNumber: formValue.phone
      };

      this.profileService.updateInfo(updateData).subscribe({
        next: () => {
          alert('Profil bilgileriniz başarıyla güncellendi!');
        },
        error: () => {
          alert('Profil güncelleme sırasında hata oluştu.');
        }
      });
    }
  }

  changePassword() {
    if (this.passwordForm.valid) {
      alert('Şifreniz başarıyla değiştirildi!');
    }
  }
}