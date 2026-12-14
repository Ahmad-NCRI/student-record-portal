const crypto = require("crypto");
const { getUsersCollection } = require("../config/db");
const {
  MailNotConfiguredError,
  sendVerificationCodeEmail,
} = require("../utils/mailer");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_VERIFY_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;

function getOtpTtlMs() {
  const mins = Number(process.env.OTP_EXPIRY_MINUTES || 10);
  return (Number.isFinite(mins) && mins > 0 ? mins : 10) * 60 * 1000;
}

function getAuthSecret() {
  const secret = (process.env.AUTH_SECRET || "").trim();
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured in environment variables.");
  }
  return secret;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string" || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function hashOtp(email, code) {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(`${email.toLowerCase()}:${code}`)
    .digest("hex");
}

function signToken(payload, ttlSeconds) {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" })
  ).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString(
    "base64url"
  );
  const signature = crypto
    .createHmac("sha256", getAuthSecret())
    .update(`${header}.${body}`)
    .digest("base64url");
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(`${header}.${body}`)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Ensures the configured ADMIN_EMAIL account from .env exists in UniversityDB.users.
 */
async function ensureAdminUser(usersColl) {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "";

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be configured in environment variables."
    );
  }

  const existing = await usersColl.findOne({ email: adminEmail });
  if (!existing) {
    await usersColl.insertOne({
      email: adminEmail,
      name: "Academic Administrator",
      role: "admin",
      passwordHash: hashPassword(adminPassword),
      createdAt: new Date(),
    });
  }
}

/**
 * Authenticates a portal user by email and password.
 */
async function login(req, res, next) {
  try {
    const body = req.body;
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const keepSignedIn = Boolean(body?.keepSignedIn);

    if (!EMAIL_REGEX.test(email) || !password) {
      return res.status(400).json({
        error: "Please enter a valid email address and password.",
      });
    }

    const usersColl = await getUsersCollection();
    await ensureAdminUser(usersColl);

    const user = await usersColl.findOne({ email });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        error: "Invalid email address or password.",
      });
    }

    const ttlSeconds = keepSignedIn ? 7 * 24 * 60 * 60 : 24 * 60 * 60;
    const token = signToken(
      { sub: user.email, role: user.role || "admin", type: "session" },
      ttlSeconds
    );

    return res.status(200).json({
      token,
      user: {
        email: user.email,
        name: user.name || "Academic Administrator",
        role: user.role || "admin",
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Returns the authenticated user's profile for an active session token.
 */
async function getCurrentUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const payload = verifyToken(token);

    if (!payload || payload.type !== "session" || !payload.sub) {
      return res.status(401).json({ error: "Session expired or invalid." });
    }

    const usersColl = await getUsersCollection();
    await ensureAdminUser(usersColl);
    const user = await usersColl.findOne(
      { email: payload.sub },
      { projection: { _id: 0, email: 1, name: 1, role: 1 } }
    );

    if (!user) {
      return res.status(401).json({ error: "Account not found." });
    }

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

function maskEmail(email) {
  const [local, domain] = String(email || "").split("@");
  if (!local || !domain) return "your recovery email";
  if (local.length <= 3) return `${local[0] || "*"}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-2)}@${domain}`;
}

/**
 * Generates a 4-digit reset code and emails it strictly to RECOVERY_EMAIL from .env.
 */
async function forgotPassword(req, res, next) {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const recoveryEmail = (
      process.env.RECOVERY_EMAIL ||
      process.env.ADMIN_EMAIL ||
      ""
    )
      .trim()
      .toLowerCase();

    if (!EMAIL_REGEX.test(adminEmail) || !EMAIL_REGEX.test(recoveryEmail)) {
      return res.status(500).json({
        error: "Recovery email is not configured properly on the server.",
      });
    }

    const usersColl = await getUsersCollection();
    await ensureAdminUser(usersColl);

    const user = await usersColl.findOne({ email: adminEmail });
    if (!user) {
      return res.status(500).json({
        error: "Portal administrator account could not be initialized.",
      });
    }

    if (
      user.resetSentAt &&
      Date.now() - new Date(user.resetSentAt).getTime() < RESEND_COOLDOWN_MS
    ) {
      const waitSeconds = Math.ceil(
        (RESEND_COOLDOWN_MS -
          (Date.now() - new Date(user.resetSentAt).getTime())) /
          1000
      );
      return res.status(429).json({
        error: `Please wait ${waitSeconds}s before requesting another verification code.`,
      });
    }

    const code = String(crypto.randomInt(1000, 10000));
    const resetCodeHash = hashOtp(user.email, code);
    const resetCodeExpiresAt = new Date(Date.now() + getOtpTtlMs());
    const resetNonce = crypto.randomBytes(16).toString("hex");

    await usersColl.updateOne(
      { email: user.email },
      {
        $set: {
          resetCodeHash,
          resetCodeExpiresAt,
          resetSentAt: new Date(),
          resetAttempts: 0,
          resetVerified: false,
          resetNonce,
        },
      }
    );

    try {
      await sendVerificationCodeEmail(recoveryEmail, code);
    } catch (mailErr) {
      await usersColl.updateOne(
        { email: user.email },
        {
          $unset: {
            resetCodeHash: "",
            resetCodeExpiresAt: "",
            resetSentAt: "",
            resetAttempts: "",
            resetVerified: "",
            resetNonce: "",
          },
        }
      );

      if (mailErr instanceof MailNotConfiguredError) {
        return res.status(503).json({ error: mailErr.message });
      }
      console.error("[Mail Error]", mailErr?.message || mailErr);
      return res.status(500).json({
        error:
          "Failed to send verification email. Verify your Gmail App Password in backend/.env.",
      });
    }

    return res.status(200).json({
      message: `A 4-digit verification code has been sent to ${maskEmail(
        recoveryEmail
      )}.`,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Verifies the 4-digit code for the configured portal account and issues a single-use reset token.
 */
async function verifyResetCode(req, res, next) {
  try {
    const code =
      typeof req.body?.code === "string" ? req.body.code.trim() : "";

    if (!/^\d{4}$/.test(code)) {
      return res.status(400).json({
        error: "Please enter the 4-digit verification code.",
      });
    }

    const authorizedEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (!EMAIL_REGEX.test(authorizedEmail)) {
      return res.status(500).json({
        error: "Portal administrator account is not configured.",
      });
    }

    const usersColl = await getUsersCollection();
    const user = await usersColl.findOne({ email: authorizedEmail });

    if (!user || !user.resetCodeHash || !user.resetCodeExpiresAt || !user.resetNonce) {
      return res.status(400).json({
        error: "No active reset code found. Please request a new code.",
      });
    }

    if (new Date(user.resetCodeExpiresAt).getTime() < Date.now()) {
      await usersColl.updateOne(
        { email: user.email },
        {
          $unset: {
            resetCodeHash: "",
            resetCodeExpiresAt: "",
            resetAttempts: "",
            resetVerified: "",
            resetNonce: "",
          },
        }
      );
      return res.status(400).json({
        error: "This verification code has expired. Please request a new code.",
      });
    }

    const currentAttempts = user.resetAttempts || 0;
    if (currentAttempts >= MAX_VERIFY_ATTEMPTS) {
      await usersColl.updateOne(
        { email: user.email },
        {
          $unset: {
            resetCodeHash: "",
            resetCodeExpiresAt: "",
            resetAttempts: "",
            resetVerified: "",
            resetNonce: "",
          },
        }
      );
      return res.status(429).json({
        error: "Too many incorrect attempts. This code has been invalidated; request a new one.",
      });
    }

    const expectedHash = hashOtp(user.email, code);
    const providedBuf = Buffer.from(expectedHash, "hex");
    const storedBuf = Buffer.from(user.resetCodeHash, "hex");

    const matches =
      providedBuf.length === storedBuf.length &&
      crypto.timingSafeEqual(providedBuf, storedBuf);

    if (!matches) {
      const nextAttempts = currentAttempts + 1;
      if (nextAttempts >= MAX_VERIFY_ATTEMPTS) {
        await usersColl.updateOne(
          { email: user.email },
          {
            $unset: {
              resetCodeHash: "",
              resetCodeExpiresAt: "",
              resetAttempts: "",
              resetVerified: "",
              resetNonce: "",
            },
          }
        );
        return res.status(429).json({
          error:
            "Too many incorrect attempts. This code has been invalidated; request a new one.",
        });
      }

      await usersColl.updateOne(
        { email: user.email },
        { $set: { resetAttempts: nextAttempts } }
      );
      return res.status(400).json({
        error: `Invalid 4-digit code. ${
          MAX_VERIFY_ATTEMPTS - nextAttempts
        } attempt(s) remaining.`,
      });
    }

    await usersColl.updateOne(
      { email: user.email },
      { $set: { resetVerified: true } }
    );

    const resetToken = signToken(
      { sub: user.email, type: "password_reset", nonce: user.resetNonce },
      10 * 60
    );

    return res.status(200).json({
      verified: true,
      message: "Code verified. You may now set a new password.",
      resetToken,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Updates the user's password once using the verified single-use reset token.
 */
async function resetPassword(req, res, next) {
  try {
    const resetToken =
      typeof req.body?.resetToken === "string" ? req.body.resetToken.trim() : "";
    const newPassword =
      typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!resetToken) {
      return res.status(400).json({ error: "Reset token is required." });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({
        error: "New password must be at least 6 characters long.",
      });
    }

    const payload = verifyToken(resetToken);
    if (
      !payload ||
      payload.type !== "password_reset" ||
      !payload.sub ||
      !payload.nonce
    ) {
      return res.status(401).json({
        error: "Reset session expired or invalid. Please request a new code.",
      });
    }

    const usersColl = await getUsersCollection();
    const user = await usersColl.findOne({ email: payload.sub });

    if (
      !user ||
      !user.resetVerified ||
      !user.resetNonce ||
      user.resetNonce !== payload.nonce
    ) {
      return res.status(403).json({
        error: "Verification code has not been confirmed or was already used.",
      });
    }

    await usersColl.updateOne(
      { email: user.email },
      {
        $set: {
          passwordHash: hashPassword(newPassword),
          updatedAt: new Date(),
        },
        $unset: {
          resetCodeHash: "",
          resetCodeExpiresAt: "",
          resetSentAt: "",
          resetAttempts: "",
          resetVerified: "",
          resetNonce: "",
        },
      }
    );

    return res.status(200).json({
      message: "Password changed successfully. You can now sign in.",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  login,
  getCurrentUser,
  forgotPassword,
  verifyResetCode,
  resetPassword,
};
