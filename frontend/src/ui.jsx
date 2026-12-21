import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Play,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Check,
  EllipsisVertical,
  Clapperboard,
  Sparkles,
  SlidersHorizontal,
  LoaderCircle,
  Heart,
  Trash2,
  Pencil,
  Send,
  Share2,
} from "lucide-react";

export const nameOf = (u) => u?.fullName || u?.username || "Creator";
export const ownerOf = (v) => v.ownerDetails || v.owner;
export const url = (f) =>
  (f?.url || f || "").replace(
    /^http:\/\/res.cloudinary.com/,
    "https://res.cloudinary.com"
  );
export const num = (n) =>
  Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n || 0);
export const ago = (date) => {
  if (!date || typeof date === "object") return "";
  const seconds = (Date.now() - Date.parse(date)) / 1000;
  for (const [unit, size] of [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ]) {
    const n = Math.floor(seconds / size);
    if (n > 0) return n + " " + unit + (n === 1 ? "" : "s") + " ago";
  }
  return "Just now";
};
function duration(seconds) {
  const n = Math.round(seconds || 0);
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .slice(n < 3600 ? 1 : 0)
    .map((x, i) => (i ? String(x).padStart(2, "0") : x))
    .join(":");
}
export function Avatar({ user }) {
  const [bad, setBad] = useState(false);
  return user?.avatar && !bad ? (
    <img
      className="avatar"
      src={url(user.avatar)}
      alt=""
      onError={() => setBad(true)}
    />
  ) : (
    <span className="avatar initials">
      {nameOf(user).charAt(0).toUpperCase()}
    </span>
  );
}
export function Icon({ title, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={title}
      title={title}
      className="icon"
      {...props}
    >
      {children}
    </button>
  );
}
export function Modal({ title, children, close }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="row between">
          <h2>{title}</h2>
          <Icon title="Close" onClick={close}>
            <X />
          </Icon>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Empty({ title, children }) {
  return (
    <div className="empty">
      <Clapperboard size={34} />
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export function Loading() {
  return (
    <div role="status" className="empty">
      <LoaderCircle className="spin" /> Loading Nexus…
    </div>
  );
}
export function Hero({ videos, saved, save }) {
  const [index, setIndex] = useState(0);
  const v = videos[index % videos.length],
    owner = ownerOf(v),
    marked = saved.includes(v._id);
  return (
    <section className="hero" aria-label="Featured videos">
      <img
        className="backdrop"
        key={v._id}
        src={url(v.thumbnail)}
        alt=""
        fetchPriority="high"
      />
      <div className="heroText">
        <div className="featured">
          <Sparkles size={15} aria-hidden="true" />
          Featured video
        </div>
        <h1>
          <a href={"#watch/" + v._id}>{v.title}</a>
        </h1>
        <div className="row by">
          <a className="row" href={"#channel/" + owner._id}>
            <Avatar user={owner} />
            {nameOf(owner)}
          </a>
          <b>·</b>
          {num(v.views)} views<b>·</b>
          {ago(v.createdAt)}
        </div>
        <div className="row ctas">
          <a className="primary" href={"#watch/" + v._id}>
            <Play size={17} fill="currentColor" />
            Watch now
          </a>
          <Icon
            title={marked ? "Remove from watch later" : "Watch later"}
            onClick={() => save(v)}
          >
            {marked ? <Check /> : <Bookmark />}
          </Icon>
        </div>
      </div>
      {videos.length > 1 && (
        <>
          <div className="dots">
            {videos.map((item, i) => (
              <button
                key={item._id}
                className={v === item ? "current" : ""}
                onClick={() => setIndex(i)}
                aria-label={"Show " + item.title}
              />
            ))}
          </div>
          <div className="arrows row">
            <Icon
              title="Previous video"
              onClick={() =>
                setIndex((index + videos.length - 1) % videos.length)
              }
            >
              <ChevronLeft />
            </Icon>
            <Icon
              title="Next video"
              onClick={() => setIndex((index + 1) % videos.length)}
            >
              <ChevronRight />
            </Icon>
          </div>
        </>
      )}
    </section>
  );
}
export function Card({ v, more }) {
  const owner = ownerOf(v),
    link = "#watch/" + v._id;
  return (
    <article className="card">
      <a className="poster" href={link} aria-label={"Play " + v.title}>
        <img src={url(v.thumbnail)} alt="" loading="lazy" />
        <span className="time">{duration(v.duration)}</span>
        <span className="hoverplay">
          <Play fill="white" />
        </span>
      </a>
      <div className="info">
        <a
          className="profile"
          aria-label={nameOf(owner)}
          href={"#channel/" + owner._id}
        >
          <Avatar user={owner} />
        </a>
        <div>
          <h3>
            <a href={link}>{v.title}</a>
          </h3>
          <a className="author" href={"#channel/" + owner._id}>
            {nameOf(owner)}
          </a>
          <div className="meta">
            {num(v.views)} views {ago(v.createdAt) && " · " + ago(v.createdAt)}
          </div>
        </div>
        <Icon title={"Options for " + v.title} onClick={() => more(v)}>
          <EllipsisVertical size={19} />
        </Icon>
      </div>
    </article>
  );
}
export function VideoGrid({ videos, more, empty = "No videos yet", children }) {
  if (!videos.length) return <Empty title={empty}>{children}</Empty>;
  return (
    <div className="grid">
      {videos.map((v) => (
        <Card key={v._id} v={v} more={more} />
      ))}
    </div>
  );
}
export function Filters({ options, category, setCategory, sort, setSort }) {
  return (
    <div className="row between filters">
      <div className="row scroll">
        {options.map((option) => (
          <button
            key={option}
            className={"chip " + (category === option ? "chosen" : "")}
            aria-pressed={category === option}
            onClick={() => setCategory(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <label className="sort">
        <SlidersHorizontal size={17} />
        <span>{sort === "Default" ? "Sort by" : sort}</span>
        <select
          aria-label="Sort videos"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          {["Default", "Newest", "Most viewed", "Longest", "Shortest"].map(
            (s) => (
              <option key={s}>{s}</option>
            )
          )}
        </select>
      </label>
    </div>
  );
}
export function Share({ id, toast }) {
  async function share() {
    const link = location.href.split("#")[0] + "#watch/" + id;
    try {
      await navigator.clipboard.writeText(link);
      toast("Video link copied");
    } catch {
      window.prompt("Copy video link", link);
    }
  }
  return (
    <button className="secondary" onClick={share}>
      <Share2 />
      Share
    </button>
  );
}
export function TextFeed({
  items,
  me,
  submit,
  like,
  remove,
  edit,
  comments = false,
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(e) {
    e.preventDefault();
    if (!draft.trim() || busy) return;
    setBusy(true);
    if (await submit(draft.trim())) setDraft("");
    setBusy(false);
  }
  return (
    <div className="feed">
      {submit && (
        <form className="compose" onSubmit={send}>
          <Avatar user={me} />
          <textarea
            aria-label={comments ? "Comment" : "New post"}
            maxLength={1000}
            placeholder={comments ? "Add a comment…" : "What’s on your mind?"}
            rows={comments ? 1 : 3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button className="primary" disabled={busy || !draft.trim()}>
            <Send size={16} />
            {comments ? "Send" : "Post"}
          </button>
        </form>
      )}
      {!items.length && (
        <p className="muted">
          {comments ? "Be the first to comment." : "No posts yet."}
        </p>
      )}
      {items.map((item) => {
        const u = ownerOf(item);
        return (
          <article key={item._id} className="post">
            <a href={"#channel/" + u?._id}>
              <Avatar user={u} />
            </a>
            <div>
              <div className="row wrap">
                <a href={"#channel/" + u?._id}>
                  <strong>{nameOf(u)}</strong>
                </a>
                <small>{ago(item.createdAt)}</small>
              </div>
              <p>{item.content}</p>
              <div className="row">
                <button
                  className={"plain " + (item.isLiked ? "accent" : "")}
                  onClick={() => like(item)}
                  aria-label={item.isLiked ? "Unlike" : "Like"}
                >
                  <Heart
                    size={17}
                    fill={item.isLiked ? "currentColor" : "none"}
                  />
                  {num(item.likesCount)}
                </button>
                {me._id === u?._id && (
                  <>
                    <Icon title="Edit" onClick={() => edit(item)}>
                      <Pencil size={16} />
                    </Icon>
                    <Icon title="Delete" onClick={() => remove(item)}>
                      <Trash2 size={16} />
                    </Icon>
                  </>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
