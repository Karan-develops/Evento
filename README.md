# Evento — Event Management & Registration Platform

A full-stack event management platform where organizations can create and publish events, build custom event pages and registration forms, manage ticket categories, and handle participant registrations from an organization dashboard.

> Built as a hiring assignment for Addon Shareware Private Limited.

## Features

### Organization accounts

- Organization sign-up and sign-in.
- Authenticated organization dashboard.
- Organization-scoped event and registration management.

### Event management

- Create and manage events.
- Configure event details such as description, category, schedule, venue and event format.
- Publish and unpublish events.
- Close registrations and cancel events.

### Landing page builder

- Build an event landing page using configurable sections.
- Edit and save landing-page content.
- Preview the public event page before sharing it.

### Registration form builder

- Configure the fields participants must complete.
- Set fields as required or optional.
- Support different field types and field options.

### Tickets and capacity

- Create and manage ticket categories.
- Configure category quantities and registration availability.
- Control registration status.

### Public registration

- Public event pages accessible without an organization login.
- Participant registration against an event.
- Registration confirmation page.

### Participant management

- View event participants.
- Update registration status.
- Export registrations to CSV.

## Tech stack

<p align="left">
  <img src="https://skillicons.dev/icons?i=typescript,react,nextjs,prisma,tailwind,postgres,vercel,git,github,npm,vscode" />
</p>

| Area           | Technology                                  |
| -------------- | ------------------------------------------- |
| Framework      | Next.js (App Router)                        |
| Language       | TypeScript                                  |
| Styling / UI   | Tailwind CSS and shadcn-style UI components |
| Authentication | Better Auth                                 |
| Database       | PostgreSQL                                  |
| ORM            | Prisma                                      |
| Validation     | Zod                                         |
| Notifications  | Sonner                                      |
| Images         | Cloudinary                                  |

The application uses PostgreSQL for persistent relational data and Prisma to define and access the database schema. Better Auth handles authentication.

## Getting started

### Prerequisites

- Node.js (use the version supported by the project; developed with Node.js 26).
- npm.
- A PostgreSQL database.
- OAuth credentials for the providers enabled in the application, if using Google or GitHub sign-in locally.

### 1. Clone the repository

```bash
git clone <REPOSITORY_URL>
cd evento
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root. Use `.env.example` as the reference and provide values for your local PostgreSQL database and authentication configuration.

### 4. Generate the Prisma Client

```bash
npx prisma generate
```

### 5. Apply database migrations

For a local development database, run:

```bash
npx prisma migrate dev
```

If the project already has migrations and you are setting up a deployment database, use:

```bash
npx prisma migrate deploy
```

### 6. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project structure

```text
├── app/
│   ├── (auth)/
│   │   ├── sign-in/
│   │   │   └── page.tsx
│   │   ├── sign-up/
│   │   │   └── page.tsx
│   │   └── layout.tsx
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   │   ├── create/
│   │   │   │   └── page.tsx
│   │   │   └── page.tsx
│   │   └── events/
│   │       └── [eventId]/
│   │           ├── builder/
│   │           │   └── page.tsx
│   │           ├── form-builder/
│   │           │   └── page.tsx
│   │           ├── manage/
│   │           │   └── page.tsx
│   │           ├── participants/
│   │           │   └── page.tsx
│   │           └── tickets/
│   │               └── page.tsx
│   ├── api/
│   │   ├── auth/
│   │   │   └── [...all]/
│   │   │       └── route.ts
│   │   ├── events/
│   │   │   ├── [eventId]/
│   │   │   │   ├── cancel/
│   │   │   │   │   └── route.ts
│   │   │   │   ├── landing-page/
│   │   │   │   │   └── route.ts
│   │   │   │   ├── publish/
│   │   │   │   │   └── route.ts
│   │   │   │   ├── registration-fields/
│   │   │   │   │   └── route.ts
│   │   │   │   ├── registration-status/
│   │   │   │   │   └── route.ts
│   │   │   │   ├── registrations/
│   │   │   │   │   ├── export/
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   └── route.ts
│   │   │   │   ├── ticket-categories/
│   │   │   │   │   ├── [categoryId]/
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   └── route.ts
│   │   ├── organizations/
│   │   │   └── route.ts
│   │   ├── public/
│   │   │   └── events/
│   │   │       └── [slug]/
│   │   │           └── registrations/
│   │   │               └── route.ts
│   │   └── uploads/
│   │       └── route.ts
│   ├── event/
│   │   └── [slug]/
│   │       ├── confirmation/
│   │       │   └── [code]/
│   │       │       └── page.tsx
│   │       ├── register/
│   │       │   ├── page.tsx
│   │       │   └── RegistrationForm.tsx
│   │       └── page.tsx
│   ├── events/
│   │   └── page.tsx
│   ├── favicon.ico
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/
│   │   └── SignOutBtn.tsx
│   └── ui/
│       ├── button.tsx
│       └── sonner.tsx
├── lib/
│   ├── auth-client.ts
│   ├── auth.ts
│   ├── get-session.ts
│   ├── prisma.ts
│   └── utils.ts
├── prisma/
│   ├── migrations/
│   │   ├── 20261209064416_init/
│   │   │   └── migration.sql
│   │   ├── 20261210131623_add_registration_closed/
│   │   │   └── migration.sql
│   │   └── migration_lock.toml
│   └── schema.prisma
├── public/
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── .env.example
├── .gitignore
├── AGENTS.md
├── components.json
├── Er.png
├── eslint.config.mjs
├── next.config.ts
├── package-lock.json
├── package.json
├── prisma.config.ts
├── README.md
└── tsconfig.json


```

## Main application routes

| Route                               | Purpose                    |
| ----------------------------------- | -------------------------- |
| `/`                                 | Home Page                  |
| `/sign-in`                          | Organization sign-in       |
| `/sign-up`                          | Organization registration  |
| `/dashboard`                        | Organization dashboard     |
| `/dashboard/create`                 | Create an event            |
| `/events          `                 | Public Published events    |
| `/events/[eventId]/builder`         | Landing page builder       |
| `/events/[eventId]/form-builder`    | Registration form builder  |
| `/events/[eventId]/tickets`         | Ticket category management |
| `/events/[eventId]/manage`          | Event management           |
| `/events/[eventId]/participants`    | Participant management     |
| `/event/[slug]`                     | Public event landing page  |
| `/event/[slug]/register`            | Public registration form   |
| `/event/[slug]/confirmation/[code]` | Registration confirmation  |

## Backend Routes

All backend routes are just files in app/api folder :) (Next Js makes it easy right :) )

## Data model

The database schema is maintained in [`prisma/schema.prisma`](prisma/schema.prisma). It defines the relational data used by authentication, organizations, events, landing pages, registration fields, ticket categories and participant registrations.

For the submitted version, include an ER diagram here if one has been prepared:

![banner](https://raw.githubusercontent.com/Karan-develops/Evento/refs/heads/main/Er.png)

## Security and data handling

- Protected dashboard operations must authenticate the requesting organization.
- Event and registration access must be scoped to the owning organization on the server.
- API input is validated before database operations.
- Keep secrets and OAuth credentials in environment variables.
- Never expose private environment variables in client-side code or commit them to version control.

## Test account

You can create your own crendentials to test out every single thing.
(Since assignment was with email and other things and not google sign in so... :) )

## Deployment

Deployment environment variables must be configured in the hosting provider. Apply the committed Prisma migrations to the production database before using the deployed application.

## License

> This project was created for the Addon Shareware Private Limited hiring assignment.