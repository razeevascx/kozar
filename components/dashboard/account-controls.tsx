"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import styles from "./toolbar-controls.module.css";

export function AccountMenu() {
  return (
    <UserButton
      appearance={{ elements: { userButtonTrigger: styles.avatar } }}
    />
  );
}

export function WorkspaceIdentity() {
  const { user, isLoaded } = useUser();
  const name =
    user?.fullName || user?.username || (isLoaded ? "My account" : "Loading…");
  return (
    <div className="min-w-0 flex-1 space-y-0.5">
      <p className="truncate text-sm font-semibold" title={name}>
        {name}
      </p>
      <span className="block text-xs text-muted-foreground">
        Personal workspace
      </span>
    </div>
  );
}
