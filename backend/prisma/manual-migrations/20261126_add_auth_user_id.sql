BEGIN;

ALTER TABLE public.usuarios
  ADD COLUMN IF NOT EXISTS auth_user_id UUID;

CREATE UNIQUE INDEX IF NOT EXISTS usuarios_auth_user_id_key
  ON public.usuarios (auth_user_id);

COMMIT;
