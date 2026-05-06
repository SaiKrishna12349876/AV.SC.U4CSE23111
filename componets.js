"use client";
import * as React from "react";
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import { Roboto } from "next/font/google";

const roboto = Roboto({ subsets: ["latin"], weight: ["300", "400", "500", "700"] });

const theme = createTheme({
  palette: {
    mode: "light",
    primary:   { main: "#1565C0" },
    secondary: { main: "#FF6F00" },
    background: { default: "#F0F4FF", paper: "#FFFFFF" },
    success:   { main: "#2E7D32" },
    warning:   { main: "#E65100" },
    info:      { main: "#0277BD" },
  },
  typography: {
    fontFamily: roboto.style.fontFamily,
    h4: { fontWeight: 700 },
    h6: { fontWeight: 600 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiCard: {
      styleOverrides: {
        root: { boxShadow: "0 2px 12px rgba(0,0,0,0.08)" },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, fontSize: "0.75rem" },
      },
    },
  },
});

export default function ThemeRegistry({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}

"use client";
import {
  Card, CardContent, Typography, Chip, Box, IconButton, Tooltip,
} from "@mui/material";
import WorkIcon from "@mui/icons-material/Work";
import SchoolIcon from "@mui/icons-material/School";
import EventIcon from "@mui/icons-material/Event";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import StarIcon from "@mui/icons-material/Star";
import { Notification } from "@/types/notification";

const TYPE_CONFIG = {
  Placement: { color: "warning" as const, icon: <WorkIcon fontSize="small" />, bg: "#FFF3E0" },
  Result:    { color: "success" as const, icon: <SchoolIcon fontSize="small" />, bg: "#E8F5E9" },
  Event:     { color: "info"    as const, icon: <EventIcon fontSize="small" />,  bg: "#E3F2FD" },
};

interface Props {
  notification: Notification;
  isRead: boolean;
  onMarkRead: (id: string) => void;
  showScore?: boolean;
}

export default function NotificationCard({ notification, isRead, onMarkRead, showScore }: Props) {
  const cfg = TYPE_CONFIG[notification.Type] ?? TYPE_CONFIG.Event;

  const formattedTime = new Date(notification.Timestamp).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <Card
      onClick={() => !isRead && onMarkRead(notification.ID)}
      sx={{
        mb: 1.5,
        borderLeft: `4px solid`,
        borderLeftColor: isRead ? "grey.300" : `${cfg.color}.main`,
        bgcolor: isRead ? "grey.50" : cfg.bg,
        opacity: isRead ? 0.75 : 1,
        cursor: isRead ? "default" : "pointer",
        transition: "all 0.2s ease",
        "&:hover": { boxShadow: isRead ? 1 : 4 },
      }}
    >
      <CardContent sx={{ py: 1.5, "&:last-child": { pb: 1.5 } }}>
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
          {/* Icon */}
          <Box
            sx={{
              p: 0.75,
              borderRadius: "50%",
              bgcolor: `${cfg.color}.main`,
              color: "white",
              display: "flex",
              alignItems: "center",
              flexShrink: 0,
              mt: 0.25,
            }}
          >
            {cfg.icon}
          </Box>

          {/* Content */}
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 0.5 }}>
              <Chip
                label={notification.Type}
                color={cfg.color}
                size="small"
                icon={cfg.icon}
                sx={{ height: 22 }}
              />
              {!isRead && (
                <Chip label="NEW" color="error" size="small" sx={{ height: 20, fontSize: "0.65rem" }} />
              )}
              {showScore && notification.priority_score !== undefined && (
                <Chip
                  icon={<StarIcon sx={{ fontSize: "0.8rem !important" }} />}
                  label={`Score: ${notification.priority_score.toFixed(2)}`}
                  color="secondary"
                  size="small"
                  variant="outlined"
                  sx={{ height: 22 }}
                />
              )}
            </Box>

            <Typography
              variant="body2"
              sx={{
                fontWeight: isRead ? 400 : 600,
                color: isRead ? "text.secondary" : "text.primary",
                wordBreak: "break-word",
              }}
            >
              {notification.Message}
            </Typography>

            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25, display: "block" }}>
              {formattedTime}
            </Typography>
          </Box>

          {/* Action */}
          {!isRead && (
            <Tooltip title="Mark as read">
              <IconButton
                size="small"
                onClick={(e) => { e.stopPropagation(); onMarkRead(notification.ID); }}
                sx={{ color: "text.secondary", "&:hover": { color: "primary.main" } }}
              >
                <MarkEmailReadIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}