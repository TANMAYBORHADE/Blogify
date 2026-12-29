import { useEffect, useState } from "react";
import { authApi } from "../api/axios";

export default function Profile({ onPosts }) {
  const [profile, setProfile] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    authApi.me(controller.signal).then(setProfile).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [attempt]);

  if (failed) return <p role="alert">Could not load your profile.
    <button className="secondary-action" onClick={() => setAttempt(attempt + 1)}>Retry</button>
  </p>;
  if (!profile) return <p role="status">Loading profile…</p>;

  return (
    <section className="profile">
      <p>My profile</p>
      <h1>{profile.name}</h1>
      <p>{profile.email}</p>
      <p>Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { dateStyle: "long" })}</p>
      <dl>
        <div><dt>Published</dt><dd>{profile.published}</dd></div>
        <div><dt>Private drafts</dt><dd>{profile.drafts}</dd></div>
      </dl>
      <button className="secondary-action" onClick={onPosts}>Manage my posts →</button>
    </section>
  );
}
