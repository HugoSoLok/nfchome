import "./style.css";
import { createApp } from "./app";
import { createFirebaseServices } from "./firebase";

const root = document.getElementById("app")!;

try {
  const { auth, store } = createFirebaseServices();
  createApp(root, auth, store, {
    origin: location.origin,
    basePath: import.meta.env.BASE_URL,
    navigate: (hash) => {
      location.hash = hash;
    },
    getHash: () => location.hash,
  }).start();
} catch (e) {
  const p = document.createElement("p");
  p.setAttribute("role", "alert");
  p.textContent = e instanceof Error ? e.message : "The app could not start.";
  root.replaceChildren(p);
}
