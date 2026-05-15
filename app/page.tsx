import { Suspense } from "react";
import PebloNotesApp from "@/components/peblo/PebloNotesApp";

function Loading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Inter, sans-serif",
        background: "#f8f7ff",
        color: "#1e1b4b",
      }}
    >
      Loading…
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <PebloNotesApp />
    </Suspense>
  );
}
