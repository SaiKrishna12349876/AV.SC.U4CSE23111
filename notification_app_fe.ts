{
  "name": "notification_app_fe",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "14.2.3",
    "react": "^18",
    "react-dom": "^18",
    "@mui/material": "^5.15.20",
    "@mui/icons-material": "^5.15.20",
    "@emotion/react": "^11.11.4",
    "@emotion/styled": "^11.11.5"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "typescript": "^5"
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {};
module.exports = nextConfig;

{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
// types/notification.ts
export interface Notification {
  ID: string;
  Type: "Placement" | "Result" | "Event";
  Message: string;
  Timestamp: string;
  // client-side only
  read?: boolean;
  priority_score?: number;
}

export type NotificationFilter = "All" | "Placement" | "Result" | "Event";

// lib/api.ts
import { Notification } from "@/types/notification";

const BASE_URL = "http://20.207.122.201/evaluation-service/notifications";

export interface FetchParams {
  limit?: number;
  page?: number;
  notification_type?: string;
}

export async function fetchNotifications(params: FetchParams = {}): Promise<Notification[]> {
  const url = new URL(BASE_URL);
  if (params.limit)             url.searchParams.set("limit",             String(params.limit));
  if (params.page)              url.searchParams.set("page",              String(params.page));
  if (params.notification_type) url.searchParams.set("notification_type", params.notification_type);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  return data.notifications ?? [];
}

// ── Priority scoring (mirrors backend logic) ──────────────────────────────
const TYPE_WEIGHT: Record<string, number> = { Placement: 3, Result: 2, Event: 1 };

export function scoreNotifications(notifications: Notification[]): Notification[] {
  if (!notifications.length) return [];

  const timestamps = notifications.map((n) => new Date(n.Timestamp).getTime());
  const minTs = Math.min(...timestamps);
  const maxTs = Math.max(...timestamps);
  const span  = maxTs - minTs || 1;

  return notifications.map((n, i) => {
    const recency = (timestamps[i] - minTs) / span;
    return {
      ...n,
      priority_score: (TYPE_WEIGHT[n.Type] ?? 0) + recency,
    };
  });
}

export function getTopN(notifications: Notification[], n: number): Notification[] {
  return scoreNotifications(notifications)
    .sort((a, b) => (b.priority_score ?? 0) - (a.priority_score ?? 0))
    .slice(0, n);
}

"use client";
// context/ReadContext.tsx
import React, { createContext, useContext, useState, useCallback } from "react";

interface ReadContextValue {
  readIds: Set<string>;
  markRead: (id: string) => void;
  markAllRead: (ids: string[]) => void;
  isRead: (id: string) => boolean;
}

const ReadContext = createContext<ReadContextValue>({
  readIds: new Set(),
  markRead: () => {},
  markAllRead: () => {},
  isRead: () => false,
});

export function ReadProvider({ children }: { children: React.ReactNode }) {
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => new Set([...prev, id]));
  }, []);

  const markAllRead = useCallback((ids: string[]) => {
    setReadIds((prev) => new Set([...prev, ...ids]));
  }, []);

  const isRead = useCallback(
    (id: string) => readIds.has(id),
    [readIds]
  );

  return (
    <ReadContext.Provider value={{ readIds, markRead, markAllRead, isRead }}>
      {children}
    </ReadContext.Provider>
  );
}

export const useRead = () => useContext(ReadContext);
