import React, { useState } from "react";
import {
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  ListItemText,
  Tooltip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Button,
  TextField,
  Stack,
} from "@mui/material";
import { useAuth } from "../../application/auth/authContext";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthError } from "../../infra/auth/idp";

const AuthMenu = () => {
  const { isAuthenticated, username, login, register, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const minPasswordLength = 8;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const formatAuthError = (err: unknown, mode: "login" | "register") => {
    if (err instanceof AuthError) {
      const validationError = err.validationErrors[0];
      const loc = validationError?.loc;
      const field = loc?.[loc.length - 1];

      if (
        err.status === 422 &&
        validationError?.type === "string_too_short" &&
        field === "password"
      ) {
        return t("auth.passwordTooShort", {
          min: validationError.ctx?.min_length ?? 8,
        });
      }

      if (err.status === 422 && validationError?.msg) {
        return validationError.msg;
      }

      if (err.status === 409 && mode === "register") {
        return t("auth.emailExists");
      }
    }

    return t(mode === "register" ? "auth.registerFailed" : "auth.loginFailed");
  };

  const handleOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  const submitAuth = async (mode: "login" | "register") => {
    setError(null);
    const normalizedEmail = email.trim();

    if (mode === "register" && !normalizedEmail) {
      setError(t("auth.emailRequired"));
      return;
    }

    if (mode === "register" && !emailPattern.test(normalizedEmail)) {
      setError(t("auth.invalidEmail"));
      return;
    }

    if (mode === "register" && password.length < minPasswordLength) {
      setError(t("auth.passwordTooShort", { min: minPasswordLength }));
      return;
    }

    try {
      if (mode === "login") {
        await login(normalizedEmail, password);
      } else {
        await register(normalizedEmail, password);
      }
      setAuthOpen(false);
      setPassword("");
    } catch (err) {
      setError(formatAuthError(err, mode));
    }
  };

  if (!isAuthenticated) {
    return (
      <>
        <button
          onClick={() => setAuthOpen(true)}
          style={{
            color: "white",
            background: "none",
            border: "none",
            cursor: "pointer",
          }}
        >
          {t("login")}
        </button>
        <Dialog open={authOpen} onClose={() => setAuthOpen(false)} fullWidth maxWidth="xs">
          <DialogTitle>{t("auth.title")}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label={t("auth.email")}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                autoComplete="email"
              />
              <TextField
                label={t("auth.password")}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
              {error && <span style={{ color: "crimson" }}>{error}</span>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => submitAuth("register")}>{t("auth.register")}</Button>
            <Button variant="contained" onClick={() => submitAuth("login")}>
              {t("login")}
            </Button>
          </DialogActions>
        </Dialog>
      </>
    );
  }

  return (
    <>
      <Tooltip title={t("account")}>
        <IconButton color="inherit" onClick={handleOpen}>
          <Avatar>{username?.[0].toUpperCase()}</Avatar>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <MenuItem disabled>
          <ListItemText primary={username} />
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose();
            navigate("/applications");
          }}
        >
          {t("myApplications")}
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose();
            logout();
          }}
        >
          {t("logout")}
        </MenuItem>
      </Menu>
    </>
  );
};

export default AuthMenu;
