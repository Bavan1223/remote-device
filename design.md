# PowerPoint Remote - Mobile App Design

## Overview
A wireless PowerPoint remote control app that allows users to navigate slides on a laptop from their mobile device over Wi-Fi.

## Screen List
1. **Connection Screen** — Enter laptop IP address and connect
2. **Remote Control Screen** — Large navigation buttons (Previous/Next) with connection status

## Primary Content and Functionality

### Connection Screen
- **Text Input**: IP address field with placeholder (e.g., "192.168.1.100")
- **Connect Button**: Establishes connection to the laptop server
- **Status Indicator**: Shows connection state (disconnected, connecting, connected)
- **Instructions**: Clear text explaining how to find the laptop's IP

### Remote Control Screen
- **Header**: Connection status and laptop IP display
- **Large Buttons**: 
  - **Previous Slide** (Left arrow) — Sends `POST /prev` command
  - **Next Slide** (Right arrow) — Sends `POST /next` command
- **Visual Feedback**: Button press animations and haptic feedback
- **Disconnect Button**: Return to connection screen

## Key User Flows

### Initial Setup
1. User opens app → sees Connection Screen
2. User enters laptop IP address
3. User taps "Connect" button
4. App sends test request to server
5. On success → navigate to Remote Control Screen
6. On failure → show error message

### Slide Navigation
1. User is on Remote Control Screen
2. User taps "Next Slide" button
3. App sends `POST /next` request to server
4. Button shows press feedback (scale + haptic)
5. Laptop PowerPoint advances to next slide
6. Repeat for "Previous Slide"

## Color Choices
- **Primary**: Deep Blue (#0a7ea4) — Professional, trustworthy
- **Background**: White (#ffffff) light / Dark (#151718) dark
- **Accent**: Light Blue (#E6F4FE) — Subtle highlights
- **Text**: Dark Gray (#11181C) light / Light Gray (#ECEDEE) dark

## Interaction Design
- **Button Scale**: 0.97 on press
- **Haptic Feedback**: Light impact on button tap
- **Connection Timeout**: 5 seconds
- **Error Messages**: Clear, actionable feedback
