import { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  ActivityIndicator,
  Animated,
  PanResponder,
  Dimensions,
  StyleSheet,
} from "react-native";
import * as Haptics from "expo-haptics";
import { ScreenContainer } from "@/components/screen-container";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const SLIDER_WIDTH = SCREEN_WIDTH - 80;
const THUMB_SIZE = 60;
const TRACK_PADDING = 5;

// ─────────────────────────────────────────────────────────────────────────────
// SCREEN 1 — Welcome
// ─────────────────────────────────────────────────────────────────────────────
function WelcomeScreen({ onSlide }: { onSlide: () => void }) {
  const thumbX = useRef(new Animated.Value(0)).current;
  const maxSlide = SLIDER_WIDTH - THUMB_SIZE - TRACK_PADDING * 2;

  // Arrow pulsing animation
  const arrow1 = useRef(new Animated.Value(0)).current;
  const arrow2 = useRef(new Animated.Value(0)).current;
  const arrow3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulse = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 500, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.2, duration: 500, useNativeDriver: true }),
        ])
      ).start();

    pulse(arrow1, 0);
    pulse(arrow2, 180);
    pulse(arrow3, 360);
  }, []);

  // Fill track as thumb moves
  const fillWidth = thumbX.interpolate({
    inputRange: [0, maxSlide],
    outputRange: [THUMB_SIZE, SLIDER_WIDTH - TRACK_PADDING * 2],
    extrapolate: "clamp",
  });

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gs) => {
      const clampedX = Math.max(0, Math.min(gs.dx, maxSlide));
      thumbX.setValue(clampedX);
    },
    onPanResponderRelease: (_, gs) => {
      if (gs.dx >= maxSlide * 0.75) {
        Animated.timing(thumbX, {
          toValue: maxSlide,
          duration: 120,
          useNativeDriver: false,
        }).start(async () => {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onSlide();
        });
      } else {
        Animated.spring(thumbX, {
          toValue: 0,
          useNativeDriver: false,
          bounciness: 10,
        }).start();
      }
    },
  });

  return (
    <ScreenContainer containerClassName="bg-[#0A0F1E]">
      <View style={styles.welcomeRoot}>

        {/* ── College Branding ── */}
        <View style={styles.brandingBlock}>
          <View style={styles.crestCircle}>
            <Text style={styles.crestEmoji}>🎓</Text>
          </View>
          <Text style={styles.collegeName}>YENEPOYA INSTITUTE{"\n"}OF TECHNOLOGY</Text>
          <View style={styles.goldDivider} />
          <Text style={styles.collegeTagline}>Dakshina Kannada, Karnataka</Text>
        </View>

        {/* ── Slide Control ── */}
        <View style={styles.sliderBlock}>
          <Text style={styles.slideLabel}>Slide to continue</Text>

          {/* Track */}
          <View style={[styles.track, { width: SLIDER_WIDTH }]}>

            {/* Fill */}
            <Animated.View style={[styles.trackFill, { width: fillWidth }]} />

            {/* Arrow hints (shown behind thumb area) */}
            <View style={styles.arrowHints}>
              <Animated.Text style={[styles.arrowChar, { opacity: arrow1 }]}>›</Animated.Text>
              <Animated.Text style={[styles.arrowChar, { opacity: arrow2 }]}>›</Animated.Text>
              <Animated.Text style={[styles.arrowChar, { opacity: arrow3 }]}>›</Animated.Text>
            </View>

            {/* Draggable Thumb */}
            <Animated.View
              style={[styles.thumb, { transform: [{ translateX: thumbX }] }]}
              {...panResponder.panHandlers}
            >
              <Text style={styles.thumbArrow}>→</Text>
            </Animated.View>
          </View>

          <Text style={styles.slideHint}>Drag the button all the way to the right</Text>
        </View>

        {/* ── Footer ── */}
        <View style={styles.footerBlock}>
          <Text style={styles.footerText}>PowerPoint Remote</Text>
          <Text style={styles.footerSub}>Control your presentation wirelessly</Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SCREEN 2 — Connect (shown first on remote page)
// ─────────────────────────────────────────────────────────────────────────────
type ConnectPhase = "idle" | "connecting";

function ConnectScreen({ onConnected }: { onConnected: (ip: string) => void }) {
  const [ip, setIp] = useState("");
  const [phase, setPhase] = useState<ConnectPhase>("idle");
  const [error, setError] = useState("");

  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleConnect = async () => {
    if (!ip.trim()) {
      setError("Please enter your laptop's IP address");
      shake();
      return;
    }
    setPhase("connecting");
    setError("");

    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(`http://${ip.trim()}:8000/`, { signal: ctrl.signal });
      clearTimeout(tid);

      if (res.ok) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onConnected(ip.trim());
      } else {
        throw new Error("Server returned error");
      }
    } catch {
      setPhase("idle");
      setError("Connection failed. Check IP and Wi-Fi.");
      shake();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  return (
    <ScreenContainer containerClassName="bg-[#0A0F1E]">
      <View style={styles.connectRoot}>

        {/* Header */}
        <View style={styles.connectHeader}>
          <Text style={styles.collegeBadge}>YENEPOYA INSTITUTE OF TECHNOLOGY</Text>
          <Text style={styles.connectTitle}>Connect to Laptop</Text>
          <Text style={styles.connectSubtitle}>
            Make sure your phone and laptop are on the same Wi-Fi network
          </Text>
        </View>

        {/* Card */}
        <Animated.View style={[styles.connectCard, { transform: [{ translateX: shakeAnim }] }]}>
          <Text style={styles.inputLabel}>Laptop IP Address</Text>
          <TextInput
            style={styles.ipInput}
            placeholder="192.168.x.x"
            placeholderTextColor="#334155"
            value={ip}
            onChangeText={(t) => { setIp(t); setError(""); }}
            keyboardType="decimal-pad"
            editable={phase === "idle"}
            returnKeyType="done"
            onSubmitEditing={handleConnect}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={handleConnect}
            disabled={phase === "connecting"}
            style={({ pressed }) => [styles.connectBtn, { opacity: pressed ? 0.8 : 1 }]}
          >
            {phase === "connecting" && (
              <ActivityIndicator color="#0A0F1E" size="small" style={{ marginRight: 8 }} />
            )}
            <Text style={styles.connectBtnText}>
              {phase === "connecting" ? "Connecting…" : "CONNECT"}
            </Text>
          </Pressable>
        </Animated.View>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructTitle}>How to find your laptop IP:</Text>
          <Text style={styles.instructLine}>
            {"›  "}Windows: Open CMD → type{" "}
            <Text style={styles.instructCode}>ipconfig</Text>
            {" "}→ look for IPv4
          </Text>
          <Text style={styles.instructLine}>
            {"›  "}Mac: System Preferences → Network → Wi-Fi
          </Text>
          <Text style={styles.instructLine}>
            {"›  "}Run <Text style={styles.instructCode}>ppt_server.py</Text> on your laptop first
          </Text>
        </View>
      </View>
    </ScreenContainer>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SCREEN 3 — Launch
// ─────────────────────────────────────────────────────────────────────────────
function LaunchScreen({
  ipAddress,
  onDisconnect,
}: {
  ipAddress: string;
  onDisconnect: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [lastAction, setLastAction] = useState<"next" | "prev" | null>(null);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.4, duration: 1400, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const pressEffect = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.88, duration: 100, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, bounciness: 12 }),
    ]).start();
  };

  const sendCommand = async (cmd: "next" | "prev") => {
    if (busy) return;
    setBusy(true);
    setLastAction(cmd);
    pressEffect();

    const endpoint = cmd === "next" ? "/next" : "/prev";
    try {
      await fetch(`http://${ipAddress}:8000${endpoint}`, { method: "POST" });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setBusy(false);
      setTimeout(() => setLastAction(null), 600);
    }
  };

  return (
    <ScreenContainer containerClassName="bg-[#0A0F1E]">
      <View style={styles.launchRoot}>

        {/* Top bar */}
        <View style={styles.launchTopBar}>
          <View>
            <Text style={styles.collegeBadge}>YENEPOYA INSTITUTE OF TECHNOLOGY</Text>
            <View style={styles.connectedRow}>
              <View style={styles.greenDot} />
              <Text style={styles.connectedText}>Connected · {ipAddress}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onDisconnect} style={styles.disconnectBtn}>
            <Text style={styles.disconnectText}>Disconnect</Text>
          </TouchableOpacity>
        </View>

        {/* Center — Launch Button */}
        <View style={styles.launchCenter}>
          <Text style={styles.launchSectionLabel}>PRESENTATION CONTROL</Text>

          {/* Glow ring */}
          <View style={styles.glowContainer}>
            <Animated.View style={[styles.glowRing, { opacity: glowAnim }]} />

            <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
              <Pressable
                onPress={() => sendCommand("next")}
                disabled={busy}
                style={styles.launchBtn}
              >
                {busy ? (
                  <ActivityIndicator color="#0A0F1E" size="large" />
                ) : (
                  <>
                    <Text style={styles.launchBtnIcon}>▶</Text>
                    <Text style={styles.launchBtnText}>LAUNCH</Text>
                  </>
                )}
              </Pressable>
            </Animated.View>
          </View>

          <Text style={styles.launchHint}>
            {lastAction === "next"
              ? "✓ Next slide triggered"
              : lastAction === "prev"
              ? "✓ Previous slide triggered"
              : "Press LAUNCH to advance slide"}
          </Text>
        </View>

        {/* Prev button at bottom */}
        <Pressable
          onPress={() => sendCommand("prev")}
          disabled={busy}
          style={({ pressed }) => [styles.prevBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={styles.prevBtnText}>← Previous Slide</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ROOT — State machine
// ─────────────────────────────────────────────────────────────────────────────
type AppScreen = "welcome" | "connect" | "launch";

export default function HomeScreen() {
  const [screen, setScreen] = useState<AppScreen>("welcome");
  const [connectedIp, setConnectedIp] = useState("");

  if (screen === "welcome") {
    return <WelcomeScreen onSlide={() => setScreen("connect")} />;
  }
  if (screen === "connect") {
    return (
      <ConnectScreen
        onConnected={(ip) => {
          setConnectedIp(ip);
          setScreen("launch");
        }}
      />
    );
  }
  return (
    <LaunchScreen
      ipAddress={connectedIp}
      onDisconnect={() => {
        setConnectedIp("");
        setScreen("connect");
      }}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const GOLD = "#F59E0B";
const WHITE = "#FFFFFF";
const MUTED = "#64748B";
const DIM = "#334155";

const styles = StyleSheet.create({
  // ── Welcome ──────────────────────────────────────────────────────────────
  welcomeRoot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  brandingBlock: {
    alignItems: "center",
    gap: 12,
  },
  crestCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(245,158,11,0.12)",
    borderWidth: 2,
    borderColor: "rgba(245,158,11,0.4)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  crestEmoji: {
    fontSize: 42,
  },
  collegeName: {
    fontSize: 24,
    fontWeight: "900",
    color: WHITE,
    textAlign: "center",
    letterSpacing: 1.5,
    lineHeight: 32,
  },
  goldDivider: {
    width: 64,
    height: 3,
    backgroundColor: GOLD,
    borderRadius: 2,
  },
  collegeTagline: {
    fontSize: 12,
    color: MUTED,
    letterSpacing: 1,
  },
  sliderBlock: {
    alignItems: "center",
    gap: 14,
    width: "100%",
  },
  slideLabel: {
    fontSize: 15,
    color: MUTED,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  track: {
    height: THUMB_SIZE + TRACK_PADDING * 2,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: (THUMB_SIZE + TRACK_PADDING * 2) / 2,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    padding: TRACK_PADDING,
    justifyContent: "center",
    overflow: "hidden",
  },
  trackFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(245,158,11,0.18)",
    borderRadius: (THUMB_SIZE + TRACK_PADDING * 2) / 2,
  },
  arrowHints: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    gap: 4,
    alignSelf: "center",
  },
  arrowChar: {
    color: GOLD,
    fontSize: 24,
    fontWeight: "700",
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: GOLD,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 14,
    elevation: 12,
  },
  thumbArrow: {
    fontSize: 26,
    color: "#0A0F1E",
    fontWeight: "900",
  },
  slideHint: {
    fontSize: 11,
    color: DIM,
    letterSpacing: 0.5,
  },
  footerBlock: {
    alignItems: "center",
    gap: 4,
  },
  footerText: {
    fontSize: 13,
    color: DIM,
    fontWeight: "600",
    letterSpacing: 1,
  },
  footerSub: {
    fontSize: 11,
    color: "#1E293B",
  },

  // ── Connect ───────────────────────────────────────────────────────────────
  connectRoot: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 28,
  },
  connectHeader: {
    alignItems: "center",
    gap: 10,
  },
  collegeBadge: {
    fontSize: 11,
    color: GOLD,
    fontWeight: "700",
    letterSpacing: 2,
    textAlign: "center",
    textTransform: "uppercase",
  },
  connectTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: WHITE,
    textAlign: "center",
  },
  connectSubtitle: {
    fontSize: 13,
    color: MUTED,
    textAlign: "center",
    lineHeight: 20,
  },
  connectCard: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 20,
    padding: 24,
    gap: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  inputLabel: {
    fontSize: 12,
    color: MUTED,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  ipInput: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: WHITE,
    fontSize: 18,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    letterSpacing: 1,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 13,
  },
  connectBtn: {
    backgroundColor: GOLD,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  connectBtnText: {
    color: "#0A0F1E",
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 2,
  },
  instructions: {
    gap: 8,
  },
  instructTitle: {
    fontSize: 12,
    color: MUTED,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  instructLine: {
    fontSize: 12,
    color: DIM,
    lineHeight: 18,
  },
  instructCode: {
    color: GOLD,
    fontFamily: "monospace",
  },

  // ── Launch ────────────────────────────────────────────────────────────────
  launchRoot: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: "space-between",
  },
  launchTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  connectedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22C55E",
  },
  connectedText: {
    fontSize: 12,
    color: "#22C55E",
  },
  disconnectBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  disconnectText: {
    fontSize: 12,
    color: MUTED,
  },
  launchCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
  },
  launchSectionLabel: {
    fontSize: 12,
    color: MUTED,
    letterSpacing: 3,
    fontWeight: "700",
  },
  glowContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  glowRing: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(245,158,11,0.15)",
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.3)",
  },
  launchBtn: {
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: GOLD,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 30,
    elevation: 25,
    gap: 4,
  },
  launchBtnIcon: {
    fontSize: 36,
    color: "#0A0F1E",
  },
  launchBtnText: {
    fontSize: 20,
    fontWeight: "900",
    color: "#0A0F1E",
    letterSpacing: 3,
  },
  launchHint: {
    fontSize: 13,
    color: MUTED,
    textAlign: "center",
  },
  prevBtn: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  prevBtnText: {
    color: MUTED,
    fontSize: 15,
    fontWeight: "600",
  },
});
