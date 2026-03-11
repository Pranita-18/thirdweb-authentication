import { useState } from "react";
import { ethers } from "ethers";
import { Magic } from "magic-sdk";
import { OAuthExtension } from "@magic-ext/oauth";

function App() {
  const [user, setUser] = useState(null);
  const backendUrl = process.env.REACT_APP_BACKEND_URL;

  // Web3 Wallet Login
  const loginWithWallet = async () => {
    if (!window.ethereum) return alert("Install MetaMask!");
    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = provider.getSigner();
      const address = await signer.getAddress();

      const message = `Sign this message to login: ${Date.now()}`;
      const signature = await signer.signMessage(message);
      console.log(signature)

      const res = await fetch(`${backendUrl}/auth/wallet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature, walletAddress: address }),
      });

      const data = await res.json();
      if (data.success) setUser({ address, token: data.token });
      else alert(data.error);
    } catch (err) {
      console.error(err);
      alert("Wallet login failed");
    }
  };

  // Magic Email Login
  const loginWithEmail = async () => {
    try {
      const magic = new Magic(process.env.REACT_APP_THIRDWEB_CLIENT_ID, {
        extensions: [new OAuthExtension()],
      });

      const result = await magic.oauth.loginWithPopup({ provider: "google" });
      const idToken = result.idToken;

      const res = await fetch(`${backendUrl}/auth/magic`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature: idToken }),
      });

      const data = await res.json();
      if (data.success) setUser({ email: result.email, token: data.token });
      else alert(data.error);
    } catch (err) {
      console.error(err);
      alert("Magic login failed");
    }
  };

  return (
    <div>
      <h1>Thirdweb Auth Demo</h1>
      {!user && (
        <>
          <button onClick={loginWithWallet}>Login with Wallet</button>
          <button onClick={loginWithEmail}>Login with Google</button>
        </>
      )}
      {user && <pre>{JSON.stringify(user, null, 2)}</pre>}
    </div>
  );
}

export default App;