import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';

import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { AuthService } from '../../../auth/services/auth.service';
import { BusinessRole } from '../../../business/models/business';
import { Team, TeamMember } from '../../models/team';
import { TeamService } from '../../services/team.service';

@Component({
  selector: 'app-team',
  imports: [ReactiveFormsModule, ConfirmDialogComponent],
  templateUrl: './team.component.html',
  styleUrl: './team.component.css',
})
export class TeamComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly teamService = inject(TeamService);
  private readonly currentUserId = inject(AuthService).getCurrentUser()?.id;

  private businessId = 0;

  protected readonly team = signal<Team | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly saving = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly pendingRemoval = signal<TeamMember | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(320)]],
    role: ['EMPLOYEE' as BusinessRole],
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.businessId = Number(params.get('businessId'));
      this.actionError.set(null);
      this.notice.set(null);
      this.loadTeam();
    });
  }

  protected loadTeam(): void {
    const businessId = this.businessId;
    this.loading.set(true);
    this.loadError.set(false);

    this.teamService.getTeam(businessId).subscribe({
      next: (team) => {
        if (businessId !== this.businessId) return;
        this.team.set(team);
        this.loading.set(false);
      },
      error: () => {
        if (businessId !== this.businessId) return;
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  protected isCurrentUser(member: TeamMember): boolean {
    return member.userId === this.currentUserId;
  }

  protected invite(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const email = this.form.controls.email.value.trim().toLowerCase();
    const role = this.form.controls.role.value;

    this.run(this.teamService.invite(this.businessId, email, role), (team) => {
      this.team.set(team);
      this.form.reset();
      this.notice.set(
        team.invitations.some((invitation) => invitation.email === email)
          ? `Invitación guardada. Avisale a ${email} que entre a Localia con ese Gmail.`
          : `${email} ya forma parte del equipo.`,
      );
    });
  }

  protected changeRole(member: TeamMember, select: HTMLSelectElement): void {
    const role = select.value as BusinessRole;

    this.run(
      this.teamService.updateRole(this.businessId, member.id, role),
      (team) => {
        this.team.set(team);
        if (this.isCurrentUser(member) && role === 'EMPLOYEE') {
          this.leaveOwnerArea();
        }
      },
      () => (select.value = member.role),
    );
  }

  protected cancelInvitation(invitationId: number): void {
    this.run(this.teamService.cancelInvitation(this.businessId, invitationId), () =>
      this.team.update(
        (team) =>
          team && {
            ...team,
            invitations: team.invitations.filter((invitation) => invitation.id !== invitationId),
          },
      ),
    );
  }

  protected confirmRemoval(): void {
    const member = this.pendingRemoval();
    if (!member) return;

    this.run(
      this.teamService.removeMember(this.businessId, member.id),
      () => {
        this.pendingRemoval.set(null);
        this.team.update(
          (team) =>
            team && { ...team, members: team.members.filter((other) => other.id !== member.id) },
        );
        if (this.isCurrentUser(member)) {
          this.leaveOwnerArea();
        }
      },
      () => this.pendingRemoval.set(null),
    );
  }

  /** Quien se quita permisos a sí mismo vuelve al inicio; se recarga para actualizar el menú. */
  private leaveOwnerArea(): void {
    this.router.navigate(['/dashboard']).then(() => window.location.reload());
  }

  private run<T>(request: Observable<T>, onSuccess: (value: T) => void, onError?: () => void): void {
    if (this.saving()) return;

    const businessId = this.businessId;
    this.saving.set(true);
    this.actionError.set(null);
    this.notice.set(null);

    request.subscribe({
      next: (value) => {
        this.saving.set(false);
        if (businessId === this.businessId) onSuccess(value);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.actionError.set(error.error?.message ?? 'No pudimos guardar el cambio. Intentá de nuevo.');
        onError?.();
      },
    });
  }
}
