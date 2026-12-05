// A recorded take inside a phone: waits shortened, taps shown, and the camera leaning in on the action.
import { useMemo } from "react";
import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Freeze,
  Series,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

import { Finger, type Press } from "./Finger";
import { COLORS } from "./theme";
import {
  lengthOf,
  READING_TIME_S,
  segmentsOf,
  shownAt,
  type Segment,
  type TakeLog,
} from "./timeline";

const STATUS_BAR = 40;
const BEZEL = 9;
const SCREEN_RADIUS = 34;
const ZOOM_TYPING = 1.7;
const ZOOM_TAP = 1.35;
const ZOOM_READING = 1.3;
// Laid out at full zoom and scaled down, so the picture never gets blown up and blurry.
const ZOOM_MAX = ZOOM_TYPING;
// The camera moves only enough to keep the action in this band, clear of the player's controls.
const BAND = { top: 0.12, bottom: 0.66 };
// While a callout shows, the phone steps right and back a little to leave it room on the left.
const ROOM = { shift: 190, zoom: 1.12 };

interface Props {
  take: TakeLog;
  name: string;
  /** Phone screen width in video pixels when the camera is pulled back. */
  width: number;
  /** Stretches of the scene, in seconds, when a callout needs the space beside the phone. */
  room?: { from: number; to: number }[];
  /** How long each new reply stays on screen. */
  readingS?: number;
  /** Seconds to hold the last frame, when the voice needs longer than the recording. */
  holdS?: number;
  /** The parts of the recording to show; by default waits are cut and typing sped up. */
  segments?: Segment[];
}

export function PhoneTake({
  take,
  name,
  width,
  room = [],
  readingS = READING_TIME_S,
  holdS = 0,
  segments: chosen,
}: Props) {
  const frame = useCurrentFrame();
  const { fps, width: videoWidth, height: videoHeight } = useVideoConfig();
  const segments = useMemo(() => chosen ?? segmentsOf(take, readingS), [chosen, take, readingS]);
  const { viewport } = take;
  const baseUnit = width / viewport.width;
  const presses = useMemo(() => pressesOf(take, segments), [take, segments]);
  const cameraPath = useMemo(
    () => planCamera(take, segments, fps, videoHeight, baseUnit, room, readingS),
    [take, segments, fps, baseUnit, videoHeight, room, readingS],
  );

  const unit = baseUnit * ZOOM_MAX;
  const phoneW = viewport.width + BEZEL * 2;
  const phoneH = viewport.height + STATUS_BAR + BEZEL * 2;
  const camera = cameraPath[Math.min(frame, cameraPath.length - 1)]!;
  const scale = camera.zoom / ZOOM_MAX;

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: videoWidth / 2 + camera.x,
          top: videoHeight / 2,
          width: phoneW * unit,
          height: phoneH * unit,
          transformOrigin: "0 0",
          transform: `scale(${scale}) translate(${(-phoneW * unit) / 2}px, ${-camera.y * unit}px)`,
          borderRadius: (SCREEN_RADIUS + BEZEL) * unit,
          background: "#0a0f0f",
          boxShadow: `0 ${40 * unit}px ${80 * unit}px rgba(0,0,0,0.45), inset 0 0 0 ${1.5 * unit}px rgba(255,255,255,0.14)`,
          padding: BEZEL * unit,
        }}
      >
        <div
          style={{
            position: "relative",
            width: viewport.width * unit,
            height: (viewport.height + STATUS_BAR) * unit,
            borderRadius: SCREEN_RADIUS * unit,
            overflow: "hidden",
            background: COLORS.white,
          }}
        >
          <StatusBar unit={unit} time={clockOf(take)} />
          <div
            style={{
              position: "absolute",
              top: STATUS_BAR * unit,
              width: viewport.width * unit,
              height: viewport.height * unit,
            }}
          >
            <Series>
              {segments.map((s, i) => (
                <Series.Sequence key={i} durationInFrames={framesOf(s, fps)}>
                  <Video
                    src={staticFile(`${name}/video.mp4`)}
                    trimBefore={Math.round(s.from * fps)}
                    trimAfter={Math.round(s.to * fps)}
                    playbackRate={s.rate}
                    muted
                    style={{ width: "100%", height: "100%" }}
                  />
                </Series.Sequence>
              ))}
              {holdS > 0 && (
                <Series.Sequence durationInFrames={Math.round(holdS * fps)}>
                  <Freeze frame={0}>
                    <Video
                      src={staticFile(`${name}/video.mp4`)}
                      trimBefore={Math.round(segments.at(-1)!.to * fps) - 1}
                      muted
                      style={{ width: "100%", height: "100%" }}
                    />
                  </Freeze>
                </Series.Sequence>
              )}
            </Series>
          </div>
        </div>
        <Finger presses={presses} unit={unit} origin={{ x: BEZEL, y: BEZEL + STATUS_BAR }} />
      </div>
    </AbsoluteFill>
  );
}

export const framesOf = (s: Segment, fps: number) => Math.round(lengthOf(s) * fps);

function pressesOf(take: TakeLog, segments: Segment[]): Press[] {
  return take.actions.flatMap((a) =>
    a.kind === "tap" ? [{ at: shownAt(segments, a.at), x: a.x, y: a.y }] : [],
  );
}

const VENUE_TIME_ZONE = "Asia/Colombo";

/** The phone's clock: the time the take was recorded, or the hour its page was set to. */
function clockOf(take: TakeLog) {
  const at = take.clockAt ?? take.startedAt;
  if (at === undefined) return "";
  return new Date(at * 1000)
    .toLocaleTimeString("en-GB", {
      timeZone: VENUE_TIME_ZONE,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\s?[ap]m$/i, "");
}

function StatusBar({ unit, time }: { unit: number; time: string }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        height: STATUS_BAR * unit,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: `0 ${26 * unit}px`,
        fontFamily: "Inter, system-ui, sans-serif",
        fontWeight: 600,
        fontSize: 15 * unit,
        color: "#111",
      }}
    >
      <span>{time}</span>
      <div
        style={{
          width: 96 * unit,
          height: 26 * unit,
          borderRadius: 13 * unit,
          background: "#000",
          position: "absolute",
          left: "50%",
          top: 8 * unit,
          transform: "translateX(-50%)",
        }}
      />
      <svg width={66 * unit} height={14 * unit} viewBox="0 0 66 14" fill="#111">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={i * 5} y={10 - i * 3} width="3.4" height={4 + i * 3} rx="1" />
        ))}
        <path d="M30 4.5a10 10 0 0 1 14 0l-1.6 1.6a7.7 7.7 0 0 0-10.8 0zM33.2 7.7a5.5 5.5 0 0 1 7.6 0L37 11.5z" />
        <rect
          x="47"
          y="1.5"
          width="17"
          height="11"
          rx="3"
          fill="none"
          stroke="#111"
          strokeOpacity="0.45"
        />
        <rect x="48.8" y="3.3" width="12" height="7.4" rx="1.6" />
      </svg>
    </div>
  );
}

interface CameraState {
  zoom: number;
  /** How far the phone has stepped sideways, in video pixels. */
  x: number;
  /** The point of the phone, in screen points from its top, held at the middle of the video. */
  y: number;
}

const SPRING_STIFFNESS = 16;
const LEAN_IN_BEFORE_S = 1.0;
const STAY_AFTER_S = 0.9;

interface Shot {
  from: number;
  to: number;
  zoom: number;
  /** The part of the screen to keep in view, in screen points. */
  top: number;
  bottom: number;
}

/** Where the camera is on every frame, eased like a camera operator following the thumb. */
function planCamera(
  take: TakeLog,
  segments: Segment[],
  fps: number,
  videoHeight: number,
  baseUnit: number,
  room: { from: number; to: number }[],
  readingS: number,
): CameraState[] {
  const shots: Shot[] = [];
  let lastTapY = take.viewport.height;
  let lastReplyAt = 0;
  for (const a of take.actions) {
    if (a.kind === "tap") {
      lastTapY = a.y;
      const at = shownAt(segments, a.at);
      shots.push({
        from: at - LEAN_IN_BEFORE_S,
        to: at + STAY_AFTER_S,
        zoom: ZOOM_TAP,
        top: a.y,
        bottom: a.y,
      });
    }
    if (a.kind === "type") {
      const from = shownAt(segments, a.at);
      const to = shownAt(segments, a.until) + STAY_AFTER_S;
      shots.push({ from, to, zoom: ZOOM_TYPING, top: lastTapY, bottom: lastTapY });
    }
    if (a.kind === "mark" && a.label === "reply") lastReplyAt = shownAt(segments, a.at);
    if (a.kind === "show") {
      const fits = ((BAND.bottom - BAND.top) * videoHeight) / ((a.bottom - a.top) * baseUnit);
      const zoom = clamp(fits, 1, ZOOM_READING);
      shots.push({
        from: lastReplyAt + 0.15,
        to: lastReplyAt + readingS,
        zoom,
        top: a.top,
        bottom: a.bottom,
      });
    }
  }
  shots.sort((a, b) => a.from - b.from);

  const offset = BEZEL + STATUS_BAR;
  const phoneMiddle = (take.viewport.height + STATUS_BAR) / 2 + BEZEL;
  const total = segments.reduce((sum, s) => sum + framesOf(s, fps), 0);
  const states: CameraState[] = [];
  let zoom = 1;
  let y = phoneMiddle;
  let x = 0;
  let zoomSpeed = 0;
  let ySpeed = 0;
  let xSpeed = 0;
  const damping = 2 * Math.sqrt(SPRING_STIFFNESS);
  const dt = 1 / fps;
  for (let f = 0; f <= total; f++) {
    const t = f / fps;
    const shot = shots.findLast((w) => t >= w.from && t <= w.to);
    const making = room.some((r) => t >= r.from && t <= r.to);
    let aimZoom = 1;
    let aimY = phoneMiddle;
    if (shot) {
      aimZoom = making ? Math.min(shot.zoom, ROOM.zoom) : shot.zoom;
      // Keep the shot inside the band, moving the camera as little as possible from where it is.
      const perPoint = baseUnit * aimZoom;
      const low = shot.bottom + offset - ((BAND.bottom - 0.5) * videoHeight) / perPoint;
      const high = shot.top + offset + ((0.5 - BAND.top) * videoHeight) / perPoint;
      aimY = low <= high ? clamp(y, low, high) : (shot.top + shot.bottom) / 2 + offset;
    }
    zoomSpeed += ((aimZoom - zoom) * SPRING_STIFFNESS - zoomSpeed * damping) * dt;
    ySpeed += ((aimY - y) * SPRING_STIFFNESS - ySpeed * damping) * dt;
    zoom += zoomSpeed * dt;
    xSpeed += (((making ? ROOM.shift : 0) - x) * SPRING_STIFFNESS - xSpeed * damping) * dt;
    y += ySpeed * dt;
    x += xSpeed * dt;
    states.push({ zoom, y, x });
  }
  return states;
}

const clamp = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high);
