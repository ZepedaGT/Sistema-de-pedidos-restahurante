import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type User } from '@supabase/supabase-js';

@Injectable()
export class SupabaseAuthService {
  private readonly client: ReturnType<typeof createClient>;

  constructor(config: ConfigService) {
    const url = config.get<string>('SUPABASE_URL');
    const anonKey = config.get<string>('SUPABASE_ANON_KEY');

    if (!url || !anonKey) {
      throw new Error(
        'SUPABASE_URL y SUPABASE_ANON_KEY deben estar configurados',
      );
    }

    this.client = createClient(url, anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  signUp(email: string, password: string, nombre: string) {
    return this.client.auth.signUp({
      email,
      password,
      options: { data: { nombre_completo: nombre } },
    });
  }

  signIn(email: string, password: string) {
    return this.client.auth.signInWithPassword({ email, password });
  }

  async getUser(accessToken: string): Promise<User | null> {
    const { data, error } = await this.client.auth.getUser(accessToken);

    if (error) {
      if (error.status === 401 || error.status === 403) {
        return null;
      }

      throw new ServiceUnavailableException(
        'No fue posible verificar la sesión con Supabase Auth',
      );
    }

    return data.user;
  }
}
