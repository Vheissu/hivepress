export type AuthProvider = 'keychain' | 'hivesigner' | 'hiveauth';

export interface AuthUser {
  name: string;
  username: string;
  profileImage?: string;
  reputation?: number;
  provider: AuthProvider;
}

export class AuthService {
  currentUser: AuthUser | null = null;
  isAuthenticated: boolean = false;
  isLoading: boolean = false;

  constructor() {
    this.restoreSession();
  }

  get hasKeychain(): boolean {
    return typeof window !== 'undefined' && !!(window as any).hive_keychain;
  }

  get isLoggedIn(): boolean {
    return this.isAuthenticated;
  }

  private restoreSession(): void {
    try {
      const stored = localStorage.getItem('hp_auth');
      if (stored) {
        const user = JSON.parse(stored);
        this.currentUser = {
          ...user,
          name: user.name || user.username,
        };
        this.isAuthenticated = true;
      }
    } catch {
      // ignore
    }
  }

  private persistSession(): void {
    if (this.currentUser) {
      localStorage.setItem('hp_auth', JSON.stringify(this.currentUser));
    } else {
      localStorage.removeItem('hp_auth');
    }
  }

  async loginWithKeychain(username: string): Promise<boolean> {
    if (!this.hasKeychain) {
      throw new Error('Hive Keychain extension is not installed');
    }

    this.isLoading = true;
    try {
      const backendChallenge = await this.fetchBackendChallenge();

      return new Promise((resolve, reject) => {
        const keychain = (window as any).hive_keychain;
        const signingMessage = backendChallenge ?? `Login to HivePress: ${Date.now()}`;
        keychain.requestSignBuffer(
          username,
          signingMessage,
          'Posting',
          async (response: any) => {
            this.isLoading = false;
            if (response.success) {
              await this.tryAuthenticateBackend(username, response, signingMessage, Boolean(backendChallenge));
              this.currentUser = {
                name: username,
                username,
                provider: 'keychain',
              };
              this.isAuthenticated = true;
              this.persistSession();
              resolve(true);
            } else {
              reject(new Error(response.message || 'Keychain login failed'));
            }
          }
        );
      });
    } catch (error) {
      this.isLoading = false;
      throw error;
    }
  }

  async loginWithHiveSigner(username: string): Promise<boolean> {
    this.isLoading = true;
    try {
      this.currentUser = {
        name: username,
        username,
        provider: 'hivesigner',
      };
      this.isAuthenticated = true;
      this.persistSession();
      this.isLoading = false;
      return true;
    } catch (error) {
      this.isLoading = false;
      throw error;
    }
  }

  async loginWithHiveAuth(username: string): Promise<boolean> {
    this.isLoading = true;
    try {
      this.currentUser = {
        name: username,
        username,
        provider: 'hiveauth',
      };
      this.isAuthenticated = true;
      this.persistSession();
      this.isLoading = false;
      return true;
    } catch (error) {
      this.isLoading = false;
      throw error;
    }
  }

  logout(): void {
    this.currentUser = null;
    this.isAuthenticated = false;
    localStorage.removeItem('hp_auth');
    localStorage.removeItem('hp_auth_token');
  }

  async broadcastVote(
    author: string,
    permlink: string,
    weight: number
  ): Promise<boolean> {
    if (!this.currentUser) throw new Error('Not authenticated');

    if (this.currentUser.provider === 'keychain' && this.hasKeychain) {
      return new Promise((resolve, reject) => {
        (window as any).hive_keychain.requestVote(
          this.currentUser!.username,
          author,
          permlink,
          weight,
          (response: any) => {
            if (response.success) {
              resolve(true);
            } else {
              reject(new Error(response.message));
            }
          }
        );
      });
    }

    throw new Error('Broadcast not supported for this provider');
  }

  async broadcastComment(
    parentAuthor: string,
    parentPermlink: string,
    permlink: string,
    title: string,
    body: string,
    jsonMetadata: string
  ): Promise<boolean> {
    if (!this.currentUser) throw new Error('Not authenticated');

    if (this.currentUser.provider === 'keychain' && this.hasKeychain) {
      return new Promise((resolve, reject) => {
        (window as any).hive_keychain.requestPost(
          this.currentUser!.username,
          title,
          body,
          parentPermlink,
          parentAuthor,
          jsonMetadata,
          permlink,
          '',
          (response: any) => {
            if (response.success) {
              resolve(true);
            } else {
              reject(new Error(response.message));
            }
          }
        );
      });
    }

    throw new Error('Broadcast not supported for this provider');
  }

  async broadcastTransfer(
    to: string,
    amount: string,
    memo: string
  ): Promise<boolean> {
    if (!this.currentUser) throw new Error('Not authenticated');

    if (this.currentUser.provider === 'keychain' && this.hasKeychain) {
      return new Promise((resolve, reject) => {
        (window as any).hive_keychain.requestTransfer(
          this.currentUser!.username,
          to,
          amount,
          memo,
          'HIVE',
          (response: any) => {
            if (response.success) {
              resolve(true);
            } else {
              reject(new Error(response.message));
            }
          }
        );
      });
    }

    throw new Error('Broadcast not supported for this provider');
  }

  private async fetchBackendChallenge(): Promise<string | null> {
    try {
      const challengeResponse = await fetch('/api/auth/challenge', { method: 'POST' });
      if (!challengeResponse.ok) {
        return null;
      }

      const challengePayload = await challengeResponse.json();
      return typeof challengePayload.challenge === 'string' ? challengePayload.challenge : null;
    } catch {
      return null;
    }
  }

  private async tryAuthenticateBackend(
    username: string,
    keychainResponse: any,
    challenge: string,
    shouldVerify: boolean,
  ): Promise<void> {
    if (!shouldVerify) {
      return;
    }

    try {
      const signature = this.extractSignature(keychainResponse);
      if (!signature) {
        return;
      }

      const verifyResponse = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          challenge,
          signature,
        }),
      });

      if (!verifyResponse.ok) {
        return;
      }

      const verifyPayload = await verifyResponse.json();
      if (typeof verifyPayload.token === 'string' && verifyPayload.token.length > 0) {
        localStorage.setItem('hp_auth_token', verifyPayload.token);
      }
    } catch {
      // Keep login usable even when the backend auth exchange is unavailable.
    }
  }

  private extractSignature(response: any): string | null {
    if (typeof response?.result === 'string' && response.result.length > 0) {
      return response.result;
    }

    if (typeof response?.signature === 'string' && response.signature.length > 0) {
      return response.signature;
    }

    if (typeof response?.signedMessage === 'string' && response.signedMessage.length > 0) {
      return response.signedMessage;
    }

    return null;
  }
}
