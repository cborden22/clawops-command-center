import { useEffect } from "react";
import { useNavigate } from "@/lib/router-compat";

/**
 * Sends the visitor to another page once. Unlike rendering a navigation element
 * directly, re-rendering this while the move is still in progress does not start
 * it again, so pages that re-render on every location change cannot loop.
 */
export function Redirect({ to, replace = true }: { to: string; replace?: boolean }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to, { replace });
  }, [navigate, to, replace]);
  return null;
}
