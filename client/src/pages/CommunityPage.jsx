import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, ThumbsUp, Search, Filter, ShieldCheck, User as UserIcon } from "lucide-react";

const initialPosts = [
  { id: 1, user: "Alex Chen", badge: "Verified Reporter", time: "2h ago", content: "Major pothole reported on 4th Ave. Avoid the right lane until city works patches it.", likes: 142, comments: 12, liked: true },
  { id: 2, user: "Sarah Jenkins", badge: "Citizen", time: "5h ago", content: "The new optimized signals at Broadway are working perfectly. My commute is down by 10 mins!", likes: 89, comments: 4, liked: false },
  { id: 3, user: "System_Admin", badge: "Admin", time: "1d ago", content: "[ALER] Expected heavy traffic due to marathon this Sunday. AI routing protocols will be active.", likes: 432, comments: 55, liked: false }
];

export function CommunityPage() {
  const [posts, setPosts] = useState(initialPosts);
  const [newPost, setNewPost] = useState("");
  const [search, setSearch] = useState("");

  const handlePost = (event) => {
    event.preventDefault();
    if (!newPost.trim()) return;
    setPosts([
      {
        id: Date.now(),
        user: "Current User",
        badge: "Citizen",
        time: "Just now",
        content: newPost,
        likes: 0,
        comments: 0,
        liked: false,
      },
      ...posts,
    ]);
    setNewPost("");
  };

  const toggleLike = (id) => {
    setPosts(posts.map((post) => {
      if (post.id === id) {
        return { ...post, liked: !post.liked, likes: post.liked ? post.likes - 1 : post.likes + 1 };
      }
      return post;
    }));
  };

  const filteredPosts = posts.filter((post) => post.content.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ padding: "2rem", maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", marginBottom: "2rem" }}>
        <div>
          <h1 className="display-font" style={{ fontSize: "2rem", margin: 0 }}>Citizen Network</h1>
          <p style={{ color: "var(--text-muted)", marginTop: "0.35rem" }}>Crowdsourced intelligence and discussions.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div style={{ position: "relative" }}>
            <Search size={16} style={{ position: "absolute", left: 12, top: 12, color: "var(--text-muted)" }} />
            <input
              style={{ paddingLeft: 36, width: 240 }}
              placeholder="Search discussions..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <button className="btn-secondary" style={{ padding: "0.55rem 0.7rem" }}>
            <Filter size={16} />
          </button>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "2fr 1fr" }}>
        <div className="stack" style={{ gap: "1.5rem" }}>
          <div className="card" style={{ padding: "1.5rem" }}>
            <form onSubmit={handlePost} className="stack" style={{ gap: "1rem" }}>
              <textarea
                rows={4}
                value={newPost}
                onChange={(event) => setNewPost(event.target.value)}
                placeholder="Share a traffic update or community alert..."
              />
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button className="btn-primary" type="submit" disabled={!newPost.trim()}>
                  Post Update
                </button>
              </div>
            </form>
          </div>

          <div className="stack" style={{ gap: "1rem" }}>
            <AnimatePresence>
              {filteredPosts.map((post) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="card"
                  style={{ display: "flex", gap: "1rem" }}
                >
                  <div style={{ width: 42, height: 42, borderRadius: "50%", background: "linear-gradient(135deg, #22d3ee, #3b82f6)", display: "grid", placeItems: "center", color: "white" }}>
                    <UserIcon size={18} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                        <strong>{post.user}</strong>
                        <span style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", borderRadius: 999, border: "1px solid rgba(148,163,184,0.3)", color: "var(--text-muted)" }}>
                          {post.badge === "Verified Reporter" && <ShieldCheck size={10} style={{ marginRight: 4 }} />}
                          {post.badge}
                        </span>
                      </div>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{post.time}</span>
                    </div>
                    <p style={{ margin: "0.75rem 0", color: "var(--text-muted)" }}>{post.content}</p>
                    <div style={{ display: "flex", gap: "1.5rem" }}>
                      <button type="button" onClick={() => toggleLike(post.id)} style={{ background: "transparent", border: "none", display: "flex", alignItems: "center", gap: "0.3rem", color: post.liked ? "#ec4899" : "var(--text-muted)" }}>
                        <ThumbsUp size={16} /> {post.likes}
                      </button>
                      <button type="button" style={{ background: "transparent", border: "none", display: "flex", alignItems: "center", gap: "0.3rem", color: "var(--text-muted)" }}>
                        <MessageSquare size={16} /> {post.comments} comments
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        <div className="stack" style={{ gap: "1.5rem" }}>
          <div className="card" style={{ padding: "1.5rem" }}>
            <h3 className="display-font" style={{ marginTop: 0 }}>Trending Topics</h3>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.75rem" }}>
              <li><a href="#" style={{ color: "var(--primary)" }}>#BroadwayReroute</a></li>
              <li><a href="#" style={{ color: "var(--primary)" }}>#HighwayM4Accident</a></li>
              <li><a href="#" style={{ color: "var(--primary)" }}>#SmartSignalFeedback</a></li>
            </ul>
          </div>

          <div className="card" style={{ padding: "1.5rem", background: "linear-gradient(135deg, #0ea5e9, #22d3ee)", color: "white" }}>
            <h3 style={{ marginTop: 0 }}>Become a Verified Reporter</h3>
            <p style={{ opacity: 0.9 }}>
              Submit 10 verified road hazards to earn your badge and increase your trust score.
            </p>
            <div style={{ height: 8, borderRadius: 999, background: "rgba(0,0,0,0.25)", marginBottom: "0.5rem" }}>
              <div style={{ width: "40%", height: "100%", borderRadius: 999, background: "white" }} />
            </div>
            <p style={{ fontSize: "0.75rem", textAlign: "right", margin: 0 }}>4/10 Reports</p>
          </div>
        </div>
      </div>
    </div>
  );
}
