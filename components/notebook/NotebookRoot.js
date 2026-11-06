"use client";

import { useEffect, useState } from "react";
import Notebook from "./Notebook";
import { getSupabase, signInWithGoogle, signOut } from "@/lib/supabase/client";
import { authEnabled } from "@/lib/supabase/config";
import { localStore, cloudStore } from "@/lib/noteStore";
import styles from "./Notebook.module.css";

function toUser(u) {
  const meta = u.user_metadata ?? {};
  return {
    id: u.id,
    email: u.email,
    name: meta.full_name || meta.name || u.email,
    avatar: meta.avatar_url || meta.picture || null,
  };
}

// Works out who's here (guest or signed in), picks where their notes live,
// loads them, then hands off to the notebook.
export default function NotebookRoot() {
  const [state, setState] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const supabase = getSupabase();

    async function start(session) {
      try {
        const store = session ? cloudStore(supabase, session.user.id) : localStore();
        const notes = await store.load();
        if (!cancelled) setState({ status: "ready", store, notes, user: session ? toUser(session.user) : null });
      } catch (err) {
        console.error("[notes] load failed:", err.message);
        if (!cancelled) setState({ status: "error" });
      }
    }

    if (!supabase) {
      start(null);
      return () => {
        cancelled = true;
      };
    }

    supabase.auth.getSession().then(({ data }) => start(data.session));
    // Signing in comes back through a full page load; signing out doesn't.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.reload();
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [attempt]);

  if (state.status === "loading") return <div className={styles.loading} aria-label="Loading notes" />;

  if (state.status === "error") {
    return (
      <div className={styles.loadError} role="alert">
        <p>Couldn&apos;t load your notes.</p>
        <button
          onClick={() => {
            setState({ status: "loading" });
            setAttempt((a) => a + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <Notebook
      key={state.user?.id ?? "guest"}
      initialNotes={state.notes}
      store={state.store}
      account={{ enabled: authEnabled, user: state.user, signIn: signInWithGoogle, signOut }}
    />
  );
}
