import { createBrowserRouter, RouterProvider } from "react-router-dom";
import ProtectedRoute, {
  ProtectedRouteFallback,
} from "@/components/common/protected-route";
import { landingRouteLoader, protectedRouteLoader } from "@/lib/api-client";
import RegisterPage from "@/pages/register-page";
import AppLayout from "@/components/layouts/app-layout";
import TrashPage from "@/pages/trash-page";
import TodosPage from "@/pages/todos-page";
import LoginPage from "@/pages/login-page";
import { HOME_PATH } from "@/lib/constants";
import HomePage from "@/pages/home-page";
import LandingPage from "@/pages/landing-page";
import LabelPage from "@/pages/label-page";
import NotePage from "@/pages/note-page";
import FolderPage from "./pages/folder-page";
import FoldersPage from "./pages/folders-page";
import ArchivePage from "./pages/archive-page";
import PinnedPage from "./pages/pinned-page";
import CollectionsPage from "./pages/collections-page";
import CollectionPage from "./pages/collection-page";
import NotFoundPage from "./pages/not-found-page";

const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
    loader: landingRouteLoader,
    HydrateFallback: ProtectedRouteFallback,
  },
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  { path: "*", element: <NotFoundPage /> },
  {
    element: <ProtectedRoute />,
    loader: protectedRouteLoader,
    HydrateFallback: ProtectedRouteFallback,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: HOME_PATH, element: <HomePage /> },
          { path: "label/:name", element: <LabelPage /> },
          { path: "folders", element: <FoldersPage /> },
          { path: "folder/:id", element: <FolderPage /> },
          { path: "note/:id", element: <NotePage /> },
          { path: "todos", element: <TodosPage /> },
          { path: "todos/completed", element: <TodosPage completed /> },
          { path: "collections", element: <CollectionsPage /> },
          { path: "collections/note/:id", element: <CollectionPage kind="note" /> },
          { path: "collections/:id", element: <CollectionPage /> },
          { path: "trash", element: <TrashPage /> },
          { path: "archive", element: <ArchivePage /> },
          { path: "pinned", element: <PinnedPage /> },
        ],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
