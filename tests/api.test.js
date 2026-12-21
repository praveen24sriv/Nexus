import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import app from "../src/app.js";

test(
  "two creators can publish and interact across accounts",
  { skip: !process.env.TEST_MONGO_URI },
  async (t) => {
    process.env.ACCESS_TOKEN_SECRET = randomUUID();
    process.env.REFRESH_TOKEN_SECRET = randomUUID();
    process.env.ACCESS_TOKEN_EXPIRY = "1h";
    process.env.REFRESH_TOKEN_EXPIRY = "1d";
    await mongoose.connect(process.env.TEST_MONGO_URI, {
      dbName: "nexus_test_" + randomUUID(),
    });
    const server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    t.after(async () => {
      server.close();
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    });
    t.mock.method(cloudinary.uploader, "upload", async () => ({
      secure_url: "https://example.org/media.mp4",
      duration: 8,
      public_id: randomUUID(),
    }));
    t.mock.method(cloudinary.uploader, "destroy", async () => ({}));
    const api = async (path, token, method = "GET", body, expected = 200) => {
      const headers = token ? { Authorization: "Bearer " + token } : {};
      if (body && !(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(body);
      }
      const response = await fetch(
        "http://127.0.0.1:" + server.address().port + "/api/v1/" + path,
        { method, body, headers }
      );
      const json = await response.json();
      assert.equal(response.status, expected, path + " " + json.message);
      return json.data;
    };
    const photo = new Blob(["photo"], { type: "image/png" });
    async function account(username) {
      const password = randomUUID();
      const data = new FormData();
      Object.entries({
        username,
        password,
        email: username + "@example.org",
        fullName: username,
        avatar: photo,
      }).forEach(([k, v]) => data.append(k, v));
      await api("users/register", null, "POST", data, 201);
      return api("users/login", null, "POST", { username, password });
    }
    const { user: creator, accessToken: a } = await account("creator");
    const {
      user: viewer,
      accessToken: b,
      refreshToken,
    } = await account("viewer");
    assert.ok(
      (await api("users/refresh-token", null, "POST", { refreshToken }))
        .refreshToken
    );
    await api("videos", null, "GET", null, 401);
    const file = new FormData();
    file.append("title", "Nexus (demo)");
    file.append("description", "Sample content");
    file.append(
      "videoFile",
      new Blob([new Uint8Array(8 * 1024 * 1024)], { type: "video/mp4" })
    );
    file.append("thumbnail", photo);
    const { _id: id } = await api("videos", a, "POST", file);
    await api("videos/" + id, b, "GET", null, 404);
    assert.ok(
      (await api("videos/toggle/publish/" + id, a, "PATCH")).isPublished
    );
    assert.equal(
      (await api("videos?query=%28demo%29", b)).docs[0].ownerDetails.username,
      "creator"
    );
    assert.ok((await api("videos/" + id, b)).videoFile.url);
    assert.equal((await api("users/history", b))[0]._id, id);
    assert.ok(
      (await api("subscriptions/c/" + creator._id, b, "POST")).subscribed
    );
    assert.equal(
      (await api("subscriptions/u/" + viewer._id, b))[0].subscribedChannel._id,
      creator._id
    );
    const post = await api("tweets", a, "POST", { content: "hello" });
    await api("likes/toggle/t/" + post._id, b, "POST");
    assert.equal((await api("tweets", b))[0].likesCount, 1);
    const comment = await api(
      "comments/" + id,
      b,
      "POST",
      { content: "hi" },
      201
    );
    await api("likes/toggle/c/" + comment._id, a, "POST");
    assert.equal(
      (await api("comments/" + id, a)).docs[0].owner._id,
      viewer._id
    );
    await api("comments/c/" + comment._id, b, "DELETE");
    await api("likes/toggle/v/" + id, b, "POST");
    assert.equal((await api("likes/videos", b))[0].likedVideo._id, id);
    const list = await api("playlist", b, "POST", {
      name: "List",
      description: "Mine",
    });
    await api("playlist/add/" + id + "/" + list._id, a, "PATCH", null, 400);
    await api("playlist/add/" + id + "/" + list._id, b, "PATCH");
    assert.equal(
      (await api("playlist/" + list._id, b)).videos[0].owner.username,
      "creator"
    );
    await api("playlist/remove/" + id + "/" + list._id, b, "PATCH");
    assert.equal((await api("playlist/" + list._id, b)).videos.length, 0);
    assert.equal((await api("dashboard/stats", a)).totalViews, 1);
    await api("videos/" + id, a, "DELETE");
    await api("users/logout", b, "POST");
    t.diagnostic(
      "Test process peak RSS (including client and form buffers): " +
        Math.round(process.resourceUsage().maxRSS / 1024) +
        " MiB"
    );
  }
);
