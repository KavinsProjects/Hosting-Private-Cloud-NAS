
![Static Badge](https://img.shields.io/badge/linux-yellow)
![Static Badge](https://img.shields.io/badge/RaspberryPi-red)
![Static Badge](https://img.shields.io/badge/nextcloud-blue)
![Static Badge](https://img.shields.io/badge/MIT-while)




---

# Getting Started with a NAS — Complete Setup Guide
<img width="1080" height="649" alt="HIAwsPuaoAAfHsq" src="https://github.com/user-attachments/assets/940c82ca-b133-43da-b7b6-52fa96d38a2c" />


Building your own NAS (Network Attached Storage) is a great way to create your own private cloud for storing files, backups, photos, and other data.

In this guide, I'll walk through the process of setting up a NAS using a Raspberry Pi 5, Nextcloud, and Tailscale.

---

## Prerequisites

Before getting started, make sure you have the following:

- Raspberry Pi 5 (4GB or 8GB RAM)
- NVMe SSD (500GB / 1TB / 2TB recommended)
- NVMe HAT adapter board (for connecting SSD to Pi)
- Micro SD card (used as boot drive initially)
- Pi Active Cooling Fan
- Pi case (bumper case or Argon Neo 5 all-in-one NVMe case)
- 27W USB-C Power Supply
- A stable Wi-Fi or Ethernet connection
- A PC or laptop for flashing Raspberry Pi OS

---

## Part 1 — Assembly

1. Attach the active cooling fan to the Raspberry Pi 5.
2. Mount the NVMe HAT adapter board onto the Pi's PCIe connector.
3. Insert your NVMe SSD into the HAT.
4. Place the Pi into its case.
5. Insert the Micro SD card (this will hold the OS initially).

> **Tip:** If you're using the Argon Neo 5 case, it has an integrated NVMe slot — no separate HAT needed.

---

## Part 2 — Installing Raspberry Pi OS (on SD Card)

### 1. Download Raspberry Pi Imager

Download and install **Raspberry Pi Imager** from the official website:

https://www.raspberrypi.com/software/

### 2. Connect Your SD Card

Insert the Micro SD card into your PC.

### 3. Select the Device

In Raspberry Pi Imager:

**Choose Device → Raspberry Pi 5**

### 4. Select the Operating System

Click **Choose OS** and select:

**Raspberry Pi OS (64-bit)**

### 5. Select the Storage

Click **Choose Storage** and select your SD card.

> **Warning:** Always double-check the selected drive. Choosing the wrong drive will erase its data.

---

## Part 3 — Customisation Settings

Click the **Edit Settings** button before writing the OS.

### Hostname

```
pi
```

### Username and Password

```
Username: your_username
Password: your_password
```

> Use a strong password — this device will be accessible remotely.

### Wi-Fi Configuration

```
SSID: your_wifi_name
Password: your_wifi_password
```

> **Tip:** Ethernet is preferred for a NAS. Wired connections are more stable and faster for large file transfers.

### Localisation

Set your time zone, keyboard layout, and region.

### SSH Authentication

Enable SSH and select:

**Use password authentication**

This allows remote terminal access from any computer on your network.

---

## Part 4 — Write the Image

Click **Write** and confirm. Raspberry Pi Imager will flash Raspberry Pi OS onto the SD card.

Once done, eject the SD card and insert it into the Raspberry Pi 5. Power it on.

---

## Part 5 — Connecting to the Pi via SSH

On your PC, open a terminal and connect to the Pi:

```bash
ssh your_username@pi.local
```

If `pi.local` doesn't resolve, find the Pi's IP address from your router's device list, then:

```bash
ssh your_username@192.168.x.x
```

---

## Part 6 — Memory Setting (Required for Pi 5 NVMe)

Once connected via SSH, run this command to enable full memory support:

```bash
echo "kernel=kernel8.img" | sudo tee -a /boot/firmware/config.txt
```

Then reboot:

```bash
sudo reboot
```

Reconnect via SSH after the Pi restarts.

---

## Part 7 — Clone SD Card to NVMe SSD

Cloning moves the OS from the SD card to the faster NVMe SSD. Use **rpi-clone**:

### Install rpi-clone

```bash
curl https://rpi-clone.jeffgeerling.com/ | sudo bash
```

> rpi-clone GitHub: https://rpi-clone.jeffgeerling.com/

### Find Your NVMe Device Name

```bash
lsblk
```

Your NVMe SSD will typically appear as `/dev/nvme0n1`.

### Run the Clone

```bash
sudo rpi-clone nvme0n1
```

Follow the prompts to confirm. This will copy everything from the SD card to the NVMe SSD.

### Boot from NVMe

After cloning:

1. Shut down the Pi: `sudo shutdown now`
2. Remove the SD card.
3. Power the Pi back on — it will now boot from the NVMe SSD.

Reconnect via SSH.

---

## Part 8 — Setting Up Nextcloud

Nextcloud is the self-hosted cloud storage platform that makes your NAS work like Google Drive or iCloud.

### Install Nextcloud (Snap)

```bash
sudo snap install nextcloud
```

Nextcloud will install and automatically start on port 80.

### Create an Admin Account

```bash
sudo nextcloud.manual-install your_username your_password
```

### Allow the Local Network

```bash
sudo nextcloud.occ config:system:set trusted_domains 0 --value=pi.local
```

Nextcloud is now accessible locally at:

```
http://pi.local
```

---

## Part 9 — Setting Up Tailscale (Remote Access)

Tailscale creates a secure private VPN tunnel so you can access your NAS from anywhere in the world.

### Install Tailscale

```bash
curl -fsSL https://tailscale.com/install.sh | sh
```

### Start and Authenticate

```bash
sudo tailscale up
```

Open the link shown in the terminal to authenticate with your Tailscale account.

### Find Your Tailscale DNS Name

In the Tailscale dashboard at https://login.tailscale.com/admin/machines, find your Pi's **MagicDNS** hostname. It will look like:

```
pi.tail1234ab.ts.net
```

---

## Part 10 — Final Configuration Commands

Run these commands to connect Nextcloud and Tailscale securely.

### Trust Tailscale as a Proxy

```bash
sudo snap run nextcloud.occ config:system:set trusted_proxies 0 --value=127.0.0.1
sudo snap run nextcloud.occ config:system:set overwriteprotocol --value=https
```

### Set Your Tailscale DNS as a Trusted Domain

Replace `YOUR-TAILSCALE-DNS-NAME` with your actual MagicDNS hostname:

```bash
sudo snap run nextcloud.occ config:system:set trusted_domains 1 --value="YOUR-TAILSCALE-DNS-NAME"
```

### Enable the Secure HTTPS Tunnel

```bash
sudo tailscale serve --bg --https=443 http://localhost:80
```

This exposes Nextcloud over HTTPS through Tailscale's encrypted tunnel.

---

## Part 11 — Accessing Files from Any Device

Your NAS is now accessible from any device connected to your Tailscale network.

### From a Browser

Open:
```
https://YOUR-TAILSCALE-DNS-NAME
```

### From a Phone or Tablet

1. Install the **Tailscale** app from the App Store / Play Store and sign in.
2. Install the **Nextcloud** app.
3. In the Nextcloud app, enter your Tailscale URL as the server address.
4. Log in with your Nextcloud username and password.

### File Sync

Enable **auto-upload** in the Nextcloud mobile app to automatically back up photos and files to your Pi.

---

## Summary of All Commands

```bash
# Memory setting
echo "kernel=kernel8.img" | sudo tee -a /boot/firmware/config.txt

# Clone to NVMe
sudo rpi-clone nvme0n1

# Install Nextcloud
sudo snap install nextcloud
sudo nextcloud.manual-install your_username your_password

# Install Tailscale
curl -fsSL https://tailscale.com/install.sh | sh
sudo tailscale up

# Nextcloud + Tailscale trust config
sudo snap run nextcloud.occ config:system:set trusted_proxies 0 --value=127.0.0.1
sudo snap run nextcloud.occ config:system:set overwriteprotocol --value=https
sudo snap run nextcloud.occ config:system:set trusted_domains 1 --value="YOUR-TAILSCALE-DNS-NAME"

# Enable HTTPS tunnel
sudo tailscale serve --bg --https=443 http://localhost:80
```

---

## Useful Links

- Raspberry Pi Imager: https://www.raspberrypi.com/software/
- rpi-clone: https://rpi-clone.jeffgeerling.com/
- Nextcloud: https://nextcloud.com/install/
- Tailscale: https://tailscale.com/download/


