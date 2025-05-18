import React, { useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import axios from "axios";
import styles from "./FriendSidebar.module.css";

export default function FriendSidebar({ sessionId }) {
  const [activeTab, setActiveTab] = useState("friends");
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const navigate=useNavigate();
useEffect(() => {
  const fetchSearchResults = async () => {
    if (activeTab !== "add" || searchQuery.trim() === "") {
      setSearchResults([]);
      return;
    }

    try {
      const res = await axios.get("/api/search_users", {
        params: {
          query: searchQuery,
          session_id: sessionId,
        },
      });
      setSearchResults(res.data);
    } catch (err) {
      console.error("Error fetching users:", err);
      setSearchResults([]);
    }
  };

  const delayDebounce = setTimeout(() => {
    fetchSearchResults();
  }, 300); // Debounce input by 300ms

  return () => clearTimeout(delayDebounce);
}, [searchQuery, activeTab, sessionId]);

useEffect(() => {
  if (!sessionId) return;

  const fetchData = async () => {
    try {
      if (activeTab === "friends" || activeTab === "requests") {
        const requestsRes = await axios.get(`/api/friend_requests?session_id=${sessionId}`);
        setIncoming(requestsRes.data.incoming);
        setOutgoing(requestsRes.data.outgoing);
      }

      if (activeTab === "friends") {
        const friendsRes = await axios.get(`/api/friends?session_id=${sessionId}`);
        setFriends(friendsRes.data.friends);
      }
    } catch (err) {
      console.error("Error refreshing tab data:", err);
    }
  };

  fetchData();
}, [activeTab, sessionId]);


const handleAccept = async (fromUserId) => {
  try {
    await axios.post("/api/respond_friend_request", {
      session_id: sessionId,
      from_user_id: fromUserId,
      action: "accept",
    });
    await fetchFriendRequests();
  } catch (err) {
    console.error("Error accepting request:", err);
  }
};

const handleCancel = async (toUserId) => {
  try {
    await axios.post("/api/cancel_friend_request", {
      session_id: sessionId,
      to_user_id: toUserId,
    });
    await fetchFriendRequests();
  } catch (err) {
    console.error("Error cancelling request:", err);
  }
};
const handleJoinFriendLobby = async (friendId) => {
  try {
    const res = await axios.get(`/api/get_active_instance?user_id=${friendId}`);
    const instanceId = res.data.instance_id;

    if (instanceId) {
      // Redirect or open in new tab
      navigate(`/join/${instanceId}`, '_blank');
    }
  } catch (err) {
    alert("This friend isn't hosting or playing in a lobby right now.");
    console.error("Failed to join friend's lobby:", err);
  }
};


const renderUserCard = (user) => {
  const alreadyOutgoing = outgoing.some((req) => req.user_id === user.user_id);

  return (
    <div key={user.user_id} className={styles.userCard}>
      <div className={styles.userInfo}>
        {activeTab === "friends" && (
          <span
            className={`${styles.statusDot} ${
              user.is_online ? styles.online : styles.offline
            }`}
            title={user.is_online ? "Online" : "Offline"}
          />
        )}
        <span className={styles.username}>{user.username}</span>
      </div>

      {activeTab === "add" && !alreadyOutgoing && (
        <button
          className={styles.addBtn}
          onClick={() => sendFriendRequest(user.user_id)}
        >
          +
        </button>
      )}

      {activeTab === "add" && alreadyOutgoing && (
        <span className={styles.pendingText}>Pending</span>
      )}

      {activeTab === "requests" && outgoing.some(o => o.user_id === user.user_id) && (
        <button
          className={styles.cancelBtn}
          onClick={() => handleCancel(user.user_id)}
        >
          Cancel
        </button>
      )}

      {activeTab === "friends" && (
        <div className={styles.actionButtons}>
          <button
            className={styles.iconBtn}
            title="View Profile"
            onClick={() => window.open('/profile/' + user.username, '_blank')}
          >
            👤
          </button>
          <button
            className={styles.iconBtn}
            title="Join Lobby"
            onClick={() => handleJoinFriendLobby(user.user_id)}
          >
            🔗
          </button>
          <button
            className={styles.iconBtnDanger}
            title="Remove Friend"
            onClick={() => handleRemoveFriend(user.user_id)}
          >
            ✖
          </button>
        </div>
      )}
    </div>
  );
};
const fetchFriendRequests = async () => {
  try {
    const res = await axios.get(`/api/friend_requests?session_id=${sessionId}`);
    setIncoming(res.data.incoming);
    setOutgoing(res.data.outgoing);
    console.log("Friend requests fetched:", res.data);
  } catch (err) {
    console.error("Error fetching friend requests:", err);
  }
};


const sendFriendRequest = async (toUserId) => {
  try {
    const res = await axios.post("/api/send_friend_request", {
      session_id: sessionId,
      to_user_id: toUserId,
    });

    // Optimistically update outgoing list
await fetchFriendRequests();

    // Remove user from search results after request
    setSearchResults((prev) =>
      prev.filter((user) => user.user_id !== toUserId)
    );

    // Optional: feedback to user
    console.log(res.data.message);
  } catch (error) {
    const msg = error.response?.data?.error || "Something went wrong";
    alert(msg);
    console.error("Friend request error:", error);
  }
};
const handleRemoveFriend = async (friendId) => {
  try {
    await axios.post("/api/remove_friend", {
      session_id: sessionId,
      friend_id: friendId,
    });
    // Refresh both friends and requests
    await fetchFriendRequests();

    const friendsRes = await axios.get(`/api/friends?session_id=${sessionId}`);
    setFriends(friendsRes.data.friends);
  } catch (err) {
    console.error("Error removing friend:", err);
  }
};

  const renderTabContent = () => {
    switch (activeTab) {
      case "friends":
  return (
    <div className={styles.scrollContainer}>
      <input
        type="text"
        placeholder="Search friends..."
        className={styles.searchInput}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
      {friends.length === 0 ? (
        <p className={styles.emptyText}>No friends yet.</p>
      ) : (
        [...friends]
          .sort((a, b) => Number(b.is_online) - Number(a.is_online))
          .map(renderUserCard)
      )}
    </div>
  );

case "add":
  return (
    <div className={styles.scrollContainer}>
      <input
        type="text"
        placeholder="Search users to add..."
        className={styles.searchInput}
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />
          {searchQuery.trim() === "" ? (
            <p className={styles.placeholderText}>Start typing to find users...</p>
          ) : searchResults.filter((user) => !friends.some(f => f.user_id === user.user_id)).length === 0 ? (
              <p className={styles.emptyText}>No users found matching your search.</p>

          ) : (
              searchResults
                  .filter((user) => !friends.some((f) => f.user_id === user.user_id))
              .map(renderUserCard)
          )}

    </div>
  );

      case "requests":
        return (
          <div className={styles.scrollContainer}>
            <p className={styles.subheader}>Incoming</p>
{incoming.length === 0 ? (
  <p className={styles.emptyText}>None</p>
) : (
incoming.map((user) => (
  <div key={user.user_id} className={styles.userCard}>
    <span className={styles.username}>{user.username}</span>
    <div className={styles.actionButtons}>
      <button
        onClick={() => handleAccept(user.user_id)}
        className={styles.addBtn}
      >
        ✔
      </button>
      <button
        onClick={() => handleCancel(user.user_id)}
        className={styles.addBtn}
      >
        ✖
      </button>
    </div>
  </div>
))
)}


<p className={styles.subheader}>Outgoing</p>
{outgoing.length === 0 ? (
  <p className={styles.emptyText}>None</p>
) : (
  outgoing.map((user) => (
    <div key={user.user_id} className={styles.userCard}>
      <span className={styles.username}>{user.username}</span>
      <button onClick={() => handleCancel(user.user_id)} className={styles.addBtn}>✖</button>
    </div>
  ))
)}

          </div>
        );
      default:
        return null;
    }
  };

return (
    <div className={styles.sidebarContainer}>
      <div className={styles.tabBarWrapper}>
        <div className={styles.tabBar}>
          <button
              className={`${styles.tabButton} ${activeTab === "friends" ? styles.active : ""}`}
              onClick={() => setActiveTab("friends")}
          >
            Friends
          </button>
          <button
              className={`${styles.tabButton} ${activeTab === "add" ? styles.active : ""}`}
              onClick={() => setActiveTab("add")}
          >
            Add
          </button>
          <button
              className={`${styles.tabButton} ${activeTab === "requests" ? styles.active : ""}`}
              onClick={() => setActiveTab("requests")}
          >
            Requests
          </button>
        </div>

        {incoming.length > 0 && (
            <span className={styles.notificationBadge}>
        {incoming.length > 99 ? "99+" : incoming.length}
      </span>
        )}
      </div>

      {renderTabContent()}
    </div>

);

}
