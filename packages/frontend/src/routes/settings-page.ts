import { resolve } from 'aurelia';
import { AuthService } from '../services/auth.service';

export class SettingsPage {
  private readonly authService: AuthService = resolve(AuthService);

  activeSection: string = 'profile';
  displayName: string = '';
  biography: string = '';
  website: string = '';
  location: string = '';
  showWalletBalance: boolean = true;
  isSaving: boolean = false;

  sections = [
    { id: 'profile', label: 'Profile', icon: 'person' },
    { id: 'display', label: 'Display', icon: 'palette' },
    { id: 'notifications', label: 'Notifications', icon: 'notifications' },
    { id: 'security', label: 'Security', icon: 'security' },
    { id: 'advanced', label: 'Advanced', icon: 'settings_suggest' },
  ];

  get bioCharCount(): number {
    return this.biography.length;
  }

  switchSection(section: string): void {
    this.activeSection = section;
  }

  async saveChanges(): Promise<void> {
    this.isSaving = true;
    try {
      // Would save via auth service broadcast
      await new Promise(resolve => setTimeout(resolve, 1000));
    } finally {
      this.isSaving = false;
    }
  }

  discardChanges(): void {
    this.displayName = '';
    this.biography = '';
    this.website = '';
    this.location = '';
  }
}

export default SettingsPage;
