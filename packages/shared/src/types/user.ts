export interface IUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  oauthProvider: string;
  oauthId: string;
  isOnline: boolean;
  lastSeen: string;
  createdAt: string;
}

export interface IUserPublic {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  isOnline: boolean;
  lastSeen: string;
}
