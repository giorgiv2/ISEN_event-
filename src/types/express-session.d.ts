import "express-session";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    returnTo?: string;
    flash?: { success?: string; errors?: string[] };
  }
}
