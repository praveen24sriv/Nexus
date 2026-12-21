# Nexus

[**Open the live demo**](https://praveen24sriv.github.io/Nexus/) · [Community](https://praveen24sriv.github.io/Nexus/#community) · [Deployment history](https://github.com/praveen24sriv/Nexus/actions?query=branch%3Agh-pages)

Watch short videos, follow creators and share text posts in one place. Browse by topic, search for a creator, or save clips to a playlist.

[![Nexus home page with the featured film Beyond the Ridge and a row of creator videos](frontend/preview.jpg)](https://praveen24sriv.github.io/Nexus/)

## What’s live

| Component | Status |
| --- | --- |
| Web app | The [GitHub Pages site](https://praveen24sriv.github.io/Nexus/) serves the production build from the [gh-pages branch](https://github.com/praveen24sriv/Nexus/tree/gh-pages). |
| Guest demo | Sample videos play directly in the browser. Creator profiles, posts, views and likes are illustrative. Guest activity stays on the device. Uploaded previews last until reload. |
| Express API | Tested locally. The public demo has no hosted API configured. Sign-up, shared activity and permanent uploads require a connected server. |

## Explore Nexus

- **Watch** videos, search by title or creator, browse trending clips, and build playlists.
- **Join the conversation** on creator profiles and the community feed. Like posts and leave comments on videos.
- **Create** video drafts, publish them from **Your videos**, and follow channel activity. In guest mode, publishing is local to the browser.
- **Switch themes** between midnight and light. Scrolling down folds the Nexus wordmark into the N. Select the N to return home.

## Project structure

| Path | Technology and purpose |
| --- | --- |
| [frontend](frontend/) | React, Vite, Lucide, Sora and DM Sans. Hash routes work from the GitHub Pages project subdirectory. |
| [src](src/) | Node.js, Express, MongoDB and Mongoose. JWT authentication, bcrypt password hashing and Cloudinary media uploads. |
| [tests](tests/) | Two-account integration test for the REST API. |
| [render.yaml](render.yaml) | Render Blueprint for the API, including the health check and Pages origin. |

## Run locally

Use Node.js 24 and a development MongoDB instance. From the project root, install server dependencies and create a private environment file.

```sh
npm ci
cp .env.sample .env
```

Set the MongoDB connection URI, two different random JWT secrets, and your Cloudinary credentials in `.env`. Keep the development origin set to `http://localhost:5173`. The server uses the NEXUS database.

```sh
npm start
```

In another terminal, start the frontend and open [localhost:5173](http://localhost:5173).

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

On localhost the frontend expects the API at `http://localhost:8000`. Check [API health](http://localhost:8000/api/v1/healthcheck) before signing up. Registration requires an avatar. Video drafts require a title, description, thumbnail and video file. The server limits each file to 50 MiB.

## Deployment

### Web app on GitHub Pages

The Pages source is the root of the **gh-pages** branch. The **main** branch contains source code. After changing the frontend on main, publish the build separately from a clean checkout with repository write access.

```sh
npm --prefix frontend ci
npm --prefix frontend run build
npx --yes gh-pages@6.3.0 -d frontend/dist --dotfiles
```

GitHub records each Pages release in the **github-pages** environment. Check the [Pages workflow runs](https://github.com/praveen24sriv/Nexus/actions?query=branch%3Agh-pages) for build logs and deployment status.

### Connect the API

1. [Import the Render Blueprint](https://render.com/deploy?repo=https://github.com/praveen24sriv/Nexus). It requests a free Node service and generates the two JWT secrets.
2. Enter `MONGODB_URI`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` privately in Render. Give the database user access to NEXUS and allow the service’s outbound addresses in Atlas.
3. Check the service at `/api/v1/healthcheck`. The configured CORS origin is `https://praveen24sriv.github.io`. Free services may take time to wake up.
4. Set `window.NEXUS_API` in [the frontend configuration](frontend/public/config.js) to the public HTTPS service origin without the API path. Keep secrets out of this file. Rebuild and republish the web app.
5. Test account creation, video upload and playback with the live services. Update the status table when the API is connected.

The client sends bearer tokens and keeps them in session storage. Watch later is device-local, including for signed-in users.

## Tests

Run the integration test with a local MongoDB server.

```sh
TEST_MONGO_URI=mongodb://127.0.0.1:27017 npm test
```

The test creates a temporary database, exercises two accounts through Express, then drops that test database. It covers publishing, subscriptions, comments, likes, watch history, playlists and dashboard statistics. Cloudinary upload and delete calls are mocked. Without TEST_MONGO_URI, the test skips.

## Credits

[Sample clips and photos](frontend/MEDIA.md) come from [Pexels](https://www.pexels.com/license/) and [Unsplash](https://unsplash.com/license). The app uses [Lucide](https://lucide.dev/) icons and includes the [Sora](frontend/public/sora-license.txt) and [DM Sans](frontend/public/dm-sans-license.txt) licenses.
