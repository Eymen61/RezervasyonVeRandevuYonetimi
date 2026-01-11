import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ProfileDto {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private apiUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  getProfile(): Observable<ProfileDto> {
    return this.http.get<ProfileDto>(`${this.apiUrl}/profile/me`);
  }

  updateInfo(data: Partial<ProfileDto>) {
    return this.http.put(`${this.apiUrl}/profile/update-info`, data);
  }
}
