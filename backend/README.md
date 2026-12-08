<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Database and authentication

The Prisma schema is introspected from the existing Supabase PostgreSQL database.
The backend uses Supabase Auth for email/password registration and login, and
stores user profiles in the `usuarios` table.

Configure these values in `backend/.env` (do not commit that file):

- `DATABASE_URL` and `DIRECT_URL`: Supabase PostgreSQL connection strings.
- `SUPABASE_URL`: the Supabase project URL.
- `SUPABASE_ANON_KEY`: the project's anon/publishable key. Never use a service-role
  key in the frontend.
- `SUPABASE_SERVICE_ROLE_KEY`: backend-only key used only to remove a newly
  created Auth user if profile persistence fails.
- `FRONTEND_URL`: comma-separated allowed browser origins, for example the local
  Vite origin and the deployed frontend origin. If absent, browser CORS is
  denied.

If Supabase email confirmation is enabled, registration returns
`requiere_confirmacion: true` and no session tokens until the user confirms their
email and signs in. Login and refresh responses include `access_token`,
`refresh_token`, `expires_at`, and the PostgreSQL profile.

The new nullable `usuarios.auth_user_id` field is described in
`prisma/schema.prisma`. Review and apply
`prisma/manual-migrations/20261126_add_auth_user_id.sql` separately using the
database role and RLS procedures appropriate for this project. The application
does not run this SQL automatically. It preserves each existing `usuarios.id`.
Prisma links a confirmed Supabase email to an existing local profile without
changing its role; newly provisioned profiles are always `CLIENTE`.

Apply `prisma/manual-migrations/20261207_enforce_product_image_primary.sql`
separately before deploying image management changes. It normalizes existing
image positions, enforces at most one principal image with a unique partial
index, and validates at commit that every product with images has exactly one.
Products without images remain valid.

### Google OAuth

1. In Supabase Authentication, enable the Google provider and enter the Google
   OAuth Client ID and Client Secret.
2. In Google Cloud Console, configure the OAuth consent screen and web client.
   Add Supabase's displayed callback URL
   (`https://<project-ref>.supabase.co/auth/v1/callback`) as an authorized
   redirect URI.
3. In Supabase URL Configuration, set Site URL to the deployed frontend origin
   and add each frontend callback URL to Redirect URLs, including
   `http://localhost:5173/cuenta` for local development.
4. Configure frontend `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, plus
   backend `FRONTEND_URL`. The frontend starts Google OAuth with Supabase and
   sends the returned access token to `GET /auth/perfil`; the API validates it
   with Supabase before resolving a profile.

The logout endpoint revokes the Supabase session. Access tokens are stateless
and may remain valid until their expiry; guards continue validating them with
Supabase.

Administrative handlers should use both `JwtAuthGuard` and `RolesGuard` with
`@Roles('ADMINISTRADOR')`. This repository currently has no loaded
administrative routes; the product module is not imported and its controller is
empty. No route accepts a role change from a user.

Validate the local schema and regenerate Prisma Client after schema changes:

```bash
npx prisma validate
npx prisma generate
```

The seed is idempotent and does not delete existing database records.

Orders require a Supabase Auth access token and use UUID product IDs. For
example:

```json
{
  "departamento_entrega": "Guatemala",
  "municipio_entrega": "Ciudad de Guatemala",
  "direccion_entrega": "12 calle 3-45, zona 10",
  "telefono_entrega": "50233330000",
  "metodo_pago": "EFECTIVO",
  "items": [
    { "producto_id": "f5f0f3ae-a8e3-4f69-9365-a989a9eb7c52", "cantidad": 2 }
  ]
}
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
