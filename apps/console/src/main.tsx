import "./styles/globals.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { dismissBrandSplash } from "@turftap/ui";

import { createApp } from "./router";

const { router, queryClient } = createApp();

const stopWatching = router.subscribe("onRendered", () => {
  stopWatching();
  void dismissBrandSplash();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
