import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Flame,
  UsersRound,
  MessageSquareText,
  History,
  Heart,
  Bookmark,
  ListVideo,
  Video,
  Settings,
  ChevronRight,
  Search,
  Plus,
  Moon,
  Sun,
  Menu,
  UserRound,
  ChevronDown,
  Check,
  Trash2,
  Pencil,
  Upload,
  Ellipsis,
} from "lucide-react";
import {
  Avatar,
  Icon,
  Empty,
  Loading,
  Hero,
  Filters,
  Card,
  VideoGrid,
  TextFeed,
  Share,
  ago,
  num,
  nameOf,
  ownerOf,
  url,
} from "./ui";
import { api, origin, session, signedIn } from "./api";
import { creators, samples, samplePosts, guest } from "./demo";
import { Forms } from "./forms";

import "./styles.css";

const menu = [
  ["home", "Home", House],
  ["trending", "Trending", Flame],
  ["subscriptions", "Subscriptions", UsersRound],
  ["community", "Community", MessageSquareText],
];
const library = [
  ["history", "History", History],
  ["later", "Watch later", Bookmark],
  ["liked", "Liked videos", Heart],
  ["playlists", "Playlists", ListVideo],
  ["studio", "Your videos", Video],
];
const routes = Object.fromEntries([...menu, ...library]);
const makeId = () => crypto.randomUUID();
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem("nx:" + key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const persist = (key, value) => {
  try {
    localStorage.setItem("nx:" + key, JSON.stringify(value));
  } catch {}
};
function useStored(key, fallback) {
  const [state, setState] = useState(() => read(key, fallback));
  useEffect(() => persist(key, state), [state, key]);
  return [state, setState];
}
function useRequest(load, key) {
  const [result, setResult] = useState({});
  useEffect(() => {
    let current = true;
    Promise.resolve()
      .then(load)
      .then(
        (data) => {
          if (current) setResult({ key, data });
        },
        (error) => {
          if (current) setResult({ key, error });
        }
      );
    return () => {
      current = false;
    };
  }, [key]);
  return result.key === key ? result : {};
}
function safeDecode(raw) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return "";
  }
}
function App() {
  const [me, setMe] = useState(null);
  const [starting, setStarting] = useState(signedIn);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    function expire() {
      setMe(null);
      setExpired(true);
      location.hash = "home";
    }
    window.addEventListener("expired", expire);
    if (signedIn())
      api("/users/current-user")
        .then(setMe)
        .catch(() => {
          if (signedIn()) {
            session();
            setExpired(true);
          }
        })
        .finally(() => setStarting(false));
    return () => window.removeEventListener("expired", expire);
  }, []);
  if (starting) return <Loading />;
  return (
    <Shell
      key={me?._id || "guest"}
      me={me || guest}
      authorized={(user) => {
        setExpired(false);
        setMe(user);
        location.hash = "home";
      }}
      updateMe={setMe}
      expired={expired}
    />
  );
}
function Shell({ me, authorized, updateMe, expired }) {
  const live = me !== guest;
  const [route, setRoute] = useState(() => location.hash.slice(1) || "home");
  const [page, id] = route.split("/");
  const query = page === "search" ? safeDecode(id || "") : "";
  const [dark, toggleDark] = useStored("night-theme", true);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 72);
  useEffect(() => {
    function updateWordmark() {
      const y = window.scrollY;
      if (y > 72 || y < 32) setScrolled(y > 72);
    }
    window.addEventListener("scroll", updateWordmark, { passive: true });
    updateWordmark();
    return () => window.removeEventListener("scroll", updateWordmark);
  }, []);
  const [small, setSmall] = useState(false),
    [drawer, setDrawer] = useState(false);
  const [dialog, open] = useState(expired ? { kind: "Sign in" } : null);
  const [notice, setNotice] = useState("");
  const timer = useRef();
  const [version, refresh] = useState(0);
  const [search, setSearch] = useState(query);
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("Default");
  const [tab, setTab] = useState("Videos");
  const [pageNum, setPageNum] = useState(1);
  const [commentPage, setCommentPage] = useState(1);
  const [demo, setDemo] = useStored("demo-v1", {
    likes: [],
    subscriptions: [],
    history: [],
    lists: [],
    comments: {},
    posts: samplePosts,
  });
  const [previews, setPreviews] = useState([]);
  const [saved, setSaved] = useStored("later:" + me._id, []);
  const searchRef = useRef();
  const toast = (message) => {
    clearTimeout(timer.current);
    setNotice(message);
    timer.current = setTimeout(() => setNotice(""), 3200);
  };
  const invalidate = () => refresh((v) => v + 1);
  const go = (where) => {
    setDrawer(false);
    open(null);
    location.hash = where;
  };
  function changeTheme() {
    toggleDark(!dark);
    open(null);
  }
  const account = (kind) => open({ kind, theme: changeTheme });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.querySelector("meta[name=theme-color]").content = dark
      ? "#0e1019"
      : "#f6f7fc";
  }, [dark]);
  useEffect(() => {
    function change() {
      const next = location.hash.slice(1) || "home";
      setDrawer(false);
      open(null);
      setRoute(next);
      setCategory("All");
      setSort("Default");
      setTab("Videos");
      setPageNum(1);
      setCommentPage(1);
      setSearch(next.startsWith("search/") ? safeDecode(next.slice(7)) : "");
      window.scrollTo(0, 0);
    }
    function key(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current.focus();
      }
      if (e.key === "Escape") setDrawer(false);
    }
    window.addEventListener("hashchange", change);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("keydown", key);
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    document.title = (routes[page] || "Nexus") + " · Nexus";
  }, [page]);
  const mutate = async (fn) => {
    try {
      await fn();
      invalidate();
      return true;
    } catch (e) {
      toast(e.message);
      return false;
    }
  };
  const catalog = [...previews.filter((v) => v.isPublished), ...samples];
  const { data: accountData, error: accountError } = useRequest(async () => {
    if (!live)
      return {
        subs: creators.filter((c) => demo.subscriptions.includes(c._id)),
        lists: demo.lists,
      };
    const [subs, lists] = await Promise.all([
      api("/subscriptions/u/" + me._id),
      api("/playlist/user/" + me._id),
    ]);
    return { subs: subs.map((s) => s.subscribedChannel), lists };
  }, version);
  const { subs = [], lists = [] } = accountData || {};
  const recommended = live ? subs : creators;
  const channels = live ? subs : [guest, ...creators];
  const sortBy =
    { "Most viewed": "views", Longest: "duration", Shortest: "duration" }[
      sort
    ] || (page === "trending" && sort === "Default" ? "views" : "createdAt");
  const queryString = new URLSearchParams({
    limit: 24,
    page: pageNum,
    sortBy,
    sortType: sort === "Shortest" ? "asc" : "desc",
  });
  if (query) queryString.set("query", query);
  if (page === "channel") queryString.set("userId", id);
  if (live && category !== "All") queryString.set("query", category);
  const watch = useRequest(
    async () => {
      if (page !== "watch") return null;
      const item = live
        ? await api("/videos/" + id)
        : [...previews, ...samples].find((v) => v._id === id);
      if (!item) throw Error("Video unavailable");
      if (!live)
        setDemo((d) => ({
          ...d,
          history: [id, ...d.history.filter((x) => x !== id)].slice(0, 200),
        }));
      return item;
    },
    page === "watch" ? id : ""
  );
  const { data, error } = useRequest(
    async () => {
      if (page === "watch") {
        if (!live)
          return {
            comments: demo.comments[id] || [],
            videos: catalog.filter((v) => v._id !== id),
          };
        const [comments, related] = await Promise.all([
          api("/comments/" + id + "?page=" + commentPage),
          api("/videos?limit=7"),
        ]);
        return {
          comments: comments.docs,
          total: comments.totalDocs,
          more: comments.hasNextPage,
          videos: related.docs.filter((v) => v._id !== id),
        };
      }
      if (page === "community")
        return { posts: live ? await api("/tweets") : demo.posts };
      if (page === "playlists") return {};
      if (page === "list") {
        const l = live
          ? await api("/playlist/" + id)
          : demo.lists.find((l) => l._id === id);
        if (!l) throw Error("Playlist unavailable");
        return {
          list: l,
          videos: live
            ? l.videos
            : l.videoIds
                .map((i) => catalog.find((v) => v._id === i))
                .filter(Boolean),
        };
      }
      if (page === "studio") {
        if (!live) return { videos: previews };
        const [videos, stats] = await Promise.all([
          api("/dashboard/videos"),
          api("/dashboard/stats"),
        ]);
        return { videos, stats };
      }
      if (page === "later")
        return {
          videos: saved.filter(
            (v) => live || catalog.some((x) => x._id === v._id)
          ),
        };
      if (live) {
        if (page === "liked")
          return {
            videos: (await api("/likes/videos")).map((x) => x.likedVideo),
          };
        if (page === "history")
          return { videos: (await api("/users/history")).reverse() };
        if (page === "subscriptions")
          return {
            videos: subs
              .filter((s) => s.latestVideo)
              .map((s) => ({ ...s.latestVideo, owner: s })),
          };
        const result = await api("/videos?" + queryString);
        if (page === "channel") {
          const [posts, profile] = await Promise.all([
            api("/tweets/user/" + id),
            api("/users/channel/" + id),
          ]);
          return {
            videos: result.docs,
            profile,
            posts,
            more: result.hasNextPage,
          };
        }
        return { videos: result.docs, more: result.hasNextPage };
      }
      let videos = catalog;
      if (page === "history" || page === "liked")
        videos = (page === "history" ? demo.history : demo.likes)
          .map((i) => catalog.find((v) => v._id === i))
          .filter(Boolean);
      if (page === "subscriptions")
        videos = catalog.filter((v) =>
          demo.subscriptions.includes(v.owner._id)
        );
      if (page === "search")
        videos = catalog.filter((v) =>
          [v.title, v.category, nameOf(v.owner), v.description]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase())
        );
      if (page === "channel") {
        const profile = channels.find((u) => u._id === id);
        if (!profile) throw Error("Channel unavailable");
        return {
          videos: videos.filter((v) => v.owner._id === id),
          profile,
          posts: demo.posts.filter((p) => p.owner._id === id),
        };
      }
      if (page === "home" && category === "All" && sort === "Default")
        videos = videos.filter((v) => v._id !== "ridge");
      if (category !== "All")
        videos = videos.filter((v) => v.category === category);
      if (sort !== "Default" || page === "trending")
        videos = [...videos].sort((a, b) =>
          sortBy === "createdAt"
            ? Date.parse(b.createdAt) - Date.parse(a.createdAt)
            : (a[sortBy] - b[sortBy]) * (sort === "Shortest" ? 1 : -1)
        );
      return { videos };
    },
    [
      route,
      version,
      category,
      sort,
      pageNum,
      commentPage,
      page === "subscriptions" ? subs.map((s) => s._id) : "",
      page === "later" ? saved.map((s) => s._id) : "",
    ].join("|")
  );
  const savedIds = saved.map((v) => v._id);
  function save(v) {
    const remove = savedIds.includes(v._id);
    setSaved((items) =>
      remove ? items.filter((i) => i._id !== v._id) : [v, ...items]
    );
    toast(
      remove
        ? "Removed from watch later"
        : "Saved to watch later on this device"
    );
  }
  const toggleSub = (u) =>
    mutate(async () => {
      const active = subs.some((s) => s._id === u._id);
      if (live) await api("/subscriptions/c/" + u._id, "POST");
      else
        setDemo((d) => ({
          ...d,
          subscriptions: active
            ? d.subscriptions.filter((x) => x !== u._id)
            : [u._id, ...d.subscriptions],
        }));
      toast(active ? "Unsubscribed" : "Subscribed to " + nameOf(u));
    });
  const subscribe = (u) => {
    if (!u || u._id === me._id) return null;
    const active = subs.some((s) => s._id === u._id);
    return (
      <button
        className={active ? "secondary" : "black"}
        onClick={() => toggleSub(u)}
      >
        {active ? (
          <>
            <Check />
            Subscribed
          </>
        ) : (
          "Subscribe"
        )}
      </button>
    );
  };
  async function addList(values, v) {
    if (live) {
      const result = await api("/playlist", "POST", values);
      if (v) await api("/playlist/add/" + v._id + "/" + result._id, "PATCH");
    } else
      setDemo((d) => ({
        ...d,
        lists: [
          { ...values, _id: makeId(), videoIds: v ? [v._id] : [] },
          ...d.lists,
        ],
      }));
    invalidate();
    toast(v ? "Saved to new playlist" : "Playlist created");
  }
  const toggleList = (l, v, add) =>
    mutate(async () => {
      if (live)
        await api(
          "/playlist/" + (add ? "add" : "remove") + "/" + v._id + "/" + l._id,
          "PATCH"
        );
      else
        setDemo((d) => ({
          ...d,
          lists: d.lists.map((x) =>
            x._id !== l._id
              ? x
              : {
                  ...x,
                  videoIds: add
                    ? [v._id, ...x.videoIds]
                    : x.videoIds.filter((i) => i !== v._id),
                }
          ),
        }));
      toast(add ? "Saved to playlist" : "Removed from playlist");
    });
  function manageList(list, remove) {
    open({
      kind: remove ? "Delete playlist" : "Edit playlist",
      list,
      message: remove
        ? "Delete “" + list.name + "”? Your videos will be kept."
        : "",
      action: async (values) => {
        if (live)
          await api(
            "/playlist/" + id,
            remove ? "DELETE" : "PATCH",
            remove ? undefined : values
          );
        else
          setDemo((d) => ({
            ...d,
            lists: remove
              ? d.lists.filter((l) => l._id !== id)
              : d.lists.map((l) => (l._id === id ? { ...l, ...values } : l)),
          }));
        invalidate();
        if (remove) go("playlists");
      },
    });
  }
  const [liked, setLiked] = useState({});
  const likedItem = (item) => {
    const active = live
      ? item.videoFile
        ? (liked[item._id] ?? item.isLiked)
        : item.isLiked
      : demo.likes.includes(item._id);
    return {
      ...item,
      isLiked: active,
      likesCount:
        (item.likesCount || 0) + Number(!!active) - Number(!!item.isLiked),
    };
  };
  const like = (type, item) =>
    mutate(async () => {
      if (live) {
        const result = await api(
          "/likes/toggle/" + type + "/" + item._id,
          "POST"
        );
        setLiked((s) => ({ ...s, [item._id]: result.isLiked }));
      } else
        setDemo((d) => ({
          ...d,
          likes: d.likes.includes(item._id)
            ? d.likes.filter((i) => i !== item._id)
            : [item._id, ...d.likes],
        }));
    });
  async function write(content, comment = false, item = null, remove = false) {
    if (!remove && !content.trim()) throw Error("Please enter some text.");
    if (live) {
      const path = comment
        ? "/comments/" + (item ? "c/" + item._id : id)
        : "/tweets" + (item ? "/" + item._id : "");
      await api(
        path,
        remove ? "DELETE" : item ? "PATCH" : "POST",
        remove ? undefined : { content }
      );
    } else {
      const next = {
        _id: makeId(),
        owner: guest,
        content,
        createdAt: new Date().toISOString(),
      };
      const update = (items) =>
        remove
          ? items.filter((x) => x._id !== item._id)
          : item
            ? items.map((x) => (x._id === item._id ? { ...x, content } : x))
            : [next, ...items];
      setDemo((d) =>
        comment
          ? {
              ...d,
              comments: { ...d.comments, [id]: update(d.comments[id] || []) },
            }
          : { ...d, posts: update(d.posts) }
      );
    }
    if (comment && !item) setCommentPage(1);
    invalidate();
  }
  function feed(items, comments = false, compose = true) {
    const type = comments ? "comment" : "post";
    return (
      <TextFeed
        items={items.map(likedItem)}
        me={me}
        comments={comments}
        submit={
          compose
            ? async (text) => {
                try {
                  await write(text, comments);
                  return true;
                } catch (e) {
                  toast(e.message);
                  return false;
                }
              }
            : null
        }
        like={(item) => like(comments ? "c" : "t", item)}
        edit={(item) =>
          open({
            kind: "Edit " + type,
            text: item.content,
            action: (values) => write(values.content, comments, item),
          })
        }
        remove={(item) =>
          open({
            kind: "Delete " + type,
            message: "This will permanently remove your " + type + ".",
            action: () => write("", comments, item, true),
          })
        }
      />
    );
  }
  async function upload(form, v) {
    if (live)
      await api("/videos" + (v ? "/" + v._id : ""), v ? "PATCH" : "POST", form);
    else {
      const { title, description, videoFile, thumbnail } =
        Object.fromEntries(form);
      const next = {
        title,
        description,
        thumbnail: URL.createObjectURL(thumbnail),
      };
      if (v)
        setPreviews((items) =>
          items.map((x) => (x._id === v._id ? { ...x, ...next } : x))
        );
      else {
        const src = URL.createObjectURL(videoFile);
        const duration = await new Promise((resolve, reject) => {
          const el = document.createElement("video");
          el.preload = "metadata";
          el.onloadedmetadata = () => resolve(el.duration);
          el.onerror = () => {
            URL.revokeObjectURL(src);
            reject(Error("Choose a playable video file."));
          };
          el.src = src;
        });
        setPreviews((items) => [
          {
            ...next,
            _id: makeId(),
            videoFile: src,
            duration,
            owner: guest,
            createdAt: new Date().toISOString(),
          },
          ...items,
        ]);
      }
    }
    invalidate();
    go("studio");
    toast(v ? "Changes saved" : "Video added to drafts");
  }
  async function updateVideo(v, remove = false) {
    if (live)
      await api(
        (remove ? "/videos/" : "/videos/toggle/publish/") + v._id,
        remove ? "DELETE" : "PATCH"
      );
    else
      setPreviews((items) =>
        remove
          ? items.filter((x) => x._id !== v._id)
          : items.map((x) =>
              x._id === v._id ? { ...x, isPublished: !x.isPublished } : x
            )
      );
    if (remove) setSaved((items) => items.filter((x) => x._id !== v._id));
  }
  const more = (v) => open({ kind: "Video options", video: v });
  const retry = (
    <button className="secondary" onClick={() => location.reload()}>
      Retry
    </button>
  );
  function pager(n, set, more) {
    return (
      (n > 1 || more) && (
        <div className="row pager">
          <button
            className="secondary"
            disabled={n === 1}
            onClick={() => {
              set(n - 1);
              scrollTo(0, 0);
            }}
          >
            Previous
          </button>
          {n}
          <button
            className="secondary"
            disabled={!more}
            onClick={() => {
              set(n + 1);
              scrollTo(0, 0);
            }}
          >
            Next
          </button>
        </div>
      )
    );
  }
  function content() {
    if (!routes[page] && !["watch", "search", "channel", "list"].includes(page))
      return (
        <Empty title="Page not found">
          <a href="#home" className="primary">
            Back to home
          </a>
        </Empty>
      );
    const failure = error || watch.error || accountError;
    if (failure)
      return (
        <Empty title={failure.message}>
          <div className="row">
            {retry}
            <a href="#home" className="primary">
              Home
            </a>
          </div>
        </Empty>
      );
    if (!data && page !== "watch") return <Loading />;
    if (page === "watch") {
      if (!watch.data) return <Loading />;
      const v = likedItem(watch.data),
        u = ownerOf(v);
      return (
        <div className="watch">
          <section>
            <video
              key={id}
              controls
              autoPlay
              playsInline
              poster={url(v.thumbnail)}
              src={url(v.videoFile)}
              onError={() =>
                toast("Playback failed. Try opening the source below.")
              }
            />
            <h2>{v.title}</h2>
            <div className="row between wrap">
              <a href={"#channel/" + u._id} className="row">
                <Avatar user={u} />
                <strong>{nameOf(u)}</strong>
              </a>
              {subscribe(u)}
              <div className="row wrap tools">
                <button
                  className={"secondary " + (v.isLiked ? "accent" : "")}
                  onClick={() => like("v", v)}
                  aria-label={v.isLiked ? "Unlike video" : "Like video"}
                >
                  <Heart fill={v.isLiked ? "currentColor" : "none"} />
                  {num(v.likesCount)}
                </button>
                <button
                  className="secondary"
                  onClick={() => open({ kind: "Save to playlist", video: v })}
                >
                  <ListVideo />
                  Save
                </button>
                {!previews.some((x) => x._id === id) && (
                  <Share id={id} toast={toast} />
                )}
                <Icon title="More options" onClick={() => more(v)}>
                  <Ellipsis />
                </Icon>
              </div>
            </div>
            <div className="description">
              <strong>
                {num(v.views)} views · {ago(v.createdAt)}
              </strong>
              <p>{v.description}</p>
              {!live && !v.videoFile.startsWith("blob:") && (
                <a href={v.videoFile} target="_blank" rel="noreferrer">
                  Open sample clip on Pexels ↗
                </a>
              )}
            </div>
            {data && (
              <>
                <h3>Comments · {data.total ?? data.comments.length}</h3>
                {feed(data.comments, true)}
                {pager(commentPage, setCommentPage, data.more)}
              </>
            )}
          </section>
          <aside>
            <h2>Up next</h2>
            {data?.videos.slice(0, 5).map((x) => (
              <Card v={x} key={x._id} more={more} />
            ))}
          </aside>
        </div>
      );
    }
    if (page === "community")
      return (
        <div className="narrow">
          <h2>Community</h2>
          {feed(data.posts)}
        </div>
      );
    if (page === "playlists")
      return (
        <div className="narrow">
          <div className="row between">
            <h2>Playlists</h2>
            <button
              className="primary"
              onClick={() => open({ kind: "New playlist" })}
            >
              <Plus />
              New playlist
            </button>
          </div>
          {!lists.length && (
            <Empty title="No playlists yet">
              Create a playlist to collect your favourite videos.
            </Empty>
          )}
          {lists.map((l) => (
            <a className="line" key={l._id} href={"#list/" + l._id}>
              <ListVideo />
              <div>
                <h3>{l.name}</h3>
                <small>{l.videoIds?.length ?? l.totalVideos} videos</small>
              </div>
              <ChevronRight />
            </a>
          ))}
        </div>
      );
    if (page === "studio")
      return (
        <>
          <div className="row between">
            <h2>Your videos</h2>
            <button
              className="primary"
              onClick={() => open({ kind: "Upload video" })}
            >
              <Upload />
              Upload video
            </button>
          </div>
          {data.stats ? (
            <div className="stats">
              {Object.entries(data.stats).map(([k, n]) => (
                <div key={k}>
                  {k.slice(5)}
                  <h2>{num(n)}</h2>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">
              Guest previews are only available in this tab until you reload.
            </p>
          )}
          {!data.videos.length && (
            <Empty title="No uploads yet">
              Upload a video to create your first draft.
            </Empty>
          )}
          {data.videos.map((v) => (
            <div className="line wrap" key={v._id}>
              <a href={"#watch/" + v._id}>
                <img src={url(v.thumbnail)} alt={v.title} />
              </a>
              <div>
                <h3>{v.title}</h3>
                <small>
                  {v.isPublished ? "Published" : "Draft"} · {num(v.views)} views
                </small>
              </div>
              <section className="row">
                <button
                  className="secondary"
                  onClick={() => mutate(() => updateVideo(v))}
                >
                  {v.isPublished
                    ? "Unpublish"
                    : live
                      ? "Publish"
                      : "Publish locally"}
                </button>
                <Icon
                  title="Edit video"
                  onClick={() => open({ kind: "Edit video", video: v })}
                >
                  <Pencil />
                </Icon>
                <Icon
                  title="Delete video"
                  onClick={() =>
                    open({
                      kind: "Delete video",
                      message: "Permanently delete “" + v.title + "”?",
                      action: async () => {
                        await updateVideo(v, true);
                        invalidate();
                      },
                    })
                  }
                >
                  <Trash2 />
                </Icon>
              </section>
            </div>
          ))}
        </>
      );
    const profile = data.profile,
      l = data.list;
    const showHero =
      page === "home" &&
      pageNum === 1 &&
      sort === "Default" &&
      category === "All";
    const featured = live
      ? data.videos.slice(0, 4)
      : [samples[0], samples[3], samples[4], samples[5]];
    const options = live
      ? ["All", "Travel", "Music", "Tech", "Sports", "Nature", "Design"].filter(
          (x) =>
            x === "All" ||
            data.videos.some((v) =>
              (v.title + " " + v.description)
                .toLowerCase()
                .includes(x.toLowerCase())
            ) ||
            x === category
        )
      : ["All", "Travel", "Music", "Tech", "Sports", "Nature", "Design"];
    return (
      <>
        {showHero && featured.length > 0 && (
          <Hero videos={featured} save={save} saved={savedIds} />
        )}
        {page !== "home" && routes[page] && <h2>{routes[page]}</h2>}
        {page === "search" && <h2>Results for “{query}”</h2>}
        {page === "subscriptions" && (
          <div className="row scroll following">
            {subs.map((u) => (
              <a
                href={"#channel/" + u._id}
                className="row secondary"
                key={u._id}
              >
                <Avatar user={u} />
                {nameOf(u)}
              </a>
            ))}
          </div>
        )}
        {profile && (
          <>
            <div className="row channel">
              <Avatar user={profile} />
              <div>
                <h2>{nameOf(profile)}</h2>
                <small>
                  @{profile.username} · {num(profile.subscribersCount)}{" "}
                  subscribers
                </small>
              </div>
              {subscribe(profile)}
            </div>
            <div className="row filters">
              {["Videos", "Posts"].map((t) => (
                <button
                  key={t}
                  className={"chip " + (t === tab ? "chosen" : "")}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </>
        )}
        {l && (
          <>
            <div className="row">
              <h2>{l.name}</h2>
              <Icon title="Edit playlist" onClick={() => manageList(l, false)}>
                <Pencil />
              </Icon>
              <Icon title="Delete playlist" onClick={() => manageList(l, true)}>
                <Trash2 />
              </Icon>
            </div>
            <p>{l.description}</p>
          </>
        )}
        {["home", "trending", "search"].includes(page) && (
          <Filters
            options={page === "search" ? ["All"] : options}
            category={category}
            setCategory={(c) => {
              setCategory(c);
              setPageNum(1);
            }}
            sort={sort}
            setSort={(s) => {
              setSort(s);
              setPageNum(1);
            }}
          />
        )}
        {profile && tab === "Posts" ? (
          feed(data.posts, false, me._id === id)
        ) : (
          <>
            <VideoGrid
              videos={data.videos}
              more={
                l
                  ? (v) =>
                      open({
                        kind: "Remove video",
                        message: "Remove “" + v.title + "” from this playlist?",
                        action: () => toggleList(l, v, false),
                      })
                  : more
              }
              empty={
                page === "search"
                  ? "No matches found"
                  : page === "subscriptions"
                    ? "No new videos from subscriptions"
                    : "No videos yet"
              }
            >
              {page === "home" ? (
                <button
                  className="primary"
                  onClick={() => open({ kind: "Upload video" })}
                >
                  Upload a video
                </button>
              ) : (
                <a href="#home" className="secondary">
                  Browse home
                </a>
              )}
            </VideoGrid>
            {pager(pageNum, setPageNum, data.more)}
          </>
        )}
      </>
    );
  }
  function nav(items) {
    return items.map(([key, name, Symbol]) => (
      <a
        key={key}
        href={"#" + key}
        onClick={() => {
          setDrawer(false);
          window.scrollTo(0, 0);
        }}
        className={page === key ? "active" : ""}
        aria-current={page === key ? "page" : undefined}
        title={name}
      >
        <Symbol />
        <span>{name}</span>
      </a>
    ));
  }
  return (
    <div
      className={
        "shell " + (small ? "compact " : "") + (drawer ? "drawer" : "")
      }
    >
      <header className={scrolled ? "scrolled" : ""}>
        <div className="brand row">
          <Icon
            title="Toggle navigation"
            onClick={() =>
              window.innerWidth <= 900 ? setDrawer(!drawer) : setSmall(!small)
            }
          >
            <Menu />
          </Icon>
          <a
            href="#home"
            className="row"
            aria-label="Nexus"
            onClick={() => {
              setDrawer(false);
              window.scrollTo(0, 0);
            }}
          >
            <img src="./nexus.svg" alt="" />
            <span className="wordmark" aria-hidden="true">
              exus
            </span>
          </a>
        </div>
        <div className="bar row">
          <form
            className="search row"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (search.trim()) {
                go("search/" + encodeURIComponent(search.trim()));
                searchRef.current.blur();
              }
            }}
          >
            <Search size={19} />
            <input
              type="search"
              ref={searchRef}
              maxLength={100}
              placeholder="Search videos and creators"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search videos and creators"
            />
            <kbd>
              {/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K"}
            </kbd>
          </form>
          <div className="actions row">
            <button
              className="primary create"
              aria-label="Create"
              onClick={() => open({ kind: "Create" })}
            >
              <Plus size={19} />
              <span>Create</span>
            </button>
            <Icon
              title={dark ? "Light mode" : "Dark mode"}
              onClick={changeTheme}
            >
              {dark ? <Sun /> : <Moon />}
            </Icon>
            {live ? (
              <button
                aria-label="Account"
                className="row user"
                onClick={() => account("Account")}
              >
                <Avatar user={me} />
                <ChevronDown size={15} />
              </button>
            ) : origin ? (
              <button
                className="secondary"
                onClick={() => open({ kind: "Sign in" })}
              >
                Sign in
              </button>
            ) : (
              <Icon
                title="Guest account"
                onClick={() => account("Account")}
                className="row guestAccount"
              >
                <span>Guest demo</span>
                <span className="guest">
                  <UserRound size={20} />
                </span>
              </Icon>
            )}
          </div>
        </div>
      </header>
      {drawer && (
        <button
          aria-label="Close navigation"
          className="shade"
          onClick={() => setDrawer(false)}
        />
      )}
      <nav aria-label="Navigation">
        <section>{nav(menu)}</section>
        <section>
          <h4>Library</h4>
          {nav(library)}
        </section>
        {!!recommended.length && (
          <section className="people">
            <h4>{live ? "Following" : "Creators"}</h4>
            {recommended.slice(0, 5).map((u) => (
              <a
                key={u._id}
                href={"#channel/" + u._id}
                title={nameOf(u)}
                onClick={() => setDrawer(false)}
                className={page === "channel" && id === u._id ? "active" : ""}
              >
                <Avatar user={u} />
                <span>{nameOf(u)}</span>
              </a>
            ))}
          </section>
        )}
        <section className="footer">
          <button title="Settings" onClick={() => account("Settings")}>
            <Settings />
            <span>Settings</span>
          </button>
          {!live && (
            <button className="demo" onClick={() => account("Account")}>
              <span>Guest demo</span>
            </button>
          )}
        </section>
      </nav>
      <main>
        <div className="inner">{content()}</div>
      </main>
      <div className="mobileNav">{nav(menu)}</div>
      {dialog && (
        <Forms
          key={dialog.kind}
          dialog={dialog}
          open={open}
          me={me}
          live={live}
          authorized={authorized}
          toast={toast}
          saved={savedIds}
          save={save}
          lists={lists}
          addList={addList}
          toggleList={toggleList}
          upload={upload}
          post={async (text) => {
            await write(text);
            go("community");
          }}
          updateProfile={async (values) => {
            updateMe(await api("/users/update-account", "PATCH", values));
            invalidate();
          }}
          logout={async () => {
            try {
              await api("/users/logout", "POST");
            } catch {}
            session();
            authorized(null);
          }}
        />
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
