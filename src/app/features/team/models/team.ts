import { BusinessRole } from '../../business/models/business';

export interface TeamMember {
  id: number;
  userId: number;
  name: string;
  email: string;
  pictureUrl?: string | null;
  role: BusinessRole;
  primaryOwner: boolean;
}

export interface TeamInvitation {
  id: number;
  email: string;
  role: BusinessRole;
}

export interface Team {
  members: TeamMember[];
  invitations: TeamInvitation[];
}
