import { dehydrate, hydrate, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    // TanStack Router's serializable type cannot express React Query's unknown query keys.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dehydrate: () => dehydrate(queryClient) as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    hydrate: (state) => hydrate(queryClient, state as any),
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
