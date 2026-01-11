import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterModule } from '@angular/router';
import { ProviderService, Provider } from '../../services/provider.service';
import { FormsModule } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-browse-providers',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    RouterModule,
    FormsModule
  ],
  templateUrl: './browse-providers.html',
  styleUrl: './browse-providers.scss'
})
export class BrowseProvidersComponent implements OnInit {
  providers: Provider[] = [];
  filteredProviders: Provider[] = [];
  categories: string[] = [];
  selectedCategory: string = '';
  searchText: string = '';
  isLoading = false;

  constructor(
    private providerService: ProviderService,
    private router: Router,
    private snackBar: MatSnackBar,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadCategories();
    this.loadProviders();
  }

  loadCategories() {
    this.providerService.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.snackBar.open('Kategoriler yüklenemedi', 'Kapat', { duration: 3000 });
      }
    });
  }

  loadProviders(category?: string) {
    this.isLoading = true;
    
    this.providerService.getAllProviders(category)
      .pipe(finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (data) => {
          this.providers = data;
          this.filteredProviders = data;
          this.applyFilters();
        },
        error: (error) => {
          this.snackBar.open('Sağlayıcılar yüklenemedi: ' + (error.error?.message || error.message), 'Kapat', { duration: 5000 });
        }
      });
  }

  onCategoryChange() {
    this.loadProviders(this.selectedCategory || undefined);
  }

  onSearchChange() {
    this.applyFilters();
  }

  applyFilters() {
    let filtered = [...this.providers];

    if (this.searchText) {
      const search = this.searchText.toLowerCase();
      filtered = filtered.filter(p => 
        p.businessName.toLowerCase().includes(search) ||
        (p.firstName + ' ' + p.lastName).toLowerCase().includes(search)
      );
    }

    this.filteredProviders = filtered;
  }

  bookAppointment(providerId: number) {
    // Provider detay sayfasına git
    this.router.navigate(['/provider-details', providerId]);
  }

  goBack() {
    this.router.navigate(['/customer-dashboard']);
  }
}
