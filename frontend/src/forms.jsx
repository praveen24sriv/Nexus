import React, { useState } from "react";
import {
  MessageSquareText,
  Bookmark,
  Plus,
  Check,
  Video,
  Settings,
  LogOut,
  LogIn,
  UserRound,
} from "lucide-react";
import { api, origin, session } from "./api";
import { Modal, Share } from "./ui";
const imageTypes = "image/jpeg,image/png,image/webp,image/gif";
export function Forms({
  dialog: d,
  open,
  me,
  live,
  authorized,
  logout,
  toast,
  saved,
  save,
  lists,
  addList,
  toggleList,
  post,
  upload,
  updateProfile,
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const close = () => {
    if (!busy) open(null);
  };
  const kind = d.kind;
  const register = kind === "Sign up";
  const auth = register || kind === "Sign in";
  const v = d.video;
  const list = d.list;
  const video = kind === "Upload video" || kind === "Edit video";
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const values = Object.fromEntries(data);
    setBusy(true);
    setError("");
    try {
      if (auth) {
        if (register) await api("/users/register", "POST", data);
        const login = values.email || values.login.trim();
        const result = await api("/users/login", "POST", {
          [login.includes("@") ? "email" : "username"]: login,
          password: values.password,
        });
        session(result);
        authorized(result.user);
      } else if (video) {
        if ([...data.values()].some((f) => f.size > 50 * 1024 * 1024))
          throw Error("Choose files under 50 MB each.");
        await upload(data, v);
      } else if (kind === "New post") {
        if (!values.content.trim())
          throw Error("Write something before posting.");
        await post(values.content.trim());
      } else if (kind === "New playlist") await addList(values, v);
      else if (kind === "Edit profile") await updateProfile(values);
      else await d.action(values);
      open(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const choice = (label, icon, onClick) => (
    <button className="choice" key={label} onClick={onClick}>
      {icon}
      {label}
    </button>
  );
  let content;
  if (kind === "Create")
    content = (
      <>
        {choice("Upload video", <Video />, () =>
          open({ kind: "Upload video" })
        )}
        {choice("New post", <MessageSquareText />, () =>
          open({ kind: "New post" })
        )}
        {choice("New playlist", <Plus />, () => open({ kind: "New playlist" }))}
      </>
    );
  else if (kind === "Video options")
    content = (
      <>
        <h3>{v.title}</h3>
        {choice(
          saved.includes(v._id) ? "Remove from watch later" : "Watch later",
          <Bookmark />,
          () => {
            save(v);
            close();
          }
        )}
        {choice("Save to playlist", <Plus />, () =>
          open({ kind: "Save to playlist", video: v })
        )}
        {!String(v.videoFile).startsWith("blob:") && (
          <Share id={v._id} toast={toast} />
        )}
      </>
    );
  else if (kind === "Save to playlist")
    content = (
      <>
        {lists.map((l) => {
          const has = l.videoIds?.includes(v._id);
          return (
            <button
              key={l._id}
              className="choice"
              onClick={async () => {
                if (await toggleList(l, v, !has)) close();
              }}
            >
              {has ? <Check /> : <Plus />}
              {l.name}
              {has && " · Remove"}
            </button>
          );
        })}
        {choice("New playlist", <Plus />, () =>
          open({ kind: "New playlist", video: v })
        )}
      </>
    );
  else if (kind === "Account" || kind === "Settings")
    content = (
      <>
        <p>
          {live
            ? me.fullName + " · @" + me.username
            : "Guest demo · Your activity stays in this browser."}
        </p>
        {live ? (
          <>
            {choice("Edit profile", <UserRound />, () =>
              open({ kind: "Edit profile" })
            )}
            {choice("Sign out", <LogOut />, logout)}
          </>
        ) : origin ? (
          <>
            {choice("Sign in", <LogIn />, () => open({ kind: "Sign in" }))}
            {choice("Sign up", <UserRound />, () => open({ kind: "Sign up" }))}
          </>
        ) : (
          <p className="muted">
            The live API isn’t connected yet. You can explore sample videos, try
            posts and build playlists here.
          </p>
        )}
        {choice("Appearance", <Settings />, d.theme)}
      </>
    );
  else
    content = (
      <form className="stack" onSubmit={submit}>
        {auth && (
          <>
            {register ? (
              <>
                <label>
                  Full name
                  <input name="fullName" required maxLength={60} />
                </label>
                <label>
                  Username
                  <input
                    name="username"
                    required
                    pattern="[a-zA-Z0-9._]+"
                    maxLength={30}
                    autoComplete="username"
                  />
                </label>
                <label>
                  Email
                  <input
                    name="email"
                    required
                    type="email"
                    autoComplete="email"
                  />
                </label>
              </>
            ) : (
              <label>
                Email or username
                <input name="login" required autoComplete="username" />
              </label>
            )}
            <label>
              Password
              <input
                name="password"
                required
                type="password"
                minLength={register ? 8 : 1}
                autoComplete={register ? "new-password" : "current-password"}
              />
            </label>
            {register && (
              <label>
                Profile photo
                <input name="avatar" type="file" required accept={imageTypes} />
              </label>
            )}
          </>
        )}
        {kind === "Edit profile" && (
          <>
            <label>
              Full name
              <input name="fullName" required defaultValue={me.fullName} />
            </label>
            <label>
              Email
              <input
                name="email"
                type="email"
                required
                defaultValue={me.email}
              />
            </label>
          </>
        )}
        {video && (
          <>
            <label>
              Title
              <input
                name="title"
                maxLength={130}
                defaultValue={v?.title}
                required
              />
            </label>
            <label>
              Description
              <textarea
                name="description"
                defaultValue={v?.description}
                maxLength={2000}
                required
              />
            </label>
            {!v && (
              <label>
                Video file · up to 50 MB
                <input name="videoFile" type="file" required accept="video/*" />
              </label>
            )}
            <label>
              {v ? "New thumbnail" : "Thumbnail"}
              <input
                name="thumbnail"
                type="file"
                required
                accept={imageTypes}
              />
            </label>
            <small>
              {live
                ? "New videos are saved as drafts. Publish from Your videos."
                : "Guest preview only. Files stay in this tab until you reload."}
            </small>
          </>
        )}
        {(kind === "New playlist" || kind === "Edit playlist") && (
          <>
            <label>
              Name
              <input
                name="name"
                defaultValue={list?.name}
                maxLength={70}
                required
              />
            </label>
            <label>
              Description
              <textarea
                name="description"
                defaultValue={list?.description}
                maxLength={500}
                required
              />
            </label>
          </>
        )}
        {(kind === "New post" || d.text) && (
          <label>
            {kind === "New post" ? "What’s on your mind?" : "Content"}
            <textarea
              name="content"
              defaultValue={d.text}
              rows={4}
              maxLength={1000}
              required
            />
          </label>
        )}
        {!live && kind === "New post" && (
          <small>Only you can see guest posts on this device.</small>
        )}
        {d.message && <p>{d.message}</p>}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          {busy
            ? "Please wait…"
            : d.confirm ||
              (kind.startsWith("Edit")
                ? "Save changes"
                : kind === "New playlist"
                  ? "Create playlist"
                  : kind === "New post"
                    ? "Post"
                    : kind)}
        </button>
        {auth && (
          <button
            type="button"
            className="plain"
            disabled={busy}
            onClick={() => open({ kind: register ? "Sign in" : "Sign up" })}
          >
            {register ? "Already a member? Sign in" : "Create a Nexus account"}
          </button>
        )}
      </form>
    );
  return (
    <Modal close={close} title={kind}>
      {content}
    </Modal>
  );
}
