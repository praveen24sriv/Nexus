import 'dotenv/config';
import {ApiError} from './utils/ApiError.js';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

const app = express();

app.use(cors({ origin:process.env.CORS_ORIGIN ,credentials:true}));//for cross origin requests
app.use(express.json({limit: '16kb'}));// for json requests
app.use(express.urlencoded({ extended: true,limit: '16kb'}));// for url requests
app.use('/temp', (_, res) => res.sendStatus(404));
app.use(express.static('public')); // for static files
app.use(cookieParser()); // for parsing cookies

//routes import
import userRouter from './routes/user.routes.js'
import healthcheckRouter from "./routes/healthcheck.routes.js"
import tweetRouter from "./routes/tweet.routes.js"
import subscriptionRouter from "./routes/subscription.routes.js"
import videoRouter from "./routes/video.routes.js"
import commentRouter from "./routes/comment.routes.js"
import likeRouter from "./routes/like.routes.js"
import playlistRouter from "./routes/playlist.routes.js"
import dashboardRouter from "./routes/dashboard.routes.js"

//routes declaration
app.use("/api/v1/healthcheck", healthcheckRouter)
app.use("/api/v1/users", userRouter)
app.use("/api/v1/tweets", tweetRouter)
app.use("/api/v1/subscriptions", subscriptionRouter)
app.use("/api/v1/videos", videoRouter)
app.use("/api/v1/comments", commentRouter)
app.use("/api/v1/likes", likeRouter)
app.use("/api/v1/playlist", playlistRouter)
app.use("/api/v1/dashboard", dashboardRouter)

// http://localhost:8000/api/v1/users/register

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 :
        err.code === 11000 ? 409 : err instanceof ApiError ? err.statusCode :
        err.name === "CastError" || err.name === "ValidationError" || err.name === "MulterError" ? 400 : err.status || 500;
    const message = status >= 500 ? "Something went wrong on the server" :
        status === 413 ? "File or request too large" : status === 409 ? "Email or username already in use" :
        err instanceof ApiError ? err.message : "Invalid request";
    res.status(status).json({success: false, statusCode: status, message});
});
export default app;
