# Database Setup Guide

This application uses **MongoDB** with **Mongoose** for persistent storage of `User` and `Task` documents.

## Required Environment Variables

Create a `.env` file inside `/backend` (starting from `/backend/.env.example`) with the following variables:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/task_manager` |
| `JWT_SECRET` | Secret key used to sign and verify JWTs | `replace-with-a-long-random-secret-key` |
| `PORT` | Port the Express API listens on | `5000` |
| `CLIENT_URL` | Allowed CORS origin for the frontend client | `http://localhost:5173` |

## Option 1: Local MongoDB

### Using Docker
```bash
docker run -d --name task-manager-mongo -p 27017:27017 mongo:7
```
Set in `/backend/.env`:
```env
MONGO_URI=mongodb://127.0.0.1:27017/task_manager
```

### Using a Local MongoDB Community Installation
1. Ensure the `mongod` service is running on port `27017`.
2. Use `MONGO_URI=mongodb://127.0.0.1:27017/task_manager` in `/backend/.env`.
3. MongoDB will automatically create the `task_manager` database and `users` / `tasks` collections on first write.

## Option 2: MongoDB Atlas (Cloud)

1. Create a free cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your current IP address (or `0.0.0.0/0` for development).
4. Click **Connect -> Drivers** and copy the SRV connection string:
   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/task_manager?retryWrites=true&w=majority
   ```

## How Mongoose Connects on Startup

In `/backend/src/server.ts`, the server validates environment variables via `getEnv()` and calls `connectDB(env.mongoUri)` from `/backend/src/config/db.ts` before binding the HTTP port:

```ts
await mongoose.connect(mongoUri);
```

If `MONGO_URI` is missing or the database is unreachable, startup fails fast and logs the connection error rather than serving requests without a database.
