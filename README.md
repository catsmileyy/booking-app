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

Create a local `.env` from `.env.example`. Set `DATABASE_URL` to a reachable PostgreSQL database and replace the `JWT_SECRET` placeholder with a unique, long random value before running the application. The database must exist before starting the application. The initial migration enables PostgreSQL's `btree_gist` extension for the booking overlap constraint, so the database user must have permission to create extensions. Run `npm run migration:run` to apply pending migrations. The initial migration creates integer IDs; later migrations remove the recurring room schedule table and the unused room active flag. Room availability is calculated from existing bookings, and selected dates are interpreted in Asia/Bangkok time. The migration history was squashed before the initial schema was applied, so recreate any development database that still has the old pre-squash schema before applying the initial migration. Databases that have already applied the initial migration should run pending migrations normally. `npm run migration:revert` reverses the most recently applied migration; use it only against a disposable database.

### Local PostgreSQL with Docker

The Docker container name and PostgreSQL database name are independent. This example names both `room-booking`; `POSTGRES_DB` creates the database inside the container. Host port `5434` avoids conflicting with another PostgreSQL service using `5432` or `5433`.

In PowerShell, start a PostgreSQL container with a persistent named volume:

```powershell
docker run --name room-booking `
  -e POSTGRES_USER=postgres `
  -e POSTGRES_PASSWORD=replace-with-your-postgres-password `
  -e POSTGRES_DB=room-booking `
  -p 5434:5432 `
  -v room-booking-data:/var/lib/postgresql/data `
  -d postgres:17
```

Set `POSTGRES_PASSWORD` to the same password used in `.env`'s `DATABASE_URL`. If the password contains URL-reserved characters, URL-encode it in that URL. The example `.env` URL is `postgresql://postgres:replace-with-your-postgres-password@localhost:5434/room-booking`. After the container is ready, run `npm run migration:run`.

### Full-stack Docker Compose

Create `.env` from `.env.example` if you do not already have one; otherwise add the Docker variables from the example without overwriting existing local settings. Set a unique `JWT_SECRET` and `POSTGRES_PASSWORD`. `DOCKER_DATABASE_URL` must use the same credentials, the Compose service hostname `db`, and port `5432`; URL-encode reserved characters in the URL password. The Compose database is exposed to your host on port `5435` by default, configurable with `POSTGRES_PORT`.

Start the development stack from the repository root:

```powershell
docker compose up --build
```

Open the frontend at `http://localhost:5173`. By default, the backend is also available at `http://localhost:3000/api/v1/docs`. If either host port is already in use, set `FRONTEND_PORT` and/or `API_PORT` in `.env` (for example, `FRONTEND_PORT=5174` and `API_PORT=3001`) and use those port numbers in the URLs. These settings only change host ports; the frontend's API proxy continues to reach the backend through Docker's internal network. The backend waits for PostgreSQL, applies pending migrations, and then starts. Seeding is intentionally separate from startup. Set a strong `DEMO_PASSWORD` in `.env`, then run:

```powershell
docker compose exec backend npm run seed:docker
```

The seed command can be rerun: it ensures the demo users and rooms exist and sets the demo users' passwords to the current `DEMO_PASSWORD`; it does not clear bookings or other application data. Stop the development stack with `docker compose down`; the PostgreSQL named volume is preserved.

To run the production Dockerfile targets locally instead, use `docker compose -f docker-compose.prod.yml up --build -d`. This serves the frontend at `http://localhost:8080`, proxies API requests to the backend, and uses a separate persistent database volume. It also applies migrations on backend startup, but does not seed demo data. Configure real secrets through a secure deployment secret manager rather than committing them to `.env`.

`ADMIN_USERNAME` and `ADMIN_PASSWORD` are optional. Uncomment and set both only when you want the application to create an admin user at startup; choose a unique strong password. `DEMO_PASSWORD` is required only when running either seed command; set it locally in `.env` to a unique password with at least 8 characters, including uppercase and lowercase letters, a number, and a special character. The `.gitignore` excludes `.env` and other `.env.*` files while keeping `.env.example` tracked. Never commit real secrets or database credentials.

After applying pending migrations, run `npm run seed` to create demo users, rooms, and amenities. Seeded login details are:

| Username        | Role       | Password                        |
| --------------- | ---------- | ------------------------------- |
| `demo.customer` | `CUSTOMER` | The local `DEMO_PASSWORD` value |
| `demo.staff`    | `STAFF`    | The local `DEMO_PASSWORD` value |
| `demo.admin`    | `ADMIN`    | The local `DEMO_PASSWORD` value |

The seed does not contain a password; set `DEMO_PASSWORD` in your ignored `.env` file and use that same value for each demo account. Rerunning the seed resets these demo users' password hashes to the current `DEMO_PASSWORD`; it does not reset rooms, bookings, or other application data. In an empty database, the seeded rooms receive IDs 1, 2, and 3, and rooms created afterward continue the sequence. Rooms operate daily from 08:00 to 22:00 Asia/Bangkok time. This command is intended for development/demo databases, not production.

The application handles `SIGINT` and `SIGTERM` shutdown signals; Nest's TypeORM integration closes the database connection pool during shutdown.

```bash
$ npm install
```

## Frontend

The React + TypeScript application is in `frontend/`. Start the NestJS API on port `3000`, then run these commands in PowerShell:

```powershell
Set-Location frontend
npm install
Copy-Item .env.example .env
npm run dev
```

The Vite development server proxies `/api/v1` to `http://localhost:3000`. Set `ROOM_BOOKING_API_PROXY_TARGET` in `frontend/.env` to change the proxy target, or set `VITE_API_BASE_URL` to the API's full base URL when connecting directly. Frontend tests use Vitest (separate from the backend Jest runner): run `npm run test` or `npm run test:watch` from `frontend/`. The tests cover API token/401 handling, customer/staff/admin route access, reservation availability as duration changes, and customer/staff form validation and submission. Verify frontend changes with `npm run build` and `npm run lint` from `frontend/`.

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

# backend integration/e2e tests; requires a dedicated PostgreSQL test database
$env:TEST_DATABASE_URL = "postgresql://postgres:your-password@localhost:5434/room-booking-test"
$env:TEST_DEMO_PASSWORD = "UseYourOwnStrongTestPassword1!"
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

The e2e command builds the app, applies pending migrations to `TEST_DATABASE_URL`, seeds the demo accounts/rooms there, and runs the HTTP tests. It refuses database names without a distinct `test` segment and never uses `DATABASE_URL` for preparation. Against the Docker database above, create the separate test database once with `docker exec room-booking createdb -U postgres room-booking-test`. The migration needs permission to create PostgreSQL's `btree_gist` extension. E2e tests create uniquely named accounts/rooms and remove their rows afterward; seeded demo data remains in the dedicated test database. The suite covers registration/login, JWT and role restrictions, booking creation and ownership, capacity and operating-hour validation, status decisions, overlap/adjacency/different-date cases, availability clipping, and concurrent conflicting requests.

The HTTP e2e suite verifies the availability API. Frontend Vitest component tests separately simulate selecting a date and changing duration, checking that occupied and out-of-hours starts are omitted. These tests run in jsdom rather than a full browser.

## Room and booking API

Interactive OpenAPI documentation is available at `http://localhost:3000/api/v1/docs`, with the JSON document at `http://localhost:3000/api/v1/docs-json`. Use **Authorize** in Swagger UI to provide the JWT access token returned by `POST /api/v1/auth/login`; enter the token value without adding the `Bearer ` prefix. Protected operations identify their role requirements in their descriptions.

All routes use the `/api/v1` prefix. Send and receive JSON for request and response bodies. DTO validation applies to write bodies and query parameters; invalid values and unexpected body properties are rejected. Protected endpoints require the JWT Bearer token from login, with the role restrictions shown in Swagger.

Errors use a consistent JSON response containing the HTTP `status`, a `message` (a string or an array for validation errors), an ISO `timestamp`, and the request `path`. An `errorCode` is included for common client errors and may be more specific when provided by the endpoint. Unexpected server errors return a generic message; details are logged server-side.

Known PostgreSQL constraints are translated into client-safe errors: duplicate usernames/emails and overlapping bookings return `409 Conflict`; deleting rooms or users still referenced by bookings returns `409 Conflict`; stale booking room/customer references return `404 Not Found`; and known database check-constraint violations return `400 Bad Request`. Unrecognized TypeORM/database errors are not translated and remain logged as generic `500 Internal Server Error` responses.

```json
{
  "status": 409,
  "message": "This room is no longer available for the selected time.",
  "errorCode": "CONFLICT",
  "timestamp": "2030-06-15T02:00:00.000Z",
  "path": "/api/v1/bookings"
}
```

- `GET /rooms` and `GET /rooms/:id` are public. `GET /rooms` returns all rooms as a list in ascending ID order, with no filters, pagination, or client-selected sorting. `GET /rooms/filter` applies optional `search`, `minCapacity`, `maxCapacity`, `minHourlyRate`, `maxHourlyRate`, and `amenity` filters, plus `page`, `pageSize`, `sortBy` (`name`, `capacity`, `hourlyRate`, `createdAt`), and `sortOrder` (`ASC` or `DESC`). Filter conditions are combined with AND; `search` matches either the room name or description. The filter endpoint returns `data`, `page`, `pageSize`, `total`, and `totalPages`.
- `GET /rooms/:id/availability?date=YYYY-MM-DD` is public and returns booked intervals that overlap that calendar date in Asia/Bangkok time.
- Staff and admins can create rooms with `POST /rooms`, replace them with `PUT /rooms/:id`, update fields with `PATCH /rooms/:id`, and delete them with `DELETE /rooms/:id`. Rooms with booking history cannot be deleted.
- User, service, review, room, and booking IDs are sequential integers. Supply `roomId` as a number when creating a booking.
- `POST /users/register` creates a customer account from a name, username, email, and password; `POST /auth/login` returns an authentication token using the username.
- Admins can list all account roles with `GET /users/accounts` (ordered by ID ascending), or filter by role with `GET /users/accounts?role=CUSTOMER`, `?role=STAFF`, or `?role=ADMIN`. Create customer, staff, or admin accounts with `POST /users/accounts` (including a `role`), and update account details, passwords, or roles with `PATCH /users/accounts/:id`. The last admin cannot be demoted or deleted, and admins cannot delete their own account. `DELETE /users/accounts/:id` removes an account; a customer referenced by booking history cannot be deleted.
- Public registration remains restricted to customer accounts. Any authenticated customer, staff member, or admin can view their own profile with `GET /users/me`. Customers can update or delete their own account with `PATCH/DELETE /users/customers/me`; staff can do the same with `PATCH/DELETE /users/staff/me`. These self-service routes do not accept role changes or account IDs, so users cannot access or modify other accounts.
- Booking endpoints require authentication. `GET /bookings` returns a customer's own bookings or all bookings for staff/admin; `GET /bookings/:id` applies the same ownership rule. Create one with `POST /bookings` and a JSON body containing `roomId`, `startAt`, `durationHours` (1–8), and `guestCount`. The API uses `durationHours` to calculate `endAt`; a PostgreSQL trigger calculates the subtotal from the room rate and timestamp interval, then sets the cancellation fee to 10% of the subtotal. The database stores the start and end timestamps, not a duplicate duration column. Direct SQL inserts can omit `subtotal` and `cancellation_fee`; the trigger calculates them. `startAt` must be an ISO 8601 timestamp with a timezone, for example `2030-06-15T09:00:00+07:00`. The API accepts bookings only when the full interval falls between 08:00 and 22:00 Asia/Bangkok time on one calendar day, and applies the same rule to schedule updates. Booking responses use a limited customer/room projection and omit password, email, and other account internals.
- Staff and admins can get booking counts grouped by status with `GET /bookings/reports/status-counts`. The response always includes every status in stable order, with a count of zero when no bookings currently have that status.
- Staff and admins can get monthly booking counts with `GET /bookings/reports/monthly-counts?startDate=2030-01-01&endDate=2030-12-31`. Both `YYYY-MM-DD` dates are inclusive, and `endDate` must not precede `startDate`. Bookings of all statuses are grouped by their `startAt` month in Asia/Bangkok time; the response uses `{month, count}` fields and includes every month in the range, using a count of zero when there are no bookings.
- New bookings receive a cancellation fee of 10% of the subtotal, rounded to the nearest cent. Staff and admins can waive or adjust it with `PATCH /bookings/:id/cancellation-fee` and `{"cancellationFee":0}`; customers cannot change it.
- Cancel a pending or confirmed booking with `PATCH /bookings/:id/cancel`; customers can cancel their own bookings, while staff/admins can cancel any. This marks the booking `CANCELLED` rather than deleting it.
- Staff and admins can edit a booking’s room, start time, duration, guest count, subtotal, and cancellation fee with `PATCH /bookings/:id`. The server validates room capacity, operating hours, future schedule changes, and overlapping reservations; manual amount values can be entered in the edit form. Booking status is not editable through this form.
- Staff and admins can decide a pending booking with `PATCH /bookings/:id/status` and `{"status":"CONFIRMED"}` or `{"status":"REJECTED"}`. Other status transitions are rejected; cancellation remains on the dedicated endpoint.
- Staff decisions must happen before the booking start time. Pending bookings that reach their start time without confirmation are automatically marked `CANCELLED` with a zero cancellation fee; a scheduled job checks for these bookings every minute. Confirmed bookings are automatically marked `COMPLETED` after their end time passes. Completed bookings no longer block room availability.
- Booking creation and rescheduling check the requested half-open interval inside a database transaction. The PostgreSQL exclusion constraint remains the concurrency safeguard if simultaneous requests both pass the check.
- The database rejects overlapping pending or confirmed bookings for the same room and returns a conflict response. Adjacent bookings and bookings on different dates are allowed.

Run `npm run seed` to populate rooms and demo accounts for local use. Use only a local development database and never put the `DEMO_PASSWORD` value in the README, source code, or version control.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

This project is already instrumented. To connect it, run this and approve the code it prints at [observe.nestjs.com/link](https://observe.nestjs.com/link) - signing up for free if you have no account:

```bash
$ npx @nestjs/observe link
```

It writes the app key and secret into `.env` and makes every `nest start` script (`start`, `start:dev`, `start:debug`) load it. In production, set `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment instead.

Or do it by hand: create an application and an API key at [observe.nestjs.com](https://observe.nestjs.com), and set the pair as `OBSERVE_APP_KEY` and `OBSERVE_APP_SECRET` in the environment the app runs in.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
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
