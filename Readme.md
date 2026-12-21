# Nexus

[Open Nexus on GitHub Pages](https://praveen24sriv.github.io/Nexus/) · [Deploy the API on Render](https://render.com/deploy?repo=https://github.com/praveen24sriv/Nexus)

Nexus combines a video library with a community feed. Search for a video or creator, follow channels, comment, and collect videos in playlists. Creators can upload drafts, publish or unpublish videos, and track views and likes.

The React app is in **frontend/**. The **gh-pages** branch contains only its production build. The Express API is in **src/**. GitHub Pages hosts the static app. Accounts, shared posts, uploads and cross-device playlists need a running API.

## Run locally

Use Node 24 and a development MongoDB instance. Copy the server settings with `cp .env.sample .env`. Supply two different random token secrets and your Cloudinary settings in that private file. The database name is NEXUS.

```sh
npm ci
npm start
```

In another terminal run the following commands and visit [localhost:5173](http://localhost:5173).

```sh
cd frontend
npm ci
npm run dev
```

The local frontend defaults to http://localhost:8000. Users can sign up with an avatar, then upload a video and a thumbnail. Uploads start as drafts. Publish them in **Your videos**. Each file is limited to 50 MiB. The server uses temporary files and sends media to Cloudinary.

## Publish

1. Import this repository as a Render Blueprint using the link above. The included render.yaml requests a free Node web service, generates JWT secrets and sets the Pages origin for CORS. Set MONGODB_URI, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in Render only. Allow the service's outbound addresses in Atlas. Use a database account scoped to NEXUS.
2. Check that the service returns success at `/api/v1/healthcheck`. Free services can take a while to wake up.
3. Set `window.NEXUS_API` in **frontend/public/config.js** to the public HTTPS service origin, without the API path. Rebuild and publish. To change only the currently deployed API origin, update **config.js** in the gh-pages branch as well as the source setting. Never add credentials to either file.
4. For a new frontend release, run the following from the repository root in a clean checkout with GitHub write access. The deployment command publishes the build to the gh-pages branch. The Pages source is its root directory.

```sh
npm --prefix frontend ci
npm --prefix frontend run build
npx --yes gh-pages@6.3.0 -d frontend/dist --dotfiles
```

Routing uses URL hashes so direct video and channel links survive refreshes on Pages. The browser uses bearer tokens for cross-origin requests and keeps them in session storage. Watch later is device-local. When signed out, visitors can try sample clips and fictional profiles. Guest comments, posts and playlists stay in local storage. Guest file previews disappear on reload. Signing in switches to server data.

## Tests

Run `TEST_MONGO_URI=mongodb://127.0.0.1:27017 npm test` against a local development server. The integration test creates a uniquely named test database, exercises two accounts through Express, then drops that test database. The Cloudinary SDK upload and delete methods are mocked. The test skips when TEST_MONGO_URI is unset.

## Media

The guest feed streams short stock clips from [Pexels](https://www.pexels.com/license/). Clip IDs and source URLs are in frontend/src/demo.js. Sample titles, channels, views and activity are illustrative. Thumbnails and portraits are from [Unsplash](https://unsplash.com/license). See [media sources](frontend/MEDIA.md). Icons are from Lucide. Inter and Manrope license files ship with the site.

## Backend

## ⚙️ Tech Stack

* **Runtime Environment:** Node.js
* **Framework:** Express.js
* **Database:** MongoDB
* **ORM:** Mongoose
* **Authentication:** JWT (JSON Web Tokens), Bcrypt, Cookie-Parser
* **File Storage:** Cloudinary (with Multer middleware)
* **Tools:** Postman (API Testing), Prettier, Eslint

---

##  Key Features

### 🔐 Authentication & Security
* **JWT Authentication:** Implemented a secure dual-token system (Access Token & Refresh Token) to maintain user sessions without compromising security.
* **Password Hashing:** Utilized `bcrypt` to hash passwords before storing them in the database.
* **Protected Routes:** Custom middleware to verify JWTs and inject user context into request objects.
* **Secure Cookies:** Tokens are stored in HTTP-Only cookies to prevent XSS attacks.

###  Video Management
* **Video Uploads:** Integrated **Multer** and **Cloudinary** for uploading video files and thumbnails.
* **Video CRUD:** Full Create, Read, Update, Delete operations for videos.
* **Publish/Unpublish:** Toggle video visibility status.

###  Advanced Aggregation Pipelines
* **User Dashboard:** Computes channel statistics (Total Views, Total Subscribers, Total Videos, Total Likes) using MongoDB aggregation stages (`$match`, `$lookup`, `$project`, `$addFields`).
* **Watch History:** Complex aggregation to fetch user history with joined video details.

###  Social Interactions
* **Comments:** Add, update, and delete comments on videos.
* **Likes:** Toggle like status on videos, comments, and tweets.
* **Subscriptions:** Manage channel subscriptions and subscriber lists.
* **Playlists:** Create and manage playlists, adding/removing videos dynamically.
* **Tweets:** A community tab feature for text-based posts.

---

## 🛠️ Data Modeling

The database schema is designed with **Mongoose** to handle complex relationships:
* **Users:** Stores credentials, watch history, and profile data.
* **Videos:** Stores metadata, file URLs (Cloudinary), and ownership.
* **Subscriptions:** Handles the Many-to-Many relationship between subscribers and channels.
* **Playlists:** Links videos to custom user collections.
* **Likes/Comments:** Polymorphic relationships to handle interactions across different content types.

---

## 📂 Environment Variables

To run this project, you will need to add the following environment variables to your `.env` file:

```env
PORT=8000
MONGODB_URI=your_mongodb_connection_string
CORS_ORIGIN=http://localhost:5173
ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your_refresh_token_secret
REFRESH_TOKEN_EXPIRY=10d
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```
