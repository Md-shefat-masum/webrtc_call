````markdown
# Coturn TURN Server Setup

This guide explains how to set up a basic Coturn TURN server for WebRTC applications.

---

## 1. Install Coturn

On Ubuntu/Debian:

```bash
sudo apt update
sudo apt install coturn -y
````

---

## 2. Configuration File

Edit the Coturn configuration file (`/etc/turnserver.conf`) with the following minimal setup:

```ini
# Coturn TURN SERVER configuration

# Listening ports
listening-port=3478
tls-listening-port=5349

# VPS public IP
listening-ip=159.89.172.251
relay-ip=159.89.172.251

# Realm / Server identification
realm=deepseahost
server-name=DeepSeaTURN

# Authentication
fingerprint
lt-cred-mech
user=openai:password123  # ✅ Replace with your own username/password

# Security
no-multicast-peers
no-loopback-peers

# Performance
total-quota=100
stale-nonce=600

# Verbose logging (optional)
verbose
```

---

## 3. Enable & Start Coturn

Enable the service to start on boot:

```bash
sudo systemctl enable coturn
sudo systemctl start coturn
```

Check the status:

```bash
sudo systemctl status coturn
```

Monitor live logs:

```bash
sudo journalctl -u coturn -f
```

---

## 4. Firewall Rules

Allow the necessary ports:

```bash
sudo ufw allow 3478/tcp
sudo ufw allow 3478/udp
sudo ufw allow 5349/tcp
```

---

## 5. Test the TURN Server

You can test if your TURN server is reachable from a browser using a simple WebRTC setup:

```javascript
const pc = new RTCPeerConnection({
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' }, 
    {
      urls: [
        'turn:159.89.172.251:3478?transport=udp',
        'turn:159.89.172.251:5349?transport=tcp'
      ],
      username: 'openai',
      credential: 'password123'
    }
  ]
});
```

* If `typ relay` candidates appear in the browser console, your TURN server is working correctly.

---

## Notes

* Replace `159.89.172.251` with your VPS public IP.
* Use strong username/password for production.
* TLS (port 5349) requires valid certificates.

```

