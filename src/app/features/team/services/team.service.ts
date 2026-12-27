import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { BusinessRole } from '../../business/models/business';
import { Team } from '../models/team';

@Injectable({
  providedIn: 'root',
})
export class TeamService {
  private readonly http = inject(HttpClient);

  getTeam(businessId: number): Observable<Team> {
    return this.http.get<Team>(this.url(businessId));
  }

  invite(businessId: number, email: string, role: BusinessRole): Observable<Team> {
    return this.http.post<Team>(`${this.url(businessId)}/invitations`, { email, role });
  }

  cancelInvitation(businessId: number, invitationId: number): Observable<void> {
    return this.http.delete<void>(`${this.url(businessId)}/invitations/${invitationId}`);
  }

  updateRole(businessId: number, memberId: number, role: BusinessRole): Observable<Team> {
    return this.http.patch<Team>(`${this.url(businessId)}/members/${memberId}`, { role });
  }

  removeMember(businessId: number, memberId: number): Observable<void> {
    return this.http.delete<void>(`${this.url(businessId)}/members/${memberId}`);
  }

  private url(businessId: number): string {
    return `${environment.apiUrl}/businesses/${businessId}/team`;
  }
}
