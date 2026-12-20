# Linux: full phone controls over your Android hotspot

TwinDesk can use legacy ADB over TCP/IP for screen mirroring, app windows and ADB input while your Linux computer joins your own Android hotspot. Android's Wireless debugging switch may remain off; that switch is for a different, Wi-Fi-only TLS pairing mechanism.

## First connection

1. On Android enable Developer options and USB debugging. Use a USB data cable to connect to Linux, and approve the debugging prompt for this computer.
2. Open TwinDesk on the phone and desktop. Pair the devices if necessary. Under Connection → Wireless debugging, wait for Ready. TwinDesk's existing wired setup enables legacy TCP mode before opening its wired session.
3. Enable your phone's password-protected hotspot and connect Linux to it. Disconnect the USB cable and reconnect the same phone in TwinDesk over the hotspot.
4. Open Connection → Wireless debugging → Phone hotspot and select Connect over hotspot if necessary. Wait for Ready. If Android prompts for authorization, approve it only for your own computer.
5. Choose Full (ADB) where desired for screen and input, and try mirroring, an app window and audio.

If TCP mode was reset (e.g. after a phone reboot), repeat USB setup. Check that the phone is actually connected in TwinDesk over the hotspot, not only via Bluetooth. OEM restrictions can prevent legacy TCP debugging or input, even after USB authorization. The ordinary USB and Wi-Fi pairing routes remain available.

## Security

Legacy ADB over TCP/IP uses Android's existing device authorization but is **not encrypted**. Avoid public or shared networks, do not expose port 5555 to the internet, and disable USB debugging once finished. If you want to switch the daemon back to USB while connected, run `adb -s PHONE_IP:5555 usb` (substitute the phone's actual address). Revoke unused USB debugging authorizations in Android's Developer options. No root or bypass of the phone's debugging authorization is required or provided.

## Verification checklist (real device)

- With Wireless debugging off, join the phone's own hotspot from Ubuntu.
- USB setup → unplug → TwinDesk network reconnect → Ready.
- Open a screen window, an app window, and test mouse/keyboard and supported audio.
- Toggle hotspot off and back on; reconnect and verify recovery.
- Reboot the phone and confirm USB setup instructions appear if TCP mode was reset.
- Test normal Wi-Fi TLS pairing and wired debugging as regression cases.
- Confirm authorizations are not silently granted and unrelated USB devices are not selected.

The automated tests simulate ADB transport states; they don't replace this device checklist.
