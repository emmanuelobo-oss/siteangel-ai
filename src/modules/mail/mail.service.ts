import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const url = `${this.config.getOrThrow<string>('FRONTEND_URL')}/verify-email?token=${encodeURIComponent(token)}`;
    this.logger.log(`[DEV MAIL] Verify ${email}: ${url}`);
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const url = `${this.config.getOrThrow<string>('FRONTEND_URL')}/reset-password?token=${encodeURIComponent(token)}`;
    this.logger.log(`[DEV MAIL] Reset password for ${email}: ${url}`);
  }
}
