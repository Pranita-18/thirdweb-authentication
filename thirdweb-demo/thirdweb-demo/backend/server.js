import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { ThirdwebAuth } from "@thirdweb-dev/auth";
import jwt from "jsonwebtoken";
import fetch from "node-fetch";

dotenv.config();

const app = express();
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json());
app.use(cookieParser());

const auth = new ThirdwebAuth({
  domain: process.env.THIRDWEB_AUTH_DOMAIN,
  privateKey: process.env.THIRDWEB_AUTH_PRIVATE_KEY,
});

// Wallet Login (SIWE)
app.post("/auth/wallet", async (req, res) => {
  try {
    const { signature, walletAddress } = req.body;
    console.log(signature, walletAddress)
    if (!signature || !walletAddress)
      return res.status(400).json({ success: false, error: "Missing data" });

    const token = await auth.login({
      signature,
      address: walletAddress,
    });
    console.log(token)

    res.json({ success: true, token });
  } catch (err) {
    console.error("Wallet login error:", err);
    res.status(400).json({ success: false, error: err.message });
  }
});

// Magic Login
app.post("/auth/magic", async (req, res) => {
  try {
    const { signature: idToken } = req.body;
    if (!idToken)
      return res.status(400).json({ success: false, error: "Missing ID token" });

    const resp = await fetch("https://api.magic.link/v1/admin/auth/user/get", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.MAGIC_SECRET_KEY}`, // 🔑 Use Magic Admin Secret Key
      },
      body: JSON.stringify({ did_token: idToken }),
    });

    const magicUser = await resp.json();
    if (!magicUser?.data) throw new Error("Invalid Magic token");

    const email = magicUser.data.email;

    const token = jwt.sign({ email, provider: "magic" }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({ success: true, token, email });
  } catch (err) {
    console.error("Magic login error:", err);
    res.status(400).json({ success: false, error: err.message });
  }
});

app.listen(process.env.PORT, () =>
  console.log(`✅ Backend running at http://localhost:${process.env.PORT}`)
);