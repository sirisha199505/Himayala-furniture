"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMounted } from "@/lib/use-mounted";
import { useCustomer } from "@/store/customer";

// For pages that need a signed-in shopper. Returns the customer once the
// persisted session has loaded, or sends the visitor to sign in and back.
export function useRequireCustomer() {
  const mounted = useMounted();
  const router = useRouter();
  const pathname = usePathname();
  const { token, customer } = useCustomer();

  React.useEffect(() => {
    if (mounted && !token) router.replace(`/account/login?next=${encodeURIComponent(pathname)}`);
  }, [mounted, token, pathname, router]);

  return mounted && token ? customer : null;
}
