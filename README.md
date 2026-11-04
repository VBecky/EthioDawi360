# EthioDawi360
### Discover Ethiopia. Plan Your Journey. Experience More.

## 1. GitHub Repository

**Repository:** https://github.com/VBecky/EthioDawi360

## 2. Video Presentation

**Project Demonstration Video:** [EthioDawi360 Project Video](https://drive.google.com/file/d/1iC5DFWLIFSjem5K0vDWb2-dn8zmCeyCD/view?usp=sharing)

The five-minute video presentation demonstrates the main features of EthioDawi360, with particular focus on destination exploration, destination detail pages, and the interactive map. The presentation includes voice-over explanations of the platform and its functionality.

## 3. Project Information

### Project Description

**EthioDawi360** is a web-based tourism platform designed to promote tourism in Ethiopia and make travel planning easier for visitors.

The platform brings together tourist destination discovery, detailed destination information, interactive map exploration, travel services, accommodation information, and trip planning in one place.

It provides different experiences for tourists, service providers, and administrators through role-based access and dedicated dashboards.

### Project Objectives

- Make it easier for people to discover tourist destinations across Ethiopia.
- Provide useful information about destinations and their attractions.
- Help travelers explore destination locations using an interactive map.
- Connect tourists with travel-related services and providers.
- Provide tools for organizing and managing travel plans.
- Support tourism service providers in presenting and managing their services.
- Provide administrators with tools to oversee platform activities.

### Main Features

#### 1. Homepage and Destination Discovery
- Tourism-focused homepage introducing the platform.
- Destination search and discovery.
- Search suggestions and destination navigation.
- Access to the main sections of the website.

#### 2. Destination Exploration
- Browse available tourist destinations.
- Search destinations by name.
- Filter destinations by category and region.
- View destination cards with relevant information.
- Access individual destination detail pages.

#### 3. Destination Detail Pages
- Detailed destination descriptions and information.
- Destination images and highlights.
- Relevant travel information.
- Destination ratings and review information.
- Direct access to the destination's location on the map.

#### 4. Interactive Map and Directions
- Interactive map using Leaflet and OpenStreetMap.
- Display tourist destinations using map markers.
- Search and filter destinations on the map.
- Select a destination to view its information.
- Use the device's browser geolocation where permission is granted.
- Display driving routes with distance and estimated travel time using routing services.

#### 5. User Authentication and Role-Based Access
- User registration and login.
- Authentication using JWT-based access.
- Role-based access for different user types.
- Three main user roles:
  - **Tourist:** Accesses tourism features and manages travel activities.
  - **Provider:** Accesses provider-related features and services.
  - **Administrator:** Accesses administrative sections of the platform.

#### 6. Tourist Dashboard
- Personalized tourist dashboard.
- Access to relevant account and travel information.
- View and manage travel-related activities.
- Access bookings and trip information.

#### 7. Trip Planning
- Trip planning section.
- Organize travel plans and itineraries.
- Access destination information while planning a journey.

#### 8. Travel Services and Accommodation
- Browse travel-related services.
- Explore accommodation and hotel information.
- View available service providers and their offerings.
- Access relevant booking options.

#### 9. Booking Management
- Booking request functionality.
- Access booking-related information.
- Manage and review booking activities through the relevant platform sections.

#### 10. Service Provider Section
- Dedicated provider access.
- Provider dashboard.
- Provider-related service and booking information.
- Provider management API support.

#### 11. Reviews and Ratings
- Destination and service review-related functionality.
- Ratings and review information to help users evaluate travel options.

#### 12. Notifications
- Dedicated notifications section.
- Notification-related functionality for platform activities.

#### 13. Administration
- Dedicated administrator access.
- Administrative dashboard.
- Administrative API functionality for managing platform data and activities.
- Administrative statistics support.

### Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| API | REST API |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JSON Web Tokens (JWT) |
| Maps | Leaflet, OpenStreetMap |
| Routing | OSRM |
| Icons | Lucide React |
| Version Control | Git and GitHub |

### System Architecture

EthioDawi360 follows a client-server architecture.

- **Frontend:** React-based user interface for tourists, providers, and administrators.
- **Backend:** Node.js and Express REST API responsible for application logic and data processing.
- **Database:** PostgreSQL for storing application data.
- **ORM:** Prisma for database access and management.
- **External Map Services:** OpenStreetMap and routing services for geographical exploration and directions.

## 4. Team Information

| No. | Full Name | CTC ID |
|---|---|---|
| 1 | [Bekuma Biranu] | [CTC-1340-26] |

---

**Project Name:** EthioDawi360

**Project Category:** Tourism and Travel Web Platform

**Project Repository:** https://github.com/VBecky/EthioDawi360

## 5. How to Run the Project Locally

Follow these instructions to install and run EthioDawi360 on your local machine.

### Prerequisites

Install the following software:

- [Node.js](https://nodejs.org/) (LTS version)
- [PostgreSQL](https://www.postgresql.org/download/)
- [Git](https://git-scm.com/)
- npm (included with Node.js)

### Step 1: Clone the Repository

```bash
git clone https://github.com/VBecky/EthioDawi360.git
cd EthioDawi360
```

### Step 2: Set Up the PostgreSQL Database

1. Start PostgreSQL.
2. Open pgAdmin or your PostgreSQL terminal.
3. Create a database named:

```sql
CREATE DATABASE ethiodawi360;
```

### Step 3: Configure the Backend Environment

Navigate to the server directory:

```bash
cd server
```

Create a `.env` file inside the `server` directory.

Add the following configuration:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ethiodawi360?schema=public"
JWT_SECRET="replace-with-a-secure-secret"
PORT=4000
CLIENT_URL="http://localhost:5173"
```

Replace `YOUR_PASSWORD` with your PostgreSQL password.

### Step 4: Install Backend Dependencies

While inside the `server` directory, run:

```bash
npm install
```

### Step 5: Set Up Prisma and Database Tables

Generate the Prisma Client:

```bash
npx prisma generate
```

Apply the database migrations:

```bash
npx prisma migrate dev
```

Populate the database with initial data:

```bash
npm run seed
```

### Step 6: Start the Backend Server

```bash
npm run dev
```

The backend API will be available at:

`http://localhost:4000`

Keep this terminal running.

### Step 7: Install Frontend Dependencies

Open a new terminal window and navigate to the project directory:

```bash
cd EthioDawi360/client
```

Install the frontend dependencies:

```bash
npm install
```

### Step 8: Start the Frontend

```bash
npm run dev
```

The frontend will be available at:

`http://localhost:5173`

Open the address in your browser to use EthioDawi360.

### Step 9: Access the Application

Once both servers are running:

| Component | Local URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:4000 |

**Important:** Both the frontend and backend development servers must remain running while using the local application.

### Troubleshooting

- **Database connection error:** Make sure PostgreSQL is running and `DATABASE_URL` contains the correct username, password, port, and database name.
- **Prisma Client initialization error:** Run `npx prisma generate` inside the `server` directory.
- **Missing database tables:** Run `npx prisma migrate dev` inside the `server` directory.
- **Port already in use:** Stop the other process using the port or configure an available port.
- **Frontend cannot connect to the backend:** Make sure the backend is running and the API base URL is configured correctly.
