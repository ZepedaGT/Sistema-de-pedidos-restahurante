import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type User } from '@supabase/supabase-js';

@Injectable()
export class SupabaseAuthService {
  private readonly logger = new Logger(SupabaseAuthService.name);
  private readonly url: string;
  private readonly anonKey: string;
  private readonly serviceRoleKey: string | undefined;

  constructor(config: ConfigService) {
    const url = config.get<string>('SUPABASE_URL');
    const anonKey = config.get<string>('SUPABASE_ANON_KEY');

    if (!url || !anonKey) {
      throw new Error(
        'SUPABASE_URL y SUPABASE_ANON_KEY deben estar configurados',
      );
    }

    this.url = url;
    this.anonKey = anonKey;
    this.serviceRoleKey = config.get<string>('SUPABASE_SERVICE_ROLE_KEY');
  }

  private createAnonClient() {
    return createClient(this.url, this.anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  signUp(email: string, password: string, nombre: string, foto?: string) {
    return this.createAnonClient().auth.signUp({
      email,
      password,
      options: {
        data: {
          nombre_completo: nombre,
          ...(foto ? { avatar_url: foto } : {}),
        },
      },
    });
  }

  signIn(email: string, password: string) {
    return this.createAnonClient().auth.signInWithPassword({ email, password });
  }

  refreshSession(refreshToken: string) {
    return this.createAnonClient().auth.refreshSession({
      refresh_token: refreshToken,
    });
  }

  async signOut(accessToken: string, refreshToken: string) {
    const client = this.createAnonClient();
    const { error: sessionError } = await client.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (sessionError) return { error: sessionError };

    return client.auth.signOut();
  }

  async deleteUser(userId: string): Promise<void> {
    if (!this.serviceRoleKey) {
      throw new ServiceUnavailableException(
        'SUPABASE_SERVICE_ROLE_KEY no está configurada para el rollback',
      );
    }

    const adminClient = createClient(this.url, this.serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    const { error } = await adminClient.auth.admin.deleteUser(userId);
    if (error) throw error;
  }

  async getUser(accessToken: string): Promise<User | null> {
    const { data, error } =
      await this.createAnonClient().auth.getUser(accessToken);

    if (error) {
      if (error.status === 401 || error.status === 403) {
        return null;
      }

      this.logger.error(
        `No fue posible verificar el token con Supabase (${error.status ?? 'sin estado'}): ${error.message}`,
      );
      throw new ServiceUnavailableException(
        'No fue posible verificar la sesión con Supabase Auth',
      );
    }

    return data.user;
  }
}
