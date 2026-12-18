import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("admin", "routes/Admin.tsx"),
  route("checkin", "routes/checkin.tsx"),
  route("April1", "routes/April1.tsx"),
  route("april3", "routes/April3.tsx"),
] satisfies RouteConfig;
